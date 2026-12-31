import test from 'node:test';
import assert from 'node:assert/strict';
import { fightInOverlay } from '../../js/exploration/combat-overlay.mjs';

test('si la pantalla de combate se recarga, se reanuda el mismo combate', async () => {
  const started = [];
  let finish;
  let loaded;
  const load = () => {
    frame.contentDocument = {};
    frame.contentWindow = { tqExploreCombat: { start: request => {
      started.push(request);
      return new Promise(resolve => { finish = resolve; });
    } } };
  };
  const frame = { classList: { add() {} }, focus() {}, remove() { this.removed = true; },
    addEventListener: (name, listener) => { loaded = listener; } };
  load();
  const host = { ownerDocument: { createElement: () => frame }, append() {} };
  const fight = fightInOverlay(host, { slot: 'a', map: { name: 'Patio' } });
  await new Promise(setImmediate);
  loaded();
  assert.equal(started.length, 1, 'la primera carga no arranca dos veces');
  load();
  loaded();
  await new Promise(setImmediate);
  assert.equal(started.length, 2);
  assert.equal(started[1].resume, true);
  assert.equal(started[1].slot, 'a');
  assert.equal(frame.removed, undefined);
  finish('fin');
  assert.equal(await fight, 'fin');
  assert.equal(frame.removed, true);
});
