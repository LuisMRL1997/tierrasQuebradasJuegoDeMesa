import assert from 'node:assert/strict';
import test from 'node:test';
import { createResolutionGovernor } from '../../js/scenarios3d/resolution.mjs';

const run = (governor, start, gap, frames) => {
  let changes = 0;
  for (let index = 0; index < frames; index++) changes += governor.sample(start + index * gap) ? 1 : 0;
  return changes;
};

test('la resolución solo baja con fotogramas lentos seguidos y no pasa del mínimo', () => {
  const governor = createResolutionGovernor(1.75);
  assert.equal(run(governor, 0, 16, 100), 0);
  // Una parada suelta, como la de un panel abierto, no cuenta.
  assert.equal(governor.sample(10000), false);
  assert.equal(governor.sample(10016), false);
  assert.equal(governor.ratio, 1.75);
  assert.ok(run(governor, 20000, 400, 60) > 1);
  assert.equal(governor.ratio, 0.5);
  run(governor, 60000, 16, 100);
  assert.equal(governor.ratio, 0.5);
});

test('un equipo ya por debajo del mínimo conserva su resolución', () => {
  const governor = createResolutionGovernor(0.4);
  assert.equal(run(governor, 0, 400, 20), 0);
  assert.equal(governor.ratio, 0.4);
});
