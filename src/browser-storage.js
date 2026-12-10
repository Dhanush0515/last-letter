const fallback = { localStorage: new Map(), sessionStorage: new Map() };
export const SESSION_KEY = 'last-letter-session';

export function readStored(key, scope = 'localStorage') {
  if (fallback[scope].has(key)) return fallback[scope].get(key);
  try {
    return globalThis[scope].getItem(key);
  } catch {
    return fallback[scope].get(key) ?? null;
  }
}

export function writeStored(key, value, scope = 'localStorage') {
  fallback[scope].set(key, value);
  try {
    if (value === null) globalThis[scope].removeItem(key);
    else globalThis[scope].setItem(key, value);
    fallback[scope].delete(key);
  } catch {
    // Keep the current page usable with temporary settings.
  }
}

export function readJSON(key) {
  try { return JSON.parse(readStored(key)); }
  catch { return null; }
}

export function localId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
