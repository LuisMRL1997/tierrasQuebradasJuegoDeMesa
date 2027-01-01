import test from 'node:test';
import assert from 'node:assert/strict';
import { CombatPlayback } from '../../js/combat/playback.mjs';
import { finishCue, idleClip, playbackCues, startCue, updateCue } from '../../js/combat3d/animation-bridge.mjs';
import { createGameEffects } from '../../js/vfx3d/catalog.mjs';
import { planEvent } from '../../js/vfx3d/event-plan.mjs';
import { IMPACT_AT, planEffect } from '../../js/vfx3d/timeline.mjs';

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
  assert.equal(playbackCues({ ...attack, skillId: 'acVoid' }, units, 'attack_melee')[0].clip, 'melee_1h_slash_h');
  assert.equal(playbackCues({ ...attack, to: 0 }, units)[1].clip, 'dragon_death');
  assert.equal(playbackCues({ ...attack, sourceId: 'e0', targetId: 'p0', side: 'Familiar' }, units)[0].clip,
    'dragon_attack_bite');
  const move = { ...attack, moved: true, targetId: 'p0', fromX: 3, fromY: 3, to: attack.from };
  assert.deepEqual(playbackCues(move, units), [{ id: 'p0', intent: 'move', clip: 'walk', from: [3, 3], to: [4, 3] }]);
  assert.deepEqual(playbackCues({ ...move, fromX: undefined }, units), []);
  assert.equal(playbackCues({ ...move, skillId: 'jet' }, units)[0].intent, 'jet');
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

test('el teletransporte de un aliado no interpola ni camina y abre la grieta en las dos casillas', () => {
  const event = { ...attack, from: 7, to: 7, skillId: 'acTeleport', moved: true, fromX: 1, fromY: 2 };
  const [cue] = playbackCues(event, units);
  assert.equal(cue.intent, 'teleport');
  assert.equal(cue.clip, undefined);
  const registry = createGameEffects();
  const { effect, rift } = planEvent(event, units, registry);
  const instances = planEffect(effect, { rift });
  assert.ok(instances.some(instance => instance.primitive === 'portal' && instance.start === 0
    && instance.to.point.join() === '1,0.55,2'));
  assert.ok(instances.some(instance => instance.primitive === 'portal' && instance.start === IMPACT_AT
    && instance.to.point.join() === '4,0.55,3'));
  let position;
  const played = [];
  const unit = { data: enemy, label: {}, model: { rotation: {} },
    root: { rotation: {}, position: { set: (...value) => { position = value; } } },
    controller: { play: clip => played.push(clip), update() {} } };
  startCue(unit, cue);
  updateCue(unit, IMPACT_AT - 0.01);
  assert.deepEqual(position, [1, 0, 2]);
  assert.equal(unit.root.visible, false);
  updateCue(unit, 0.02);
  assert.deepEqual(position, [4, 0, 3]);
  finishCue(unit);
  assert.equal(unit.root.visible, true);
  assert.deepEqual(played, ['dragon_idle', 'dragon_idle']);
  assert.equal(playbackCues({ ...event, fromX: undefined }, units).length, 0);
});

test('Retroceso temporal anima al ejecutor cuando restaura los PS y la posición de un aliado', () => {
  const ally = { ...hero, id: 'p1' };
  const allies = new Map([...units, [ally.id, ally]]);
  const event = { ...attack, skillId: 'acTimeRewind', targetId: ally.id, from: 5, to: 7,
    x: 4, y: 3, fromX: 1, fromY: 2, moved: true };
  assert.deepEqual(playbackCues(event, allies), [
    { id: ally.id, intent: 'move', clip: 'walk', from: [1, 2], to: [4, 3], hp: 7 },
    { id: hero.id, intent: 'cast', clip: 'cast_one_hand', face: [4, 3] }
  ]);

  const [self] = playbackCues({ ...event, targetId: hero.id }, allies);
  assert.equal(self.clip, 'cast_one_hand');
  assert.deepEqual(self.to, [4, 3]);
  assert.equal(self.hp, 7);

  const teleport = playbackCues({ ...event, skillId: 'teleport', targetId: hero.id }, allies);
  assert.deepEqual(teleport.map(cue => cue.intent), ['teleport']);
});
