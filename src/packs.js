import { readJSON, writeStored } from './browser-storage.js';
import { validateEntry } from './word-entries.js';
import { answerKey } from './word-format.js';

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
    let valid;
    try { valid = validateEntry(entry); }
    catch (error) { throw new Error(`Entry ${index + 1}: ${error.message}`); }
    const key = answerKey(valid.answer);
    if (seen.has(key)) throw new Error(`Entry ${index + 1} duplicates an earlier answer.`);
    seen.add(key);
    return typeof entry === 'string' ? valid.answer : valid;
  });
  const pack = { name, words };
  enforcePackSize(JSON.stringify(pack));
  return pack;
}

function enforcePackSize(text) {
  if (new TextEncoder().encode(text).length > FILE_LIMIT) throw new Error('Word packs must be at most 12 KB.');
}

export function formatPackLine(entry) {
  if (typeof entry === 'string') return entry;
  return [entry.answer, entry.category, entry.difficulty, entry.riddle, entry.secondary].map((part) => part ?? '').join('\t');
}

export function parsePackLine(line) {
  if (!line.includes('\t')) return line;
  const parts = line.split('\t');
  if (parts.length > 5) throw new Error('Use at most five tab-separated fields per entry.');
  const [answer, category, difficulty, riddle, secondary] = parts;
  return { answer, category, difficulty, riddle, secondary };
}

export function packEntries(pack, difficulty) {
  const included = Array.isArray(difficulty) ? difficulty : [difficulty];
  return pack?.words.flatMap((value) => {
    const entry = typeof value === 'string' ? { answer: value } : value;
    return entry.difficulty && !included.includes(entry.difficulty) ? [] : [{ category: pack.name, ...entry }];
  }) ?? [];
}

export function parsePack(text, name, json) {
  enforcePackSize(text);
  if (!json) return validatePack({ name, words: text.split(/\r?\n/).filter((line) => line.trim()).map(parsePackLine) });
  let input;
  try {
    input = JSON.parse(text);
  } catch {
    throw new Error('Invalid JSON. Import a word-pack export or an array of entries.');
  }
  return validatePack(Array.isArray(input) ? { name, words: input } : input);
}

export function getPacks() {
  const stored = readJSON(KEY);
  if (!Array.isArray(stored)) return [];
  const packs = [];
  const ids = new Set();
  for (const pack of stored.slice(0, 30)) {
    if (typeof pack?.id !== 'string' || !/^[a-f0-9-]{32,36}$/.test(pack.id) || ids.has(pack.id)) continue;
    try {
      packs.push({ ...validatePack(pack), id: pack.id });
      ids.add(pack.id);
    } catch { /* Skip malformed entries without hiding other packs. */ }
  }
  return packs;
}

export function writePacks(packs) {
  writeStored(KEY, JSON.stringify(packs));
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

export function packOptions(selected = '') {
  return getPacks().map(({ id, name, words }) => `<option value="${escapeHtml(id)}" ${id === selected ? 'selected' : ''}>
    ${escapeHtml(name)} (${words.length})</option>`).join('');
}
