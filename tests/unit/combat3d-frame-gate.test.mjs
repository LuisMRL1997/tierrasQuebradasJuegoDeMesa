import assert from 'node:assert/strict';
import test from 'node:test';
import { createFrameGate } from '../../js/combat3d/frame-gate.mjs';

test('un tablero quieto se dibuja una vez y no vuelve a dibujarse sin cambios', () => {
  const gate = createFrameGate();
  assert.equal(gate.due(false), true);
  assert.equal(gate.due(false), false);
  gate.invalidate();
  assert.equal(gate.due(false), true);
  assert.equal(gate.due(false), false);
});

test('mientras hay animación se dibuja cada fotograma', () => {
  const gate = createFrameGate();
  assert.deepEqual([gate.due(true), gate.due(true), gate.due(false)], [true, true, false]);
});
