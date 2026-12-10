import { CLUE_MODES, READING_SECONDS } from './clue-options.js';
import { escapeHtml } from './packs.js';

export function clueSettings({ readingSeconds, clueMode }) {
  return `<label>Reading time<select name="readingSeconds">${READING_SECONDS.map((seconds) =>
    `<option value="${seconds}" ${seconds === readingSeconds ? 'selected' : ''}>${seconds} seconds</option>`).join('')}</select></label>
    <label>Clue display<select name="clueMode">${Object.entries(CLUE_MODES).map(([id, label]) =>
    `<option value="${id}" ${id === clueMode ? 'selected' : ''}>${label}</option>`).join('')}</select></label>`;
}

export function clueDisplay({ category, riddle, missingRiddle } = {}, reading = false) {
  return `${category ? `<p class="clue-category">Category <strong>${escapeHtml(category)}</strong></p>` : ''}
    ${missingRiddle && reading ? '<p>No written riddle is available for this entry.</p>' : ''}
    ${!riddle ? '' : reading ? `<p class="reading-riddle">${escapeHtml(riddle)}</p>` :
    `<div class="riddle-reveal">
      <button type="button" id="starting-riddle" aria-label="Show starting riddle"
        aria-expanded="false" aria-controls="starting-riddle-text">
        <span class="riddle-cover" aria-hidden="true"><span class="riddle-stars"><i></i><i></i><i></i></span>Reveal starting riddle</span>
      </button>
      <span id="starting-riddle-text" aria-hidden="true">${escapeHtml(riddle)}</span>
    </div>`}`;
}

export function readingDisplay(clue, deadline) {
  return `<div class="reading-screen">
    ${clueDisplay(clue, true)}
    <p>Round starts in <output class="reading-count" data-reading-clock data-deadline="${deadline}" aria-live="off"></output></p>
  </div>`;
}

export function bindRiddle(button) {
  if (!button) return;
  const text = button.parentElement.querySelector('#starting-riddle-text');
  function reveal(open) {
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', `${open ? 'Hide' : 'Show'} starting riddle`);
    text.setAttribute('aria-hidden', String(!open));
    if (open) button.setAttribute('aria-describedby', 'starting-riddle-text');
    else button.removeAttribute('aria-describedby');
  }
  button.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') reveal(true);
  });
  button.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') reveal(false);
  });
  button.addEventListener('click', () => reveal(button.getAttribute('aria-expanded') !== 'true'));
  button.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') reveal(false);
  });
}

export function updateReadingClock(node, remainingMs) {
  const seconds = String(Math.max(0, Math.ceil(remainingMs / 1000)));
  if (node.textContent !== seconds) node.textContent = seconds;
}
