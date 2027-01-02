import assert from 'node:assert/strict';
import test from 'node:test';
import { createPresenceGate } from '../../js/scenarios3d/presence-gate.mjs';

test('la presencia en movimiento conserva cambios, latidos y poses tras reconexión', () => {
  const gate = createPresenceGate();
  const pose = { x: 2, z: 4, rotation: 90 };
  assert.equal(gate.changed(pose, 'calle', 0), true);
  assert.equal(gate.changed({ ...pose }, 'calle', 999), false);
  assert.equal(gate.changed(pose, 'calle', 1000), true);
  assert.equal(gate.changed({ ...pose, x: 2.01 }, 'calle', 1160), true);
  assert.equal(gate.changed({ ...pose, x: 2.01, rotation: 180 }, 'calle', 1320), true);
  assert.equal(gate.changed(pose, 'cueva', 1480), true);
  gate.reset();
  assert.equal(gate.changed(pose, 'cueva', 1481), true);
});
