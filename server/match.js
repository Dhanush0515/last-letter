import { revealPositionMatches } from '../src/precision.js';
import { validateEntry } from '../src/word-entries.js';
import { builtInAliases, clueFor, secondaryClue } from '../src/clues.js';
import { randomInt } from 'node:crypto';
import { independentScore } from '../src/scoring.js';
export { independentScore } from '../src/scoring.js';
import { answerKey, wordAnswer } from '../src/word-format.js';
import { createRound } from '../src/round.js';
import { requiresHeadStartWords, scheduleChaos, supportsHeadStart } from './chaos.js';
import { powerRestriction } from '../src/party-options.js';
import { createStreak, updateStreak } from '../src/streaks.js';
import { drawWord } from '../src/word-history.js';

export const GRACE = 90_000;
const TURN_TIME = 15_000;
const SECOND_CHANCE_TIME = 8_000;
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
  constructor(settings, players, now, pool, history) {
    this.settings = { ...settings };
    this.pool = pool;
    this.history = history;
    this.chaosSchedule = scheduleChaos(settings, secureRandom);
    this.loadouts = new Map(players.map(({ id, loadout }) => [id, {
      selected: [...(loadout ?? [])], used: new Set(),
    }]));
    this.players = players;
    this.now = now;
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
    this.predictions = new Map();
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
    try {
      const entry = validateEntry(word, { requireRiddle: true, maxAnswerLength: 90, minLetters: 3 });
      if (requiresHeadStartWords(this.settings) && !supportsHeadStart(entry)) {
        throw new Error('Use at least two different letters with the selected Chaos effects.');
      }
      this.words.set(id, entry);
    } catch (error) {
      throw new ActionError(error.message);
    }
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
    const { source, clueMode, readingSeconds, mode } = this.settings;
    this.chaos = this.chaosSchedule.get(this.number);
    const effect = this.chaos?.effect;
    const lives = this.settings.lives + Number(effect === 'life');
    this.roundLives = lives;
    this.roundSeconds = this.chaos?.type === 'rush'
      ? Math.max(30, Math.ceil(this.settings.seconds * .75))
      : this.settings.seconds + (effect === 'time' ? 15 : 0);
    const needsFallback = source === 'computer' ||
      (mode === 'duel' ? this.words.size < this.players.length : !this.words.has(this.setter));
    const fallback = needsFallback ? drawWord(this.pool.words, this.history, this.pool.filter, secureRandom) : undefined;
    const sharedAnswer = this.words.get(this.setter) ?? fallback;
    this.spectator = source === 'players' && this.setter !== null && this.words.has(this.setter) ? this.setter : null;
    this.entries = this.players.filter(({ id }) => id !== this.spectator).map((player) => {
      const other = this.players.find(({ id }) => player.id !== id)?.id;
      const word = mode === 'duel' ? this.words.get(other) ?? fallback : sharedAnswer;
      const answer = wordAnswer(word);
      const custom = typeof word === 'string' ? undefined : word;
      const clue = clueFor(answer, custom?.category ?? this.settings, clueMode, custom);
      return {
        player, answer, clue, aliases: custom ? [] : builtInAliases(answer), secondary: custom ? custom.secondary : secondaryClue(answer), secondaryRevealed: false,
        lives, maximumLives: lives, powerUsed: false, secondChanceAt: null, secondChanceUsed: false, shield: false, safetyNet: effect === 'shield', points: 0, correct: 0, attempts: 0, streak: this.settings.streaks ? createStreak() : null, solvedAt: null, misses: new Set(), hintUsed: false, forfeited: false,
      };
    });
    this.knownSetters = new Set(this.words.keys());
    this.words.clear();
    this.answer = this.shared ? wordAnswer(sharedAnswer) : null;
    this.revealed = new Map();
    this.precisionPositions = new Set();
    this.phase = 'reading';
    this.readingDeadline = time + readingSeconds * 1000;
    this.turn = null;
    this.turnDeadline = null;
    this.turnVersion = 0;
  }

  begin(time) {
    const seconds = this.roundSeconds || UNTIMED_ROUND_LIMIT;
    this.startedAt = time;
    this.deadline = time + seconds * 1000;
    for (const entry of this.entries) entry.deadline = this.deadline;
    if (!this.shared) {
      for (const entry of this.entries) {
        entry.engine = createRound({ answer: entry.answer, lives: entry.lives, seconds, secondary: entry.secondary, guessRule: this.settings.guessRule, aliases: entry.aliases },
          { now: this.now, startedAt: time, random: secureRandom });
      }
    }
    if (this.chaos?.effect === 'letter') {
      if (this.shared) {
        const hidden = this.hiddenSharedLetters();
        this.revealed.set(hidden[randomInt(hidden.length)], 'hint');
      } else {
        const selected = new Map();
        for (const entry of this.entries) {
          const key = answerKey(entry.answer);
          selected.set(key, entry.engine.revealFreeLetter(time, selected.get(key)));
        }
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

  remainingPowers(id) {
    const loadout = this.loadouts.get(id);
    return loadout.selected.length - loadout.used.size;
  }

  hiddenSharedLetters() {
    return [...new Set([...this.answer.toUpperCase()].filter((letter, index) =>
      alphabet.test(letter) && !this.revealed.has(letter) && !this.precisionPositions.has(index)))];
  }

  consumeProtection(entry) {
    if (entry.safetyNet) {
      entry.safetyNet = false;
      return true;
    }
    if (!entry.shield) return false;
    entry.shield = false;
    return true;
  }

  canUsePower(id, entry, time) {
    if (this.phase !== 'play' || !entry || entry.forfeited || entry.powerUsed || entry.secondChanceAt) return false;
    if (entry.engine && entry.engine.snapshot(time).outcome !== 'playing') return false;
    if (this.shared && !entry.lives) return false;
    return this.settings.mode !== 'turn' || this.turn === id;
  }

  powerCanBenefit(type, entry, time) {
    switch (type) {
      case 'life':
        return (entry.engine?.snapshot(time).remainingLives ?? entry.lives) < entry.maximumLives;
      case 'time':
        return !powerRestriction(type, this.settings);
      case 'letter':
        return this.shared ? this.hiddenSharedLetters().length > 0 : [...entry.answer.toUpperCase()].some(
          (letter) => alphabet.test(letter) && entry.engine.hasHiddenLetter(letter));
      case 'shield':
        return !entry.shield;
      default:
        return false;
    }
  }

  activatePower(id, { power, roundId, turnVersion }, time = this.now()) {
    this.tick(time);
    requireAction(roundId === this.roundId && this.phase === 'play', 'Power-ups require an active round.');
    const entry = this.entries.find(({ player }) => player.id === id);
    const loadout = this.loadouts.get(id);
    requireAction(loadout.selected.includes(power) && !loadout.used.has(power), 'That power-up is unavailable.');
    requireAction(this.canUsePower(id, entry, time) && (this.settings.mode !== 'turn' || turnVersion === this.turnVersion),
      'You cannot use another power-up now.');
    requireAction(this.powerCanBenefit(power, entry, time), 'That power-up would have no effect.');

    if (power === 'life') {
      if (entry.engine) entry.engine.restoreLife(time);
      else entry.lives++;
    } else if (power === 'time') {
      entry.engine.extendTimer(15, time);
      entry.deadline += 15_000;
      this.deadline = Math.max(this.deadline, entry.deadline);
    } else if (power === 'letter') {
      if (entry.engine) entry.engine.revealFreeLetter(time);
      else {
        const hidden = this.hiddenSharedLetters();
        this.revealed.set(hidden[randomInt(hidden.length)], 'hint');
      }
    } else entry.shield = true;

    entry.powerUsed = true;
    loadout.used.add(power);
    this.checkEnd(time);
  }

  offerSecondChance(entry, time) {
    if (!this.settings.secondChance || entry.secondChanceUsed || entry.secondChanceAt) return;
    if (this.shared && !this.sharedTiles().includes(null)) return;
    const actingWindow = this.settings.mode === 'turn' ? this.turnDeadline : Infinity;
    const expires = Math.min(time + SECOND_CHANCE_TIME, entry.deadline, actingWindow);
    if (expires <= time) return;
    entry.secondChanceUsed = true;
    entry.secondChanceAt = expires;
  }

  synonymMatches(entry, normalizedGuess) {
    return normalizedGuess === answerKey(entry.answer) || entry.aliases.some((alias) => answerKey(alias) === normalizedGuess);
  }

  finalWord(entry, value, time) {
    entry.secondChanceAt = null;
    let feedback;
    if (entry.engine) {
      feedback = entry.engine.tryFinalWord(value, time);
    } else {
      const solved = this.synonymMatches(entry, answerKey(value));
      entry.attempts++;
      if (solved) {
        const hidden = this.hiddenSharedLetters();
        for (const letter of hidden) this.revealed.set(letter, 'correct');
        entry.solvedAt = (time - this.startedAt) / 1000;
        entry.correct++;
        entry.points += hidden.length * 100 + 300;
      }
      feedback = solved ? 'correct' : 'incorrect';
    }
    this.checkEnd(time);
    if (this.phase === 'play' && this.settings.mode === 'turn') this.advanceTurn(time);
    return { feedback, finalAttempt: true };
  }

  guess(id, { kind, value, roundId, turnVersion }, time = this.now()) {
    this.tick(time);
    requireAction(roundId === this.roundId, 'That round is closed.');
    requireAction(this.phase !== 'reading', 'Wait for the reading countdown to finish.');
    requireAction(this.phase === 'play', 'That round is closed.');
    const entry = this.entries.find(({ player }) => player.id === id);
    requireAction(entry && !entry.forfeited, 'You are spectating this round.');
    requireAction(['letter', 'word', 'hint'].includes(kind), 'Invalid guess.');
    if (entry.secondChanceAt) requireAction(kind === 'word', 'Second Chance accepts one full-word guess only.');
    if (kind !== 'hint') {
      requireAction(typeof value === 'string' && value.length <= 100 && answerKey(value), 'Enter a guess.');
      value = value.toUpperCase().trim();
      if (kind === 'letter') requireAction(alphabet.test(value), 'Enter one letter.');
    } else {
      requireAction(this.settings.hints, 'Hints are disabled.');
      value ??= 'letter';
      requireAction(value === 'letter' || value === 'clue', 'Invalid hint choice.');
    }
    if (entry.secondChanceAt) {
      if (this.settings.mode === 'turn') {
        requireAction(id === this.turn && this.turnVersion === turnVersion, 'Wait for your turn.');
      }
      return this.finalWord(entry, value, time);
    }
    if (!this.shared) {
      const reveals = Boolean(entry.streak) && kind === 'letter' && entry.engine.hasHiddenLetter(value);
      let protectedMiss = false;
      const outcome = entry.engine.apply(kind, value, time, entry.shield || entry.safetyNet
        ? () => { protectedMiss = this.consumeProtection(entry); return protectedMiss; } : undefined);
      const feedback = typeof outcome === 'string' ? outcome : outcome.feedback;
      const streakBonus = updateStreak(entry.streak, feedback, reveals);
      if (feedback === 'incorrect' && entry.engine.snapshot(time).outcome === 'lost') this.offerSecondChance(entry, time);
      this.checkEnd(time);
      if (protectedMiss) return { feedback, protectedMiss, precisionCount: outcome.precisionCount };
      return streakBonus ? { feedback, streakBonus } : outcome;
    }
    requireAction(entry.lives > 0, 'You are spectating this round.');
    if (this.settings.mode === 'turn') {
      requireAction(id === this.turn && this.turnVersion === turnVersion, 'Wait for your turn.');
    }
    const answer = this.answer.toUpperCase();
    const hidden = this.hiddenSharedLetters();
    let protectedMiss = false;
    let feedback;
    if (kind === 'hint') {
      if (entry.hintUsed || entry.lives <= 1 || (value === 'clue' && !entry.secondary)) return 'unavailable';
      entry.hintUsed = true;
      entry.lives--;
      if (value === 'clue') entry.secondaryRevealed = true;
      else this.revealed.set(hidden[randomInt(hidden.length)], 'hint');
      feedback = value === 'clue' ? 'extra-clue' : 'hint';
    } else {
      const guess = answerKey(value);
      const key = `${kind}:${guess}`;
      if (entry.misses.has(key) || (kind === 'letter' && this.revealed.has(value))) return 'repeat';
      entry.attempts++;
      const correct = kind === 'word' ? this.synonymMatches(entry, guess) : answer.includes(value);
      if (correct) {
        const letters = kind === 'word' ? hidden : [value];
        for (const letter of letters) this.revealed.set(letter, 'correct');
        entry.correct++;
        if (this.revealed.size && !this.sharedTiles().includes(null)) entry.solvedAt = (time - this.startedAt) / 1000;
        entry.points += (kind === 'word' ? letters.length * 100 + 300 : hidden.includes(value) ? 100 : 0);
        feedback = 'correct';
      } else {
        entry.misses.add(key);
        protectedMiss = this.consumeProtection(entry);
        if (!protectedMiss) entry.lives--;
        const precisionCount = kind === 'word' && this.settings.guessRule === 'precision'
          ? revealPositionMatches(answer, guess, this.revealed, this.precisionPositions)
          : 0;
        feedback = precisionCount ? { feedback: 'incorrect', precisionCount } : 'incorrect';
      }
    }
    const result = typeof feedback === 'string' ? feedback : feedback.feedback;
    const streakBonus = updateStreak(entry.streak, result, kind === 'letter' && hidden.includes(value));
    if (result === 'incorrect' && !entry.lives) this.offerSecondChance(entry, time);
    this.checkEnd(time);
    if (this.phase === 'play' && !entry.secondChanceAt) this.advanceTurn(time);
    if (protectedMiss) return { feedback: result, protectedMiss, precisionCount: feedback.precisionCount };
    return streakBonus ? { feedback: result, streakBonus } : feedback;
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
      if (entry.secondChanceAt && time >= entry.secondChanceAt) {
        entry.secondChanceAt = null;
        changed = true;
        if (this.settings.mode === 'turn' && this.turn === entry.player.id) this.advanceTurn(time);
      }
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
    if (acting?.secondChanceAt) return changed;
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

  canSignal(id, time = this.now()) {
    if (this.report) return true;
    if (this.phase !== 'play' || this.knownSetters.has(id)) return false;
    const entry = this.entries.find(({ player }) => player.id === id);
    return Boolean(entry) && entry.engine?.snapshot(time).outcome !== 'won';
  }

  predictionChoices(id, time) {
    const entry = this.entries.find(({ player }) => player.id === id);
    if (!entry || entry.forfeited || entry.secondChanceAt) return [];
    const isEliminated = this.shared ? !entry.lives : ['lost', 'timeout'].includes(entry.engine.snapshot(time).outcome);
    if (!isEliminated) return [];
    const choices = this.entries.filter((item) => item.player.connected && !item.forfeited &&
      (item.secondChanceAt || (this.shared ? item.lives > 0 : item.engine.snapshot(time).outcome === 'playing')))
      .map(({ player }) => player.id);
    return choices.length >= 2 ? choices : [];
  }

  predict(id, target, time = this.now()) {
    this.tick(time);
    requireAction(this.phase === 'play', 'Predictions are closed.');
    requireAction(!this.predictions.has(id) && this.predictionChoices(id, time).includes(target), 'That prediction is unavailable.');
    this.predictions.set(id, target);
  }

  sharedTiles() {
    return [...this.answer.toUpperCase()].map((letter, index) =>
      !alphabet.test(letter) || this.revealed.has(letter) || this.precisionPositions.has(index) ? letter : null);
  }

  checkEnd(time) {
    if (this.phase !== 'play') return;
    const timedOut = time >= this.deadline;
    if (this.shared) {
      const solved = !this.sharedTiles().includes(null);
      if (!solved && !timedOut && this.entries.some((entry) => !entry.forfeited && (entry.lives || entry.secondChanceAt))) return;
    } else if (!timedOut && this.entries.some((entry) => !entry.forfeited && (entry.secondChanceAt || entry.engine.snapshot(time).outcome === 'playing'))) return;

    const multiplier = this.chaos?.type === 'double' ? 2 : 1;
    const scoring = { lives: this.roundLives, seconds: this.roundSeconds };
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
          accuracy: state.accuracy, points: outcome === 'forfeit' ? 0 : multiplier * independentScore(state, scoring) + (entry.streak?.points ?? 0),
        };
      }
      stats.correct += entry.correct;
      stats.attempts += entry.attempts;
      if (entry.solvedAt !== null) stats.fastest = Math.min(stats.fastest ?? Infinity, entry.solvedAt);
      return { id: player.id, answer, remainingLives: entry.lives, points: multiplier * entry.points + (entry.streak?.points ?? 0),
        accuracy: entry.attempts ? Math.round(100 * entry.correct / entry.attempts) : null,
        outcome: forfeited ? 'forfeit' : entry.lives === 0 && entry.solvedAt === null ? 'eliminated' : timedOut ? 'timeout' : 'finished' };
    });
    for (const row of rows) this.total.set(row.id, this.total.get(row.id) + row.points);
    this.report = rank(rows, this.shared);
    this.phase = this.number === this.settings.rounds ? 'final' : 'results';
  }

  view(id) {
    const entry = this.entries?.find(({ player }) => player.id === id);
    const base = { phase: this.phase, number: this.number, roundId: this.roundId };
    if (this.phase === 'reading' || this.phase === 'play') {
      if (this.chaos) base.chaos = this.chaos;
      if (this.chaos?.effect === 'life') base.roundLives = this.roundLives;
    }
    if (this.settings.powerLimit) {
      const { selected, used } = this.loadouts.get(id);
      base.powerUps = {
        usedThisRound: Boolean(entry?.powerUsed) && this.phase === 'play',
        shield: Boolean(entry?.shield) && this.phase === 'play',
        inventory: selected.map((type) => ({
          type, spent: used.has(type),
          available: !used.has(type) && this.canUsePower(id, entry, this.now()) && this.powerCanBenefit(type, entry, this.now()),
        })),
      };
    }
    if (this.phase === 'words') return {
      ...base, deadline: this.wordDeadline, canSet: this.canSet(id) && !this.words.has(id),
      submitted: [...this.words.keys()],
    };
    if (this.report) return { ...base, report: this.report, signalsAllowed: true,
      correctPredictions: [...this.predictions].filter(([, target]) => this.report.some(({ id: winnerId, rank: place }) =>
        winnerId === target && place === 1)).map(([voter, target]) => ({ voter, target })),
      performance: this.phase === 'final' ? this.performance.get(id) : undefined,
      totals: rank([...this.total].map(([playerId, points]) => ({ id: playerId, points })), true) };
    const clue = entry?.clue ?? this.entries[0]?.clue;
    if (this.phase === 'reading') {
      return { ...base, deadline: this.readingDeadline, clue, canGuess: false, hint: false };
    }
    const state = entry?.engine?.snapshot();
    const secondChance = entry?.secondChanceAt ? { deadline: entry.secondChanceAt } : null;
    const spectator = !entry || entry.forfeited || (!secondChance &&
      (this.shared ? entry.lives === 0 : state.outcome === 'lost' || state.outcome === 'timeout'));
    const letters = state?.letters ?? Object.fromEntries(this.revealed);
    if (this.shared && entry) {
      for (const miss of entry.misses) if (miss.startsWith('letter:')) letters[miss.slice(7)] = 'incorrect';
    }
    return {
      ...base, clue, startedAt: this.startedAt,
      signalsAllowed: this.canSignal(id),
      ...(this.predictions.has(id) ? { prediction: this.predictions.get(id) }
        : spectator ? { predictionChoices: this.predictionChoices(id, this.now()) } : {}), deadline: this.roundSeconds ? entry?.deadline ?? this.deadline : null, spectator, turn: this.turn, turnDeadline: this.turnDeadline,
      turnVersion: this.turnVersion, ...(secondChance ? { secondChance } : {}), tiles: this.shared ? this.sharedTiles() : state?.tiles ?? [],
      precisionPositions: this.shared
        ? [...this.precisionPositions].filter((index) => !this.revealed.has(this.answer.toUpperCase()[index]))
        : state?.precisionPositions ?? [],
      letters, canGuess: !spectator && !secondChance && (this.shared ? this.turn === null ? this.settings.mode !== 'turn' : id === this.turn
        : state.outcome === 'playing'), hint: this.settings.hints && !spectator && !secondChance &&
          (this.shared ? !entry.hintUsed && entry.lives > 1 : state.hintAvailable),
      ...(entry?.streak ? { streak: entry.streak.length } : {}),
      extraClueAvailable: Boolean(entry?.secondary),
      secondary: entry?.secondaryRevealed ? entry.secondary : state?.secondary ?? null,
      progress: this.entries.map((item) => {
        const current = item.engine?.snapshot();
        return { id: item.player.id, lives: current?.remainingLives ?? item.lives, points: item.points * (this.chaos?.type === 'double' ? 2 : 1) + (item.streak?.points ?? 0),
          revealed: current?.tiles.filter((tile) => tile && alphabet.test(tile)).length,
          outcome: item.forfeited ? 'forfeit' : item.secondChanceAt ? 'second chance' : current?.outcome ?? (item.lives ? 'playing' : 'eliminated') };
      }),
    };
  }
}
