import test from 'node:test';
import assert from 'node:assert/strict';
import {createOnlineLink} from '../../js/exploration/online-link.mjs';
import {createPeers} from '../../js/exploration/peers.mjs';

function fakeClient(results) {
  const sent = [];
  let refreshed = 0;
  const view = {busy: false, pending: false, connection: 'live', memberId: 'm2',
    snapshot: {assignments: {p0: 'm1', p1: 'm2'}}};
  return {
    sent, refreshed: () => refreshed, view: () => view, subscribe: () => () => {},
    refresh: async () => { refreshed++; },
    send: async (type, payload) => { sent.push({type, ...payload}); return results.shift(); }
  };
}

test('las órdenes salen en nombre del héroe propio y se repiten si otro se adelantó', async () => {
  const client = fakeClient([{accepted: false, error: 'STALE_SEQ'}, {accepted: true}, {accepted: true}]);
  const link = createOnlineLink(client);
  assert.equal(link.heroId(), 'p1');
  const [first, second] = await Promise.all([link.send({kind: 'endTurn'}), link.send({kind: 'choose', option: 0})]);
  assert.deepEqual([first.accepted, second.accepted, client.refreshed()], [true, true, 1]);
  assert.deepEqual(client.sent.map(item => [item.actorId, item.intent.kind]),
    [['p1', 'endTurn'], ['p1', 'endTurn'], ['p1', 'choose']]);
});

test('las figuras ajenas caminan hacia la última posición y se recolocan si están lejos', () => {
  const pose = {x: 0, z: 0};
  const party = {
    get: () => true, pose: () => ({...pose}), idle: () => {},
    place: (map, id, goal) => Object.assign(pose, {x: goal.x, z: goal.z}),
    walk: (walker, id, dx, dz) => { pose.x += dx; pose.z += dz; return Math.hypot(dx, dz); }
  };
  const peers = createPeers(party);
  peers.aim('p2', {x: 2, z: 0});
  peers.step(null, null, ['p2'], 0.1);
  assert.ok(pose.x > 0 && pose.x < 2);
  peers.aim('p2', {x: 20, z: 0});
  peers.step(null, null, ['p2'], 0.1);
  assert.equal(pose.x, 20);
});

test('con pocos fotogramas la figura ajena avanza lo mismo que el reloj, sin saltar el recorrido', () => {
  const pose = {x: 0, z: 0};
  const strides = [];
  const party = {
    get: () => true, pose: () => ({...pose}), idle: () => {},
    place: (map, id, goal) => Object.assign(pose, {x: goal.x, z: goal.z}),
    walk: (walker, id, dx, dz) => { strides.push(dx); pose.x += dx; pose.z += dz; return Math.hypot(dx, dz); }
  };
  const peers = createPeers(party);
  peers.aim('p2', {x: 3, z: 0});
  peers.step(null, null, ['p2'], 0.5);
  assert.ok(pose.x > 1.4 && pose.x < 1.8, `${pose.x}`);
  assert.ok(Math.max(...strides) <= 3.4 * 0.05 + 1e-9);
  peers.step(null, null, ['p2'], 30);
  assert.ok(pose.x < 3.01 && pose.x > 2.5, `${pose.x}`);
});
