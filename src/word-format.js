export function formatWord(value) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '')
    .replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[‐‑–—]/g, '-')
    .trim().replace(/\s+/g, ' ');
}

export function answerKey(value) {
  return formatWord(value).toUpperCase().replace(/[^A-Z0-9]/g, '');
}
