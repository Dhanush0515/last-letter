const KEY = 'last-letter-preferences';
const defaults = { crt: true, reducedMotion: false, effects: true, master: 65, music: false, musicVolume: 35,
  nickname: '', avatar: 'ghost' };

export function preferences() {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return { ...defaults };
  }
}

export function updatePreferences(changes) {
  const next = { ...preferences(), ...changes };
  localStorage.setItem(KEY, JSON.stringify(next));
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
  </fieldset>`;
}
