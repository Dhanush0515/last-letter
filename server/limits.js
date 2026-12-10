import { isIP } from 'node:net';

export function windowBudget(max, duration) {
  let resetsAt = 0;
  let used = 0;
  return {
    take(time) {
      if (time >= resetsAt) {
        resetsAt = time + duration;
        used = 0;
      }
      if (used >= max) return false;
      used++;
      return true;
    },
    blocked: (time) => time < resetsAt && used >= max,
  };
}

export function clientAddress(request, trustedHops) {
  const source = request.socket.remoteAddress ?? 'unknown';
  if (!trustedHops || typeof request.headers['x-forwarded-for'] !== 'string') return source;
  const path = request.headers['x-forwarded-for'].split(',');
  const candidate = path.at(-trustedHops)?.trim();
  return candidate && isIP(candidate) ? candidate : source;
}

export function addressBudgets(maxAddresses = 4096) {
  const entries = new Map();
  function prune(time) {
    for (const [address, entry] of entries) {
      if (time >= entry.expiresAt) entries.delete(address);
    }
  }
  function take(address, action, time) {
    let entry = entries.get(address);
    if (!entry || time >= entry.expiresAt) {
      if (entries.size >= maxAddresses) prune(time);
      if (entries.size >= maxAddresses) return false;
      entry = {
        create: windowBudget(12, 60_000),
        lookup: windowBudget(48, 60_000),
        expiresAt: time + 60_000,
      };
      entries.set(address, entry);
    }
    return entry[action === 'create' ? 'create' : 'lookup'].take(time);
  }
  return { take, prune, clear: () => entries.clear() };
}
