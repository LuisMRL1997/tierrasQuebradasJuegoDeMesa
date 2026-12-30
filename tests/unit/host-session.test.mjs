import test from 'node:test';
import assert from 'node:assert/strict';
import {forgetHost, hostSession, keepHost} from '../../js/multiplayer/host-session.mjs';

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
