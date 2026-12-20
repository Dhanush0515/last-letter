import { GUESS_RULES } from './precision.js';
import { readJSON, writeStored } from './browser-storage.js';
import { AVATARS } from './online-options.js';

const KEY = 'last-letter-preferences';
const defaults = { crt: true, reducedMotion: false, effects: true, master: 65, music: false, musicVolume: 35,
  nickname: '', avatar: 'ghost', guessRule: 'classic', reactionSounds: false, reactionMotion: true };

function validated(input) {
  const next = { ...defaults };
  for (const key of ['crt', 'reducedMotion', 'effects', 'music', 'reactionSounds', 'reactionMotion']) {
    if (typeof input?.[key] === 'boolean') next[key] = input[key];
  }
  for (const key of ['master', 'musicVolume']) {
    if (Number.isFinite(input?.[key])) next[key] = Math.min(100, Math.max(0, Math.round(input[key])));
  }
  if (typeof input?.nickname === 'string') next.nickname = input.nickname.replace(/[\p{C}<>]/gu, '').slice(0, 20);
  if (typeof input?.guessRule === 'string' && Object.hasOwn(GUESS_RULES, input.guessRule)) next.guessRule = input.guessRule;
  if (AVATARS.includes(input?.avatar)) next.avatar = input.avatar;
  return next;
}

export function preferences() {
  return validated(readJSON(KEY));
}

export function updatePreferences(changes) {
  const next = validated({ ...preferences(), ...changes });
  writeStored(KEY, JSON.stringify(next));
  return next;
}

export function applyDisplay({ crt, reducedMotion } = preferences()) {
  document.documentElement.classList.toggle('crt', crt);
  document.documentElement.classList.toggle('reduce-motion', reducedMotion);
}

export function displayControls(settings) {
  return `<fieldset class="preference-group"><legend>Display</legend>
    <label><input type="checkbox" name="crt" ${settings.crt ? 'checked' : ''}> CRT scanlines</label>
    <label><input type="checkbox" name="reducedMotion" ${settings.reducedMotion ? 'checked' : ''}> Reduce motion</label>
    <label><input type="checkbox" name="reactionMotion" ${settings.reactionMotion ? 'checked' : ''}> Animate room reactions</label>
    <label><input type="checkbox" name="reactionSounds" ${settings.reactionSounds ? 'checked' : ''}> Play room reaction sounds</label>
  </fieldset>`;
}
