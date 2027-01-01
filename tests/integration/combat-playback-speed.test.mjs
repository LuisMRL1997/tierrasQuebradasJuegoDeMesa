import assert from 'node:assert/strict';
import test from 'node:test';
import { blocksPlaybackInput, playbackBeats, readPlaybackSpeed, writePlaybackSpeed, PLAYBACK_SPEEDS } from '../../js/combat/playback-timing.mjs';
import { createPlaybackGuard } from '../../js/combat3d/tile-highlights.mjs';
import { playSteps } from '../../js/exploration/combat-replay.mjs';
import { createCombatSession } from '../helpers/combat-session.mjs';

const enemy = { sourceId: 'e1', targetId: 'p1', side: 'Enemigo', from: 10, to: 6 };
const familiar = { sourceId: 'f1', targetId: 'e2', side: 'Familiar', from: 10, to: 8 };

test('un golpe letal bloquea el clic de casilla aunque el combate continúe', () => {
  const events = [{ ...enemy, to: 0 }, familiar];
  const guard = createPlaybackGuard();
  const clicks = [];
  if (blocksPlaybackInput(events)) guard.hold(() => {
    clicks.push('omitir');
    guard.release();
  });
  guard.click({ select: () => clicks.push('mover') });
  assert.deepEqual(clicks, ['omitir']);
  guard.click({ select: () => clicks.push('mover') });
  assert.deepEqual(clicks, ['omitir', 'mover']);
  assert.equal(blocksPlaybackInput([enemy, familiar]), false);
  assert.equal(blocksPlaybackInput([]), false);
  assert.equal(blocksPlaybackInput([{ moved: true }]), true);
});

test('solo los golpes de participantes distintos pueden reproducirse al mismo tiempo', () => {
  const dependent = { ...enemy, from: 6, to: 1 };
  const movement = { ...familiar, moved: true };
  assert.deepEqual(playbackBeats([enemy, familiar, dependent, movement]),
    [[enemy, familiar], [dependent], [movement]]);
  assert.deepEqual(playbackBeats([enemy, dependent]), [[enemy], [dependent]]);
  assert.deepEqual(playbackBeats([]), []);
});

test('la preferencia local se recupera incluso si no existe o está dañada', () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  assert.equal(readPlaybackSpeed(storage), 1);
  for (const speed of PLAYBACK_SPEEDS) {
    writePlaybackSpeed(storage, speed);
    assert.equal(readPlaybackSpeed(storage), speed);
  }
  writePlaybackSpeed(storage, 'inválida');
  assert.equal(readPlaybackSpeed(storage), 1);
  assert.equal(readPlaybackSpeed({ getItem() { throw new Error('bloqueado'); } }), 1);
});

test('los impactos automáticos esperan 500 ms o menos; acelerar solo modifica la reproducción', () => {
  const originalRandom = Math.random;
  try {
    const results = PLAYBACK_SPEEDS.map(speed => {
      let rolls = 0;
      Math.random = () => { rolls++; return 0.2; };
      const session = createCombatSession();
      session.draft = [{ name: 'Ada', cls: 'barbaro', attrs: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        level: 1, portrait: 1, weapon: 0, gear: { armor: 1 }, offhand: 'none', learned: { charge: 1 }, talents: ['baIra'] }];
      session.start();
      session.newEncounter();
      session.endTurn();
      assert.ok(rolls > 0);
      const resolved = structuredClone(session.state);
      const before = rolls;
      const events = Object.freeze([Object.freeze(enemy), Object.freeze(familiar)]);
      const waits = [];
      const queue = [];
      const played = [];
      const timers = { setTimeout: (callback, ms) => { waits.push(ms); queue.push(callback); } };
      const scene = { speed, play: (event, options) => played.push([event, options.parallel]) };
      let finished = false;
      playSteps({ events }, { scene, still: false, timers }, () => { finished = true; });
      assert.deepEqual(played, [[enemy, false], [familiar, true]]);
      assert.deepEqual(waits, [500 / speed]);
      queue.shift()();
      assert.equal(finished, true);
      assert.equal(rolls, before);
      assert.deepEqual(session.state, resolved);
      return { rolls, resolved };
    });
    for (const result of results.slice(1)) assert.deepEqual(result, results[0]);
  } finally {
    Math.random = originalRandom;
  }
});
