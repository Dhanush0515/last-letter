import { applyDisplay, displayControls, preferences, updatePreferences } from './preferences.js';

export function openSettings({ app, show, menu }) {
  show(`<section class="panel">
    <button class="text-button" data-settings-back>← Main menu</button>
    <h1 class="screen-title" tabindex="-1">SETTINGS</h1>
    <form id="arcade-settings">${displayControls(preferences())}</form>
  </section>`);
  app.querySelector('[data-settings-back]').addEventListener('click', menu);
  app.querySelector('#arcade-settings').addEventListener('input', (event) => {
    applyDisplay(updatePreferences({ [event.target.name]: event.target.checked }));
  });
}
