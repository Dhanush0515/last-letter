const sprite = [
  '    11111111    ',
  '  112222222211  ',
  ' 12222332222221 ',
  ' 12222222222221 ',
  '1222442222442221',
  '1222442222442221',
  '1222222222222221',
  ' 12255555522221 ',
  '  112222222211  ',
  '    11111111    ',
  '    12222221    ',
  '    12332221    ',
  '    12222221    ',
  '    12222221    ',
  '    11111111    ',
];
const palette = { 1: '#33254b', 2: '#b58dfa', 3: '#e4caff', 4: '#211a36', 5: '#794eb1' };

export function drawArcade(canvas, lost = 6, total = 6) {
  const context = canvas.getContext('2d');
  const pixel = (x, y, width, height, color) => {
    context.fillStyle = color;
    context.fillRect(x, y, width, height);
  };
  context.clearRect(0, 0, 92, 74);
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

  const stages = Math.ceil(lost * 6 / total);
  if (stages >= 1) {
    sprite.forEach((row, y) => {
      if (y >= 10 && stages < 2) return;
      [...row].forEach((color, x) => {
        if (palette[color]) pixel(40 + x * 2, 24 + y * 2, 2, 2, palette[color]);
      });
    });
  }
  if (stages >= 3) {
    pixel(45, 46, 5, 4, '#33254b');
    pixel(43, 44, 5, 4, '#b58dfa');
  }
  if (stages >= 4) {
    pixel(62, 46, 5, 4, '#33254b');
    pixel(64, 44, 5, 4, '#b58dfa');
  }
  if (stages >= 5) pixel(49, 53, 5, 5, '#9872da');
  if (stages >= 6) pixel(58, 53, 5, 5, '#9872da');
}
