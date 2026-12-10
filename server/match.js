import { clueFor, secondaryClue } from '../src/clues.js';
import { randomInt } from 'node:crypto';
import { independentScore } from '../src/scoring.js';
export { independentScore } from '../src/scoring.js';
import { answerKey, formatWord } from '../src/word-format.js';
import { createRound } from '../src/round.js';
import { DIFFICULTIES, WORD_PACKS, pickFrom } from '../src/words.js';

export const GRACE = 90_000;
const TURN_TIME = 15_000;
const WORD_TIME = 60_000;
const UNTIMED_ROUND_LIMIT = 15 * 60;
const alphabet = /^[A-Z]$/;
const secureRandom = () => randomInt(2 ** 32) / 2 ** 32;

export class ActionError extends Error {}

export function requireAction(condition, message) {
  if (!condition) throw new ActionError(message);
}


function rank(rows, shared) {
  const compare = (a, b) => (shared ? 0 : Number(b.outcome === 'won') - Number(a.outcome === 'won'))
    || b.points - a.points || (shared ? 0 :
      a.outcome === 'won' && b.outcome === 'won' ? a.elapsed - b.elapsed : 0);
  rows.sort(compare);
  let position = 1;
  return rows.map((row, index) => {
    if (index && compare(rows[index - 1], row) !== 0) position = index + 1;
    return { ...row, rank: position };
  });
}

export class Match {
  constructor(settings, players, now = Date.now, customPack, previous) {
    this.settings = { ...settings };
    const builtIn = WORD_PACKS[settings.category][DIFFICULTIES.indexOf(settings.difficulty)];
    this.pool = customPack?.mix
      ? [...new Map([...builtIn, ...customPack.words].map((word) => [answerKey(word), word])).values()]
      : customPack?.words ?? builtIn;
    this.clueCategory = customPack && !customPack.mix ? customPack.name : settings.category;
    this.players = players;
    this.now = now;
    this.previous = previous;
    this.number = 0;
    this.roundId = 0;
    this.total = new Map(players.map(({ id }) => [id, 0]));
    this.performance = new Map(players.map(({ id }) => [id, { correct: 0, attempts: 0, fastest: null }]));
    this.shared = ['turn', 'shared'].includes(settings.mode);
    this.next();
  }

  next() {
    this.number++;
    this.roundId++;
    this.report = null;
    this.words = new Map();
    this.setter = this.settings.mode === 'duel' ? null : this.players[(this.number - 1) % this.players.length].id;
    this.phase = 'words';
    this.wordDeadline = this.now() + WORD_TIME;
    if (this.settings.source === 'computer') this.prepareReading(this.now());
    else this.finishWordSelection(this.now());
  }

  canSet(id) {
    return this.phase === 'words' && (this.setter === null || this.setter === id);
  }

