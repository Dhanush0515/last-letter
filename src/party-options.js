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

export const CHAOS_MODIFIERS = {
  'extra-life': { name: 'Extra Life', description: 'Everyone starts this round with one additional life.' },
  double: { name: 'Double Trouble', description: 'Base round points are doubled. Streak bonuses are added once.' },
  rush: { name: 'Time Rush', description: 'The round timer is 25% shorter, to a minimum of 30 seconds.' },
  lucky: { name: 'Lucky Round', description: 'Everyone receives the same temporary effect from the approved power-up types.' },
  'head-start': { name: 'Head Start', description: 'One letter is revealed on each board before play.' },
  'safety-net': { name: 'Safety Net', description: 'The first accepted wrong guess costs no life. This protection is used before Shield.' },
};

export function luckyEffects(settings) {
  if (!settings.powerLimit) return [];
  return settings.powerTypes.filter((type) => !powerRestriction(type, settings) && (type !== 'life' || settings.lives < 10));
}

export function chaosRestriction(type, settings) {
  if (type === 'extra-life' && settings.lives >= 10) return 'Unavailable at the ten-life cap.';
  if (type === 'rush' && settings.seconds <= 30) return 'Requires a timer longer than 30 seconds.';
  if (type === 'lucky' && !luckyEffects(settings).length) return 'Requires an enabled, compatible power-up type.';
  return '';
}

export const PARTY_PRESETS = {
  casual: {
    name: 'Casual', lives: 8, seconds: 120, difficulties: ['Easy', 'Medium'], clueMode: 'both',
    guessRule: 'precision', powerLimit: 3, secondChance: true, streaks: true,
  },
  competitive: {
    name: 'Competitive', lives: 6, seconds: 90, difficulties: ['Medium', 'Hard'], clueMode: 'both',
    guessRule: 'classic', powerLimit: 0, secondChance: false, streaks: true,
  },
  hardcore: {
    name: 'Hardcore', lives: 4, seconds: 60, difficulties: ['Hard', 'Nightmare'], clueMode: 'riddle',
    guessRule: 'classic', powerLimit: 0, secondChance: false, streaks: true,
  },
};
