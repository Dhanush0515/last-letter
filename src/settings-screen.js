import { audioControls, playSound, updateAudio } from './audio.js';
import { applyDisplay, displayControls, preferences, updatePreferences } from './preferences.js';

export function openSettings({ app, show, menu }) {
  show(`<section class="panel">
    <button class="text-button" data-settings-back>← Main menu</button>
    <h1 class="screen-title" tabindex="-1">SETTINGS</h1>
    <form id="arcade-settings">${displayControls(preferences())}${audioControls(preferences())}</form>
  </section>`);
  app.querySelector('[data-settings-back]').addEventListener('click', menu);
  app.querySelector('#arcade-settings').addEventListener('input', (event) => {
    const input = event.target;
    const value = input.type === 'range' ? Number(input.value) : input.checked;
    const settings = updatePreferences({ [input.name]: value });
    applyDisplay(settings);
    updateAudio(settings);
    if (input.type === 'range') input.nextElementSibling.value = `${value}%`;
    if (input.name === 'effects' && value) playSound('select');
  });
}