  setWord(id, word, time = this.now()) {
    requireAction(this.canSet(id) && !this.words.has(id), 'You cannot submit a word now.');
    word = typeof word === 'string' && word.length <= 90 ? formatWord(word) : '';
    requireAction(/^[a-zA-Z '\-.,!?]+$/.test(word)
      && answerKey(word).length >= 3 && word.trim().split(/\s+/).every((part) => part.length <= 32),
    'Use 3–90 letters and basic punctuation, with up to 32 characters per word.');
    this.words.set(id, word);
    this.finishWordSelection(time);
  }

  finishWordSelection(time) {
    const availableSetters = this.players.filter((player) => this.canSet(player.id) &&
      (player.connected || player.disconnectedAt + GRACE > time));
    if (time >= this.wordDeadline || availableSetters.every(({ id }) => this.words.has(id))) {
      this.prepareReading(time);
    }
  }

  prepareReading(time) {
    const { source, lives, clueMode, readingSeconds, mode } = this.settings;
    const fallback = pickFrom(this.pool, this.previous, secureRandom);
    this.previous = fallback;
    const sharedAnswer = this.words.get(this.setter) ?? fallback;
    this.spectator = source === 'players' && this.setter !== null && this.words.has(this.setter) ? this.setter : null;
    this.entries = this.players.filter(({ id }) => id !== this.spectator).map((player) => {
      const other = this.players.find(({ id }) => player.id !== id)?.id;
      const answer = mode === 'duel' ? this.words.get(other) ?? fallback : sharedAnswer;
      const playerWord = mode === 'duel' ? this.words.has(other) : this.words.has(this.setter);
      const clue = clueFor(answer, playerWord ? this.settings.category : this.clueCategory, clueMode);
      return {
        player, answer, clue, secondary: secondaryClue(answer), secondaryRevealed: false,
        lives, points: 0, correct: 0, attempts: 0, solvedAt: null, misses: new Set(), hintUsed: false, forfeited: false,
      };
    });
    this.words.clear();
    this.answer = this.shared ? sharedAnswer : null;
    this.revealed = new Map();
    this.phase = 'reading';
    this.readingDeadline = time + readingSeconds * 1000;
    this.turn = null;
    this.turnDeadline = null;
    this.turnVersion = 0;
  }

  begin(time) {
    const seconds = this.settings.seconds || UNTIMED_ROUND_LIMIT;
    this.startedAt = time;
    this.deadline = time + seconds * 1000;
    if (!this.shared) {
      for (const entry of this.entries) {
        entry.engine = createRound({ answer: entry.answer, lives: entry.lives, seconds, secondary: entry.secondary },
          { now: this.now, startedAt: time, random: secureRandom });
      }
    }
    this.phase = 'play';
    this.advanceTurn(time);
  }

  advanceTurn(time) {
    if (this.settings.mode !== 'turn') return;
    const index = this.entries.findIndex(({ player }) => player.id === this.turn);
    const rotated = this.entries.slice(index + 1).concat(this.entries.slice(0, index + 1));
    const next = rotated.find((entry) => entry.lives && !entry.forfeited && entry.player.connected)?.player.id ?? null;
    if (!next && !this.turn) return;
    this.turn = next;
    this.turnVersion++;
    this.turnDeadline = this.turn ? time + TURN_TIME : null;
  }

  guess(id, { kind, value, roundId, turnVersion }, time = this.now()) {
    this.tick(time);
    requireAction(roundId === this.roundId, 'That round is closed.');
    requireAction(this.phase !== 'reading', 'Wait for the reading countdown to finish.');
    requireAction(this.phase === 'play', 'That round is closed.');
    const entry = this.entries.find(({ player }) => player.id === id);
    requireAction(entry && !entry.forfeited, 'You are spectating this round.');
    requireAction(['letter', 'word', 'hint'].includes(kind), 'Invalid guess.');
    if (kind !== 'hint') {
      requireAction(typeof value === 'string' && value.length <= 100 && answerKey(value), 'Enter a guess.');
      value = value.toUpperCase().trim();
      if (kind === 'letter') requireAction(alphabet.test(value), 'Enter one letter.');
    } else {
      requireAction(this.settings.hints, 'Hints are disabled.');
      value ??= 'letter';
      requireAction(value === 'letter' || value === 'clue', 'Invalid hint choice.');
    }
    if (!this.shared) {
      const outcome = entry.engine.apply(kind, value, time);
      this.checkEnd(time);
      return outcome;
    }
    requireAction(entry.lives > 0, 'You are spectating this round.');
    if (this.settings.mode === 'turn') {
      requireAction(id === this.turn && this.turnVersion === turnVersion, 'Wait for your turn.');
    }
    const hidden = [...new Set([...this.answer.toUpperCase()].filter((letter) => alphabet.test(letter) && !this.revealed.has(letter)))];
    let feedback;
    if (kind === 'hint') {
      if (entry.hintUsed || entry.lives <= 1 || (value === 'clue' && !entry.secondary)) return 'unavailable';
      entry.hintUsed = true;
      entry.lives--;
      if (value === 'clue') entry.secondaryRevealed = true;
      else this.revealed.set(hidden[randomInt(hidden.length)], 'hint');
      feedback = value === 'clue' ? 'extra-clue' : 'hint';
    } else {
      const key = `${kind}:${answerKey(value)}`;
      if (entry.misses.has(key) || (kind === 'letter' && this.revealed.has(value))) return 'repeat';
      entry.attempts++;
      const correct = kind === 'word' ? answerKey(value) === answerKey(this.answer) : hidden.includes(value);
      if (correct) {
        const letters = kind === 'word' ? hidden : [value];
        for (const letter of letters) this.revealed.set(letter, 'correct');
        entry.correct++;
        if (this.revealed.size && !this.sharedTiles().includes(null)) entry.solvedAt = (time - this.startedAt) / 1000;
        entry.points += letters.length * 100 + (kind === 'word' ? 300 : 0);
      } else {
        entry.misses.add(key);
        entry.lives--;
      }
      feedback = correct ? 'correct' : 'incorrect';
    }
    this.checkEnd(time);
    if (this.phase === 'play') this.advanceTurn(time);
    return feedback;
  }

  tick(time = this.now()) {
    if (this.phase === 'words') {
      this.finishWordSelection(time);
      return this.phase !== 'words';
    }
    let changed = false;
    if (this.phase === 'reading' && time >= this.readingDeadline) {
      this.begin(this.readingDeadline);
      changed = true;
    }
    if (this.phase !== 'play') return false;
    for (const entry of this.entries) {
      const forfeitsAt = entry.player.disconnectedAt + GRACE;
      if (!entry.forfeited && !entry.player.connected && time >= forfeitsAt && forfeitsAt < this.deadline &&
          (!entry.engine || entry.engine.snapshot(forfeitsAt).outcome === 'playing')) {
        entry.forfeited = true;
        changed = true;
      }
    }
    if (changed || time >= this.deadline) {
      this.checkEnd(time);
      if (this.phase !== 'play') return true;
    }
    if (this.settings.mode !== 'turn') return changed;
    const acting = this.entries.find(({ player }) => player.id === this.turn);
    if (acting?.player.connected && time >= this.turnDeadline) {
      acting.lives--;
      this.checkEnd(time);
      if (this.phase === 'play') this.advanceTurn(time);
      return true;
    }
    if (!acting?.player.connected) {
      const previous = this.turnVersion;
      this.advanceTurn(time);
      return changed || previous !== this.turnVersion;
    }
    return changed;
  }

  sharedTiles() {
    return [...this.answer.toUpperCase()].map((letter) => !alphabet.test(letter) || this.revealed.has(letter) ? letter : null);
  }

  checkEnd(time) {
    if (this.phase !== 'play') return;
    const timedOut = time >= this.deadline;
    if (this.shared) {
      const solved = !this.sharedTiles().includes(null);
      if (!solved && !timedOut && this.entries.some((entry) => entry.lives && !entry.forfeited)) return;
    } else if (!timedOut && this.entries.some((entry) => !entry.forfeited && entry.engine.snapshot(time).outcome === 'playing')) return;

    const rows = this.entries.map((entry) => {
      const { player, engine, answer, forfeited } = entry;
      const stats = this.performance.get(player.id);
      if (engine) {
        const state = engine.snapshot(time);
        stats.correct += state.correct;
        stats.attempts += state.attempts;
        if (state.outcome === 'won') stats.fastest = Math.min(stats.fastest ?? Infinity, state.elapsed);
        const outcome = forfeited ? 'forfeit' : state.outcome;
        return {
          id: player.id, answer, outcome, elapsed: state.elapsed, remainingLives: state.remainingLives,
          accuracy: state.accuracy, points: outcome === 'forfeit' ? 0 : independentScore(state, this.settings),
        };
      }
      stats.correct += entry.correct;
      stats.attempts += entry.attempts;
      if (entry.solvedAt !== null) stats.fastest = Math.min(stats.fastest ?? Infinity, entry.solvedAt);
      return { id: player.id, answer, remainingLives: entry.lives, points: entry.points,
        accuracy: entry.attempts ? Math.round(100 * entry.correct / entry.attempts) : null,
        outcome: forfeited ? 'forfeit' : entry.lives === 0 ? 'eliminated' : timedOut ? 'timeout' : 'finished' };
    });
    for (const row of rows) this.total.set(row.id, this.total.get(row.id) + row.points);
    this.report = rank(rows, this.shared);
    this.phase = this.number === this.settings.rounds ? 'final' : 'results';
  }

  view(id) {
    const entry = this.entries?.find(({ player }) => player.id === id);
    const base = { phase: this.phase, number: this.number, roundId: this.roundId };
    if (this.phase === 'words') return {
      ...base, deadline: this.wordDeadline, canSet: this.canSet(id) && !this.words.has(id),
      submitted: [...this.words.keys()],
    };
    if (this.report) return { ...base, report: this.report,
      performance: this.phase === 'final' ? this.performance.get(id) : undefined,
      totals: rank([...this.total].map(([playerId, points]) => ({ id: playerId, points })), true) };
    const clue = entry?.clue ?? this.entries[0]?.clue;
    if (this.phase === 'reading') {
      return { ...base, deadline: this.readingDeadline, clue, canGuess: false, hint: false };
    }
    const state = entry?.engine?.snapshot();
    const spectator = !entry || entry.forfeited || (this.shared && entry.lives === 0);
    const letters = state?.letters ?? Object.fromEntries(this.revealed);
    if (this.shared && entry) {
      for (const miss of entry.misses) if (miss.startsWith('letter:')) letters[miss.slice(7)] = 'incorrect';
    }
    return {
      ...base, clue, startedAt: this.startedAt, deadline: this.settings.seconds ? this.deadline : null, spectator, turn: this.turn, turnDeadline: this.turnDeadline,
      turnVersion: this.turnVersion, tiles: this.shared ? this.sharedTiles() : state?.tiles ?? [],
      letters, canGuess: !spectator && (this.shared ? this.turn === null ? this.settings.mode !== 'turn' : id === this.turn
        : state.outcome === 'playing'), hint: this.settings.hints && !spectator &&
          (this.shared ? !entry.hintUsed && entry.lives > 1 : state.hintAvailable),
      extraClueAvailable: Boolean(entry?.secondary),
      secondary: entry?.secondaryRevealed ? entry.secondary : state?.secondary ?? null,
      progress: this.entries.map((item) => {
        const current = item.engine?.snapshot();
        return { id: item.player.id, lives: current?.remainingLives ?? item.lives, points: item.points,
          revealed: current?.tiles.filter((tile) => tile && alphabet.test(tile)).length,
          outcome: item.forfeited ? 'forfeit' : current?.outcome ?? (item.lives ? 'playing' : 'eliminated') };
      }),
    };
  }
}
