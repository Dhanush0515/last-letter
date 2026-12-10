import { validateEntry } from './word-entries.js';
import { answerKey, wordAnswer } from './word-format.js';
import { DIFFICULTIES } from './words.js';
import { localId } from './browser-storage.js';
import { escapeHtml, FILE_LIMIT, PACK_LIMIT, getPacks, formatPackLine, parsePack, parsePackLine, writePacks } from './packs.js';

export function openPacks({ app, show, menu }) {
  let selected;
  let draft;
  const render = () => {
    const packs = getPacks();
    const pack = packs.find(({ id }) => id === selected);
    const current = draft ?? pack;
    show(`<section class="panel pack-screen">
      <button class="text-button" data-pack="back">← Main menu</button>
      <h1 class="screen-title" tabindex="-1">WORD PACKS</h1>
      <div class="pack-list">${packs.map(({ id, name, words }) =>
        `<button class="online-button" data-pack="open" data-id="${id}" aria-pressed="${selected === id}">
          ${escapeHtml(name)} · ${words.length} entries</button>`).join('')}
        <button class="online-button" data-pack="new">+ New pack</button>
      </div>
      <form id="pack-form">
        <label>Pack name<input name="name" required maxlength="36" value="${escapeHtml(current?.name)}"></label>
        <label>Entries <small>One per line · 2–${PACK_LIMIT} entries. Optional tab-separated fields: answer, category, difficulty, riddle, extra clue.</small>
          <textarea name="words" required maxlength="${FILE_LIMIT}" rows="8">${escapeHtml(current?.words.map(formatPackLine).join('\n'))}</textarea>
        </label>
        ${current ? `<p>${current.words.filter((word) => typeof word === 'string' || !word.riddle).length} without a starting riddle ·
          ${current.words.filter((word) => typeof word === 'string' || !word.secondary).length} without an extra clue</p>` : ''}
        <details><summary>Add or update an entry by answer</summary>
          <div class="settings">
            <label>Answer<input name="answer" maxlength="60"></label>
            <label>Category<input name="category" maxlength="36"></label>
            <label>Difficulty<select name="difficulty"><option value="">Any difficulty</option>
              ${DIFFICULTIES.map((name) => `<option>${name}</option>`).join('')}</select></label>
            <label>Starting riddle<input name="riddle" maxlength="200"></label>
            <label>Extra clue<input name="secondary" maxlength="180"></label>
          </div>
          <button type="button" class="online-button" data-pack="entry">Apply entry to list</button>
        </details>
        <button class="primary" type="submit">SAVE PACK</button>
      </form>
      <div class="pack-list">
        <label class="pack-import">Import JSON or TXT <input type="file" accept=".json,.txt,application/json,text/plain"></label>
        ${pack ? '<button class="online-button" data-pack="json">Export JSON</button><button class="online-button" data-pack="txt">Export TXT</button><button class="online-button danger" data-pack="delete">Delete pack</button>' : ''}
      </div><p class="feedback" id="pack-feedback" role="status"></p>
    </section>`);
    const root = app.querySelector('.pack-screen');
    const message = (text) => { root.querySelector('#pack-feedback').textContent = text; };
    root.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(event.target);
      try {
        const updated = { ...parsePack(data.get('words'), data.get('name'), false), id: selected ?? localId() };
        if (!selected && packs.length >= 30) throw new Error('Delete an existing pack before adding another (limit 30).');
        writePacks(selected ? packs.map((item) => item.id === selected ? updated : item) : [...packs, updated]);
        selected = updated.id;
        draft = undefined;
        render();
        app.querySelector('#pack-feedback').textContent = `Saved ${updated.words.length} entries.`;
      } catch (error) {
        message(error.message);
      }
    });
    root.addEventListener('change', async (event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      try {
        if (file.size > FILE_LIMIT) throw new Error('Word pack files must be at most 12 KB.');
        draft = parsePack(await file.text(), file.name.replace(/\.[^.]+$/, '').slice(0, 36), /\.json$/i.test(file.name));
        if (!root.isConnected) return;
        selected = undefined;
        render();
        app.querySelector('#pack-feedback').textContent = 'Imported into the editor. Save to add this pack.';
      } catch (error) {
        message(error.message);
      }
    });
    root.addEventListener('click', (event) => {
      const button = event.target.closest('[data-pack]');
      if (!button) return;
      const { pack: action, id } = button.dataset;
      if (action === 'entry') {
        const form = root.querySelector('#pack-form');
        const data = new FormData(form);
        try {
          const entry = validateEntry(Object.fromEntries(data));
          const key = answerKey(entry.answer);
          const lines = form.elements.words.value.split(/\r?\n/).filter((line) => line.trim());
          const index = lines.findIndex((line) => answerKey(wordAnswer(parsePackLine(line))) === key);
          if (index === -1) lines.push(formatPackLine(entry));
          else lines[index] = formatPackLine(entry);
          form.elements.words.value = lines.join('\n');
          message('Entry updated in the list. Save pack to keep your changes.');
        } catch (error) {
          message(error.message);
        }
      } else if (action === 'back') menu();
      else if (action === 'open' || action === 'new') {
        selected = id;
        draft = undefined;
        render();
      } else if (action === 'delete' && confirm(`Delete "${pack.name}"?`)) {
        writePacks(packs.filter((item) => item.id !== selected));
        selected = undefined;
        render();
      } else if (action === 'json' || action === 'txt') {
        const { name, words } = pack;
        const value = action === 'json' ? JSON.stringify({ name, words }) : words.map(formatPackLine).join('\n');
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([value], { type: action === 'json' ? 'application/json' : 'text/plain' }));
        link.download = `${name.replace(/[^a-z0-9 _-]/gi, '') || 'word-pack'}.${action}`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      }
    });
  };
  render();
}
