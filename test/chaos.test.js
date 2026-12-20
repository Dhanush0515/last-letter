import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scheduleChaos } from '../server/chaos.js';
import { chaosRestriction } from '../src/party-options.js';

test('Chaos assigns selected effects to distinct rounds using the supplied randomness', () => {
  const settings = { rounds: 10, chaosTypes: ['double', 'rush', 'head-start'] };
  const earliest = scheduleChaos(settings, () => 0);
  const latest = scheduleChaos(settings, () => 0.99999);
  assert.deepEqual([...earliest.keys()], [1, 2, 3]);
  assert.deepEqual([...latest.keys()], [10, 9, 8]);
  assert.deepEqual([...earliest.values()].map(({ type }) => type), settings.chaosTypes);
  assert.deepEqual([...scheduleChaos({ ...settings, chaosTypes: [] }, () => 0)], []);
  assert.match(chaosRestriction('rush', { seconds: 30 }), /longer/);
  assert.match(chaosRestriction('lucky', { powerLimit: 0 }), /compatible/);
});
