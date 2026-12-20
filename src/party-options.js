export const OPTION_LIMITS = [0, 1, 2, 3];

export const POWER_UPS = {
  life: { name: 'Extra Life', description: 'Restore one lost life up to your starting allowance.' },
  time: { name: 'Time Boost', description: 'Add 15 seconds to your individual timed board.' },
  letter: { name: 'Free Letter', description: 'Reveal every occurrence of one randomly selected hidden letter.' },
  shield: { name: 'Shield', description: 'Prevent life loss from your next accepted incorrect guess this round.' },
};

export function powerRestriction(type, settings) {
  if (type !== 'time') return '';
  if (settings.mode === 'shared' || settings.mode === 'turn') return 'Unavailable in shared-board modes.';
  if (!settings.seconds) return 'Requires a timed round.';
  return '';
}

export function validOptions(values, allowed, maximum) {
  return Array.isArray(values) && values.length <= maximum && new Set(values).size === values.length &&
    values.every((value) => allowed.includes(value));
}
