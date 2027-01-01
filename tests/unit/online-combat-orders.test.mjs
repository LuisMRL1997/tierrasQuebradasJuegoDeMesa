import assert from 'node:assert/strict';
import test from 'node:test';
import { createCombatReplay } from '../../js/exploration/combat-replay.mjs';
import { createOnlineCombatOrders } from '../../js/exploration/online-combat-orders.mjs';

test('el acuse de un golpe ya visible permite enviar otra orden durante la reproducción', async () => {
  let snapshot = { seq: 1, gameRevision: 1 };
  let shown;
  let interactive = false;
  const sent = [];
  const replay = createCombatReplay({
    show(view) { shown = view.seq; interactive = false; },
    present(steps, _finished, view) {
      shown = view.seq;
      interactive = true;
    }
  });
  replay.accept(snapshot);
  const api = {
    view: () => ({ snapshot }),
    async send(intent) {
      sent.push(intent);
      if (sent.length === 1) {
        snapshot = {
          seq: 2, gameRevision: 2,
          presentation: { revision: 2, events: [{ from: 10, to: 8 }] }
        };
        replay.accept(snapshot);
      }
      return { accepted: true };
    }
  };
  const { order } = createOnlineCombatOrders({
    api, replay, mine: () => true, displayedSeq: () => shown, interactive: () => interactive,
    refresh(view, force) {
      if (force) shown = -1;
      replay.accept(view.snapshot);
    },
    reject: () => assert.fail('orden rechazada')
  });
  const hit = { kind: 'act', action: 'hit', target: { x: 1, y: 0 } };
  const move = { kind: 'act', action: 'move', target: { x: 0, y: 1 } };
  await order(hit);
  assert.equal(replay.playing, true);
  await order(move);
  assert.deepEqual(sent, [hit, move]);
  assert.equal(replay.playing, false);
});

test('al rechazar una orden solo se fuerza el repintado si la cola no está reproduciendo', async () => {
  const refreshes = [];
  const rejected = [];
  const view = { snapshot: { seq: 1 } };
  const replay = { playing: false };
  const { send } = createOnlineCombatOrders({
    api: { view: () => view, send: async () => ({ accepted: false, error: 'ILLEGAL_ACTION' }) },
    replay,
    refresh: (...args) => refreshes.push(args),
    reject: error => rejected.push(error)
  });
  await send({ kind: 'act' });
  replay.playing = true;
  await send({ kind: 'act' });
  assert.deepEqual(rejected, ['ILLEGAL_ACTION', 'ILLEGAL_ACTION']);
  assert.deepEqual(refreshes, [[view, true], [view, false]]);
});
