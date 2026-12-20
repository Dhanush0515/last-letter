export const REACTIONS = {
  laugh: ['😂', 'Laugh'],
  cry: ['😢', 'Cry'],
  skull: ['💀', 'Skull'],
  fire: ['🔥', 'Fire'],
  clown: ['🤡', 'Clown'],
  applause: ['👏', 'Applause'],
  spark: ['✨', 'Spark'],
};

export const QUICK_MESSAGES = {
  nice: 'Nice guess!',
  how: 'How did you get that?',
  cooked: "I'm cooked.",
  gg: 'GG!',
  easy: 'Too easy.',
  what: 'Bro, what?',
  again: 'One more round!',
};

export function signalLabel(kind, value) {
  if (kind === 'reaction' && Object.hasOwn(REACTIONS, value)) return REACTIONS[value][0];
  if (kind === 'quick' && Object.hasOwn(QUICK_MESSAGES, value)) return QUICK_MESSAGES[value];
  return null;
}
