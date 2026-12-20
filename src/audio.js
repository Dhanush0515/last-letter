import { preferences } from './preferences.js';

const effects = {
  navigation: [[440, .055], [660, .055]],
  select: [[520, .065]],
  correct: [[659, .07], [988, .12]],
  streak: [[659, .06], [880, .06], [1047, .12]],
  incorrect: [[180, .10], [120, .14]],
  hint: [[440, .07], [550, .07], [740, .12]],
  countdown: [[880, .10], [880, .10]],
  victory: [[523, .10], [659, .10], [784, .10], [1047, .28]],
  defeat: [[392, .12], [330, .12], [247, .12], [165, .26]],
  join: [[590, .07], [750, .11]],
  start: [[392, .09], [523, .09], [784, .18]],
};
// An original short square-wave loop with a quiet triangle-wave bass.
const melody = [262, 0, 330, 392, 349, 0, 330, 294, 220, 0, 294, 349, 330, 294, 262, 0];
const bass = [131, 131, 110, 98];
const beat = .20;
let context;
let effectBus;
let musicBus;
let musicTimer;
let nextBeat;
let step = 0;

function note(bus, pitch, at, duration, level, type = 'square') {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = pitch;
  envelope.gain.setValueAtTime(.0001, at);
  envelope.gain.exponentialRampToValueAtTime(level, at + .012);
  envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
  oscillator.connect(envelope).connect(bus);
  oscillator.start(at);
  oscillator.stop(at + duration + .01);
}

function schedule() {
  if (nextBeat < context.currentTime) nextBeat = context.currentTime + .03;
  while (nextBeat < context.currentTime + .28) {
    const pitch = melody[step % melody.length];
    if (pitch) note(musicBus, pitch, nextBeat, .16, .035);
    if (step % 4 === 0) note(musicBus, bass[Math.floor(step / 4) % bass.length], nextBeat, .28, .055, 'triangle');
    step++;
    nextBeat += beat;
  }
}

export function updateAudio(settings = preferences()) {
  if (!context) return;
  effectBus.gain.value = settings.effects ? settings.master / 100 : 0;
  musicBus.gain.value = settings.music ? (settings.master * settings.musicVolume) / 10_000 : 0;
  if (settings.music && !musicTimer && context.state === 'running') {
    nextBeat = context.currentTime + .05;
    schedule();
    musicTimer = setInterval(schedule, 125);
  } else if (!settings.music && musicTimer) {
    clearInterval(musicTimer);
    musicTimer = undefined;
  }
}

export function unlockAudio() {
  const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Audio) return;
  try {
    if (!context) {
      context = new Audio();
      effectBus = context.createGain();
      musicBus = context.createGain();
      effectBus.connect(context.destination);
      musicBus.connect(context.destination);
    }
    if (context.state === 'running') updateAudio();
    else void context.resume().then(() => updateAudio()).catch(() => {});
  } catch {
    // Sound is optional on browsers without a usable audio output.
  }
}

export function playSound(event) {
  if (context?.state !== 'running' || !effects[event] || !preferences().effects) return;
  let at = context.currentTime + .015;
  for (const [pitch, duration] of effects[event]) {
    note(effectBus, pitch, at, duration, .11);
    at += duration * .82;
  }
}

export function audioControls(settings) {
  const check = (key, label) => `<label><input type="checkbox" name="${key}" ${settings[key] ? 'checked' : ''}> ${label}</label>`;
  const volume = (key, label) => `<label class="volume-label">${label}
    <input type="range" name="${key}" min="0" max="100" value="${settings[key]}"><output>${settings[key]}%</output>
  </label>`;
  return `<fieldset class="preference-group"><legend>Audio</legend>
    ${volume('master', 'Master volume')}
    ${check('effects', 'Sound effects')}
    ${check('music', 'Background music')}
    ${volume('musicVolume', 'Music volume')}
  </fieldset>`;
}
