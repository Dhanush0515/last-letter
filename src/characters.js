import { readStored, writeStored } from './browser-storage.js';

export const CHARACTERS = {
  classic: { name: 'Classic', color: '#f7e9d8', trim: '#ffe17e', head: ['..####..', '.#....#.', '#......#', '#.o..o.#', '#......#', '.#.oo.#.', '..####..'] },
  knight: { name: 'Knight', color: '#88a8d6', trim: '#ffca55', head: ['....+...', '..##+...', '.#####..', '########', '##oooo##', '########', '..####..'] },
  ninja: { name: 'Ninja', color: '#7465aa', trim: '#ff777e', head: ['..####..', '.######+', '#######.', '#+o++o+#', '########', '.######.', '..####..'] },
  robot: { name: 'Robot', color: '#70d4fa', trim: '#f5c964', head: ['...++...', '....+...', '.######.', '########', '+#o##o#+', '+######+', '.#++++#.'] },
  skeleton: { name: 'Skeleton', color: '#f3e9cf', trim: '#e0ac7d', head: ['..####..', '.######.', '#oo##oo#', '#oo##oo#', '.##oo##.', '..#++#..', '..####..'] },
  pirate: { name: 'Pirate', color: '#d99a7d', trim: '#ef727d', head: ['..oooo..', '.oo++oo.', 'oooooooo', '.######.', '##oo#o##', '.##oo##.', '..####..'] },
  astronaut: { name: 'Astronaut', color: '#d3ddfa', trim: '#70ceff', head: ['..####..', '.######.', '#++++++#', '#+o++++#', '#++++++#', '.######.', '##++++##'] },
  wizard: { name: 'Wizard', color: '#ab88e7', trim: '#ffe680', head: ['...#....', '..###...', '..#+#...', '.#####+.', '########', '..o##o..', '..++++..'] },
};

const KEY = 'last-letter-character';
export const validCharacter = (id) => typeof id === 'string' && Object.hasOwn(CHARACTERS, id);
export function getCharacter() {
  const id = readStored(KEY);
  return validCharacter(id) ? id : 'classic';
}
export function saveCharacter(id) {
  if (validCharacter(id)) writeStored(KEY, id);
}
export function characterOptions(selected = getCharacter()) {
  return Object.entries(CHARACTERS).map(([id, { name }]) =>
    `<option value="${id}" ${id === selected ? 'selected' : ''}>${name}</option>`).join('');
}
export function characterStage(lost, total) {
  return Math.max(0, Math.min(6, Math.ceil(lost * 6 / total)));
}
