import { answerKey, formatWord } from './word-format.js';

export const PACK_LIMIT = 80;
export const FILE_LIMIT = 12_000;
const KEY = 'last-letter-packs';

export function validatePack(input) {
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  if (!name || name.length > 36 || /[\p{C}]/u.test(name)) throw new Error('Use a pack name of 1–36 characters.');
  if (!Array.isArray(input.words) || input.words.length < 2 || input.words.length > PACK_LIMIT) {
    throw new Error(`Include 2–${PACK_LIMIT} entries.`);
  }
  const seen = new Set();
  const words = input.words.map((entry, index) => {
    const word = typeof entry === 'string' && entry.length <= 90 ? formatWord(entry) : '';
    const key = answerKey(word);
    if (word.length > 60 || key.length < 2 || !/[a-z]/i.test(word) ||
        !/^[a-z0-9 '",.!?&:;()\-]+$/i.test(word)) throw new Error(`Entry ${index + 1} needs letters and up to 60 characters.`);
    if (seen.has(key)) throw new Error(`Entry ${index + 1} duplicates an earlier answer.`);
    seen.add(key);
    return word;
  });
  return { name, words };
}

export function parsePack(text, name, json) {
  if (new TextEncoder().encode(text).length > FILE_LIMIT) throw new Error('Word pack files must be at most 12 KB.');
  if (!json) return validatePack({ name, words: text.split(/\r?\n/).filter((line) => line.trim()) });
  let input;
  try {
    input = JSON.parse(text);
  } catch {
    throw new Error('Invalid JSON. Import a word-pack export or an array of entries.');
  }
  return validatePack(Array.isArray(input) ? { name, words: input } : input);
}

export function getPacks() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? [];
  } catch {
    return [];
  }
}

export function writePacks(packs) {
  localStorage.setItem(KEY, JSON.stringify(packs));
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

export function packOptions(selected = '') {
  return getPacks().map(({ id, name, words }) => `<option value="${escapeHtml(id)}" ${id === selected ? 'selected' : ''}>
    ${escapeHtml(name)} (${words.length})</option>`).join('');
}
