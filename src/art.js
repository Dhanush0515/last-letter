import { CHARACTERS, characterStage } from './characters.js';

export function drawArcade(canvas, lost = 6, total = 6, id = 'classic', compact = false) {
  const context = canvas.getContext('2d');
  const pixel = (x, y, width, height, color) => {
    context.fillStyle = color;
    context.fillRect(x, y, width, height);
  };
  context.clearRect(0, 0, 92, 74);
  if (!compact) {
    for (let x = 4; x < 92; x += 7) {
      for (let y = 4; y < 73; y += 7) pixel(x, y, 1, 1, '#272743');
    }
    for (const [x, y] of [[15, 19], [74, 29], [70, 53], [17, 44]]) {
      pixel(x, y - 2, 1, 5, '#665080');
      pixel(x - 2, y, 5, 1, '#665080');
    }

    pixel(15, 62, 57, 3, '#514365');
    pixel(20, 59, 47, 3, '#947362');
    pixel(27, 12, 4, 47, '#a27a69');
    pixel(29, 13, 2, 46, '#634659');
    pixel(27, 10, 35, 4, '#b68b73');
    pixel(55, 14, 2, 11, '#cfa36f');
    for (let step = 0; step < 7; step++) pixel(31 + step, 21 - step, 2, 2, '#836075');

  }
  const { color, trim, head } = CHARACTERS[id] ?? CHARACTERS.classic;
  const palette = { '#': color, '+': trim, o: '#211a36' };
  const stages = characterStage(lost, total);
  if (compact) context.translate(-8, -13);
  if (stages >= 1) {
    head.forEach((row, y) => {
      [...row].forEach((tone, x) => {
        if (palette[tone]) pixel(44 + x * 3, 23 + y * 3, 3, 3, palette[tone]);
      });
    });
  }
  if (stages >= 2) {
    const width = id === 'classic' ? 3 : 12;
    pixel(56 - Math.floor(width / 2), 44, width, 10, color);
    if (id !== 'classic') pixel(51, 48, 10, 2, trim);
  }
  for (const [stage, x, y] of [[3, 45, 45], [4, 62, 45], [5, 51, 54], [6, 58, 54]]) {
    if (stages >= stage) pixel(x, y, stage <= 4 ? 6 : 4, stage <= 4 ? 3 : 5, color);
  }
  if (!compact) {
    for (let i = 0; i < total; i++) pixel(45 + i * 4, 66, 2, 2, i < lost ? '#f67692' : '#5d5677');
  }
  if (compact) context.translate(8, 13);
}

export function react(canvas, reaction) {
  if (!canvas || !['correct', 'incorrect', 'hint', 'victory', 'defeat'].includes(reaction)) return;
  canvas.removeAttribute('data-reaction');
  void canvas.offsetWidth;
  canvas.dataset.reaction = reaction;
}
