import assert from 'node:assert/strict';
import test from 'node:test';
import { createPointerInput } from '../../js/exploration/pointer.mjs';

function setup() {
  const handlers = {};
  const canvas = {
    addEventListener: (type, handler) => { handlers[type] = handler; },
    removeEventListener: type => { delete handlers[type]; }
  };
  const taps = [];
  const zooms = [];
  const release = createPointerInput(canvas, { tap: (x, y) => taps.push([x, y]), zoom: factor => zooms.push(factor) });
  const send = (type, pointerId, clientX, clientY = 0) =>
    handlers[type]({ type, pointerId, clientX, clientY, button: 0 });
  return { handlers, taps, zooms, release, send };
}

test('a short touch walks, a drag does not', () => {
  const { send, taps } = setup();
  send('pointerdown', 1, 10, 10);
  send('pointerup', 1, 12, 11);
  send('pointerdown', 1, 10, 10);
  send('pointerup', 1, 80, 10);
  assert.deepEqual(taps, [[12, 11]]);
});

test('two fingers zoom without walking', () => {
  const { send, taps, zooms, release, handlers } = setup();
  send('pointerdown', 1, 0);
  send('pointerdown', 2, 100);
  send('pointermove', 2, 200);
  send('pointerup', 2, 200);
  send('pointerup', 1, 0);
  assert.deepEqual(zooms, [0.5]);
  assert.deepEqual(taps, []);
  release();
  assert.deepEqual(handlers, {});
});
