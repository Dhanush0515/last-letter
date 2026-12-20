import { revealPositionMatches } from './precision.js';
import { answerKey, formatWord } from './word-format.js';

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const isLetter = (character) => ALPHABET.includes(character);

export function createRound({ answer, lives, seconds, secondary = null, guessRule = 'classic', aliases = [] }, { now = Date.now, random = Math.random, startedAt = now() } = {}) {
  let deadline = seconds ? startedAt + seconds * 1000 : Infinity;
  const letters = new Map();
  const words = new Set();
  const positions = new Set();
  const solution = formatWord(answer).toUpperCase();
  const solutionKeys = new Set([answerKey(solution), ...aliases.map(answerKey)]);
  let remainingLives = lives;
  let attempts = 0;
  let correct = 0;
  let hintUsed = false;
  let secondaryRevealed = false;
  let outcome = 'playing';
  let endedAt;
  let finalWordTried = false;

  function finish(result, time = now()) {
    outcome = result;
    endedAt = time;
  }

  function expire(time) {
    if (outcome === 'playing' && time >= deadline) finish('timeout', deadline);
  }

  function tiles() {
    return [...solution].map((letter, index) => !isLetter(letter) || letters.has(letter) || positions.has(index) ? letter : null);
  }

  function missingLetters() {
    return [...new Set([...solution].filter((letter, index) => isLetter(letter) && !letters.has(letter) && !positions.has(index)))];
  }

  function apply(action, value, time = now(), protectLoss) {
    expire(time);
    if (outcome !== 'playing') return 'ended';
    let feedback;
    if (action === 'letter') {
      const letter = value.toUpperCase();
      if (letter.length !== 1 || !isLetter(letter)) return 'invalid';
      if (letters.has(letter)) return 'repeat';
      const hit = solution.includes(letter);
      letters.set(letter, hit ? 'correct' : 'incorrect');
      attempts++;
      if (hit) correct++;
      else if (!protectLoss?.()) remainingLives--;
      feedback = hit ? 'correct' : 'incorrect';
    } else if (action === 'word') {
      const word = answerKey(value);
      if (!word) return 'invalid';
      if (words.has(word)) return 'repeat';
      words.add(word);
      attempts++;
      if (solutionKeys.has(word)) {
        correct++;
        for (const letter of solution) if (isLetter(letter)) letters.set(letter, 'correct');
        feedback = 'correct';
      } else {
        if (!protectLoss?.()) remainingLives--;
        const precisionCount = guessRule === 'precision' ? revealPositionMatches(solution, word, letters, positions) : 0;
        feedback = precisionCount ? { feedback: 'incorrect', precisionCount } : 'incorrect';
      }
    } else if (action === 'hint') {
      const choice = value ?? 'letter';
      if (hintUsed || remainingLives <= 1 || (choice === 'clue' && !secondary)) return 'unavailable';
      if (choice !== 'letter' && choice !== 'clue') return 'invalid';
      remainingLives--;
      hintUsed = true;
      if (choice === 'clue') secondaryRevealed = true;
      else {
        const hidden = missingLetters();
        letters.set(hidden[Math.floor(random() * hidden.length)], 'hint');
      }
      feedback = choice === 'clue' ? 'extra-clue' : 'hint';
    } else {
      return 'invalid';
    }
    if (!remainingLives) finish('lost', time);
    else if (!missingLetters().length) finish('won', time);
    return feedback;
  }

  function snapshot(time = now()) {
    expire(time);
    return {
      outcome,
      tiles: tiles(),
      precisionPositions: [...positions].filter((index) => !letters.has(solution[index])),
      letters: Object.fromEntries(letters),
      remainingLives,
      secondary: secondaryRevealed ? secondary : null,
      hintAvailable: !hintUsed && remainingLives > 1 && outcome === 'playing',
      secondsLeft: seconds ? Math.max(0, Math.ceil((deadline - (endedAt ?? time)) / 1000)) : null,
      elapsed: ((endedAt ?? time) - startedAt) / 1000,
      attempts, correct,
      accuracy: attempts ? Math.round(correct * 100 / attempts) : null,
      answer: outcome === 'playing' ? null : answer,
    };
  }

  function tryFinalWord(value, time = now()) {
    if (finalWordTried || outcome !== 'lost' || time >= deadline) return 'ended';
    finalWordTried = true;
    const solved = solutionKeys.has(answerKey(value));
    attempts++;
    if (solved) {
      correct++;
      for (const letter of solution) if (isLetter(letter)) letters.set(letter, 'correct');
    }
    finish(solved ? 'won' : 'lost', time);
    return solved ? 'correct' : 'incorrect';
  }

  function revealFreeLetter(time = now(), chosen) {
    expire(time);
    if (outcome !== 'playing') return false;
    const hidden = missingLetters();
    if (!hidden.length) return false;
    const letter = chosen ?? hidden[Math.floor(random() * hidden.length)];
    if (!hidden.includes(letter)) return false;
    letters.set(letter, 'hint');
    if (!missingLetters().length) finish('won', time);
    return letter;
  }

  function restoreLife(time = now()) {
    expire(time);
    if (outcome !== 'playing' || remainingLives >= lives) return false;
    remainingLives++;
    return true;
  }

  function extendTimer(seconds, time = now()) {
    expire(time);
    if (outcome !== 'playing' || !Number.isFinite(deadline)) return false;
    deadline += seconds * 1000;
    return true;
  }

  return { apply, snapshot, hasHiddenLetter: (letter) => missingLetters().includes(letter),
    revealFreeLetter, restoreLife, extendTimer, tryFinalWord };
}
