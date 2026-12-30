import test from 'node:test';
import assert from 'node:assert/strict';
import { CombatPlayback } from '../../js/combat/playback.mjs';
import { idleClip, playbackCues } from '../../js/combat3d/animation-bridge.mjs';

const hero = Object.freeze({ id: 'p0', anatomy: 'humanoid', grip: 'one_hand', ranged: false });
const enemy = Object.freeze({ id: 'e0', anatomy: 'dragon' });
const units = new Map([[hero.id, hero], [enemy.id, enemy]]);
const attack = { sourceId: hero.id, targetId: enemy.id, action: 'Ataque básico', skillId: 'hit',
  from: 7, to: 5, x: 4, y: 3 };

test('elige reposo, ataques, desplazamientos y reacciones por anatomía', () => {
  assert.equal(idleClip(hero), 'idle');
  assert.equal(idleClip(enemy), 'dragon_idle');
  assert.deepEqual(playbackCues(attack, units).map(cue => cue.clip), ['melee_1h_slash_h', 'dragon_hit']);
  const shooter = { ...hero, grip: 'pistol', ranged: true };
  assert.equal(playbackCues(attack, new Map([[hero.id, shooter], [enemy.id, enemy]]))[0].clip,
    'ranged_pistol_shoot');
  assert.equal(playbackCues({ ...attack, action: 'Hechizo', skillId: 'spell' }, units)[0].clip, 'cast_one_hand');
  assert.equal(playbackCues({ ...attack, to: 0 }, units)[1].clip, 'dragon_death');
  assert.equal(playbackCues({ ...attack, sourceId: 'e0', targetId: 'p0', side: 'Familiar' }, units)[0].clip,
    'dragon_attack_bite');
  const move = { ...attack, moved: true, targetId: 'p0', fromX: 3, fromY: 3, to: attack.from };
  assert.deepEqual(playbackCues(move, units), [{ id: 'p0', intent: 'move', clip: 'walk', from: [3, 3], to: [4, 3] }]);
  assert.deepEqual(playbackCues({ ...move, fromX: undefined }, units), []);
  assert.deepEqual(playbackCues({ action: 'Inicio de turno' }, new Map()), []);
});

test('la reproducción usa los identificadores grabados, incluso con nombres duplicados', () => {
  const actor = { id: 'p0', name: 'Igual', hp: 9, x: 1, y: 1 };
  const target = { id: 'e0', name: 'Igual', hp: 7, x: 2, y: 1 };
  const state = { party: [actor], enemies: [target], fam: [], round: 1 };
  const playback = new CombatPlayback();
  playback.begin(state, actor, 'Ataque básico', 'hit');
  target.hp = 4;
  playback.impact(state, target, 7, actor);
  const [event] = playback.finish(state);
  const before = structuredClone(state);
  Object.freeze(event);
  assert.equal(playbackCues(event, units)[1].id, 'e0');
  assert.equal(event.skillId, 'hit');
  assert.deepEqual(state, before);
});
