import { drawArcade } from './art.js';
import { CHARACTERS, getCharacter, saveCharacter } from './characters.js';

export function openCharacters({ app, show, menu }) {
  function render() {
    const selected = getCharacter();
    show(`<section class="panel">
      <button class="text-button" data-character-back>← Main menu</button>
      <h1 class="screen-title" tabindex="-1">CHARACTER SELECT</h1>
      <div class="character-grid">${Object.entries(CHARACTERS).map(([id, { name }]) => `
        <button class="character-card" data-select-character="${id}" aria-pressed="${id === selected}">
          <canvas width="92" height="74" aria-hidden="true"></canvas><span>${name}</span>
        </button>`).join('')}</div>
      <p class="feedback" id="character-feedback" role="status"></p>
    </section>`);
    for (const button of app.querySelectorAll('[data-select-character]')) {
      const id = button.dataset.selectCharacter;
      drawArcade(button.querySelector('canvas'), 6, 6, id, true);
      button.addEventListener('click', () => {
        saveCharacter(id);
        for (const card of app.querySelectorAll('[data-select-character]')) card.setAttribute('aria-pressed', String(card === button));
        app.querySelector('#character-feedback').textContent = `${CHARACTERS[id].name} selected.`;
      });
    }
    app.querySelector('[data-character-back]').addEventListener('click', menu);
  }
  render();
}
