import { luckyEffects } from '../src/party-options.js';
import { answerKey, wordAnswer } from '../src/word-format.js';

const effects = { 'extra-life': 'life', 'head-start': 'letter', 'safety-net': 'shield' };

export function scheduleChaos(settings, random) {
  const availableRounds = Array.from({ length: settings.rounds }, (_, index) => index + 1);
  const schedule = new Map();
  for (const type of settings.chaosTypes) {
    const [round] = availableRounds.splice(Math.floor(random() * availableRounds.length), 1);
    const lucky = type === 'lucky' ? luckyEffects(settings) : null;
    schedule.set(round, { type, effect: lucky ? lucky[Math.floor(random() * lucky.length)] : effects[type] });
  }
  return schedule;
}

export function requiresHeadStartWords(settings) {
  return settings.chaosTypes.includes('head-start') ||
    (settings.chaosTypes.includes('lucky') && luckyEffects(settings).includes('letter'));
}

export function supportsHeadStart(entry) {
  return new Set(answerKey(wordAnswer(entry)).match(/[A-Z]/g)).size >= 2;
}
