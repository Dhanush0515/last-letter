import { AVATARS } from './online-options.js';
import { escapeHtml } from './packs.js';
import { audioControls, playSound, updateAudio } from './audio.js';
import { applyDisplay, displayControls, preferences, updatePreferences } from './preferences.js';

export function openSettings({ app, show, menu }) {
  const current = preferences();
  show(`<section class="panel">
    <button class="text-button" data-settings-back>← Main menu</button>
    <h1 class="screen-title" tabindex="-1">SETTINGS</h1>
    <form id="arcade-settings"><fieldset class="preference-group"><legend>Guest profile</legend>
      <label>Nickname <input type="text" name="nickname" maxlength="20" autocomplete="nickname" value="${escapeHtml(current.nickname)}"></label>
      <label>Avatar <select name="avatar">${AVATARS.map((avatar) => `<option ${avatar === current.avatar ? 'selected' : ''}>${avatar}</option>`).join('')}</select></label>
    </fieldset>${displayControls(current)}${audioControls(current)}</form>
  </section>`);
  app.querySelector('[data-settings-back]').addEventListener('click', menu);
  const form = app.querySelector('#arcade-settings');
  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('input', (event) => {
    const input = event.target;
    const value = input.type === 'range' ? Number(input.value) : input.type === 'checkbox' ? input.checked : input.value;
    const settings = updatePreferences({ [input.name]: value });
    applyDisplay(settings);
    updateAudio(settings);
    if (input.type === 'range') input.nextElementSibling.value = `${value}%`;
    if (input.name === 'effects' && value) playSound('select');
  });
}
