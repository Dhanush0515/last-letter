import { readFile } from 'node:fs/promises';

export async function shareableIndex(filename, publicUrl) {
  const site = new URL(publicUrl);
  if (!['http:', 'https:'].includes(site.protocol) || site.href !== `${site.origin}/`) {
    throw new Error('Invalid public site URL.');
  }
  const index = await readFile(filename, 'utf8');
  const canonical = site.href;
  const image = new URL('/social-preview.png', canonical).href;
  return index
    .replace('<!-- public-page -->', [
      `<link rel="canonical" href="${canonical}">`,
      `  <meta property="og:url" content="${canonical}">`,
    ].join('\n'))
    .replaceAll('content="/social-preview.png"', `content="${image}"`);
}
