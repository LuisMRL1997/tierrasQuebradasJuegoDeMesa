import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoomClient} from '../../js/multiplayer/room-client.mjs';
import {REMEMBERED_KEY, SESSION_KEY} from '../../js/multiplayer/room-session.mjs';
import {forgetHost, forgetSession, hostSession, keepHost, leaveClosedRoom, leaveFinishedRoom, settleHost} from '../../js/multiplayer/host-session.mjs';

test('la identidad del anfitrión se reutiliza solo en su servidor y mientras no caduque', () => {
  const data = new Map();
  const storage = {getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key)};
  keepHost(storage, {baseUrl: 'http://a', token: 't', expiresAt: 100, roomId: 'sala', inviteCode: 'X'});
  assert.ok(![...data.values()].join('').includes('sala'));
  assert.equal(hostSession(storage, 'http://a', 50).token, 't');
  assert.equal(hostSession(storage, 'http://a', 50).roomId, null);
  assert.equal(hostSession(storage, 'http://b', 50), null);
  assert.equal(hostSession(storage, 'http://a', 100), null);
  forgetHost(storage);
  assert.equal(hostSession(storage, 'http://a', 50), null);
});

const memory = () => {
  const data = new Map();
  return {data, getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key)};
};

test('una credencial de anfitrión rechazada tras reiniciar el servidor se descarta', async () => {
  const storage = memory();
  const base = 'http://127.0.0.1:8080';
  keepHost(storage, {baseUrl: base, token: 'a'.repeat(43), expiresAt: Date.now() + 60000});
  const client = createRoomClient({baseUrl: base,
    fetch: async () => Response.json({error: 'UNAUTHORIZED'}, {status: 401})});
  await client.resume(hostSession(storage, base));
  await assert.rejects(client.send('room.createCampaign', {name: 'Ana'}));
  settleHost(storage, client.view(), null);
  assert.equal(hostSession(storage, base), null);
  client.dispose();
});

test('olvidar la sesión borra también la identidad de anfitrión', () => {
  const tab = memory(), device = memory();
  keepHost(tab, {baseUrl: 'http://a', token: 't', expiresAt: 100});
  tab.setItem(SESSION_KEY, 'x');
  device.setItem(REMEMBERED_KEY, 'x');
  forgetSession(tab, device, {remembered: false});
  assert.equal(tab.data.size, 0);
  assert.equal(device.data.size, 1);
  forgetSession(tab, device, {remembered: true});
  assert.equal(device.data.size, 0);
});

test('empezar otra sala conserva la credencial del anfitrión, no la de un invitado', () => {
  const record = {baseUrl: 'http://a', token: 't', expiresAt: 100, roomId: 'sala'};
  const tab = memory(), device = memory();
  tab.setItem(SESSION_KEY, 'x');
  device.setItem(REMEMBERED_KEY, 'x');
  leaveClosedRoom(tab, device, {remembered: true, owner: true, record});
  assert.equal(tab.getItem(SESSION_KEY), null);
  assert.equal(device.data.size, 0);
  assert.equal(hostSession(tab, 'http://a', 50).token, 't');
  assert.equal(hostSession(tab, 'http://a', 50).roomId, null);

  const guest = memory();
  guest.setItem(SESSION_KEY, 'x');
  leaveClosedRoom(guest, device, {remembered: false, owner: false, record});
  assert.equal(guest.data.size, 0);
});

test('«Nueva campaña» en una pestaña antigua no borra el asiento de una sala más reciente', () => {
  const expiresAt = Date.now() + 60000;
  const seat = roomId => JSON.stringify({version: 1, baseUrl: 'http://127.0.0.1:8080', token: 'a'.repeat(43),
    expiresAt, roomId, memberId: 'm1', inviteCode: null, pending: null});
  const leave = (tab, device) => leaveFinishedRoom(tab, device, {roomId: 'terminada', owner: true, protocol: 'http:'});

  const tab = memory(), device = memory();
  tab.setItem(SESSION_KEY, seat('terminada'));
  device.setItem(REMEMBERED_KEY, seat('nueva'));
  leave(tab, device);
  assert.equal(tab.getItem(SESSION_KEY), null);
  assert.equal(device.getItem(REMEMBERED_KEY), seat('nueva'));

  tab.setItem(SESSION_KEY, seat('nueva'));
  leave(tab, device);
  assert.equal(tab.getItem(SESSION_KEY), seat('nueva'));
  assert.equal(device.getItem(REMEMBERED_KEY), seat('nueva'));

  tab.setItem(SESSION_KEY, seat('terminada'));
  device.setItem(REMEMBERED_KEY, seat('terminada'));
  leave(tab, device);
  assert.equal(device.getItem(REMEMBERED_KEY), null);
});
