import test from 'node:test';
import assert from 'node:assert/strict';
import { createGameEffects } from '../../js/vfx3d/catalog.mjs';
import { fallbackFor, planEvent } from '../../js/vfx3d/event-plan.mjs';
import { previewRifts, riftRoute } from '../../js/vfx3d/displacement.mjs';
import { boardFields, shapeTiles } from '../../js/vfx3d/fields.mjs';
import { unitStates } from '../../js/vfx3d/states.mjs';

test('la vista previa intercambia las casillas de ambas figuras solo para los intercambios', () => {
  const caster = { id: 'caster', x: -2, y: 0 };
  const target = { id: 'target', x: 2, y: 1 };
  for (const skillId of ['acSwap', 'acUbiSwap']) {
    const events = previewRifts(skillId, caster, target);
    assert.deepEqual(events.map(event => event.targetId), ['caster', 'target']);
    assert.deepEqual(events.map(riftRoute), [
      { from: [-2, 0], to: [2, 1] },
      { from: [2, 1], to: [-2, 0] }
    ]);
  }
  assert.deepEqual(previewRifts('fireball', caster, target), []);
  assert.deepEqual(previewRifts('acTeleport', caster, caster).map(riftRoute), [{ from: [-2, 0], to: [0, 0] }]);
});
const registry = createGameEffects();
const units = new Map([
  ['a', { kind: 'hero', grip: 'bow', ranged: true }],
  ['b', { kind: 'monster', anatomy: 'humanoid', grip: null, ranged: false }]
]);
const event = overrides => ({ sourceId: 'a', targetId: 'b', from: 10, to: 6, x: 1, y: 1, fromX: 1, fromY: 1,
  moved: false, ...overrides });

test('el daño usa la habilidad confirmada o el respaldo del arma', () => {
  assert.equal(planEvent(event({ skillId: 'fireball' }), units, registry).effect.id, 'fireball');
  assert.equal(planEvent(event({}), units, registry).effect.id, 'weapon:bow');
  assert.equal(planEvent(event({ skillId: 'hit' }), units, registry).effect.id, 'weapon:bow');
  assert.equal(fallbackFor({ kind: 'creature', anatomy: 'quadruped' }), 'creature:claw');
});

test('el ataque básico distingue el filo, peso, estocada, golpe y magia de las armas nuevas', () => {
  const attacks = {
    blade: ['hacha_mano', 'hoz', 'cuchillo_carnicero', 'katana'],
    'heavy-blade': ['espadon', 'hacha_guerra', 'guadana', 'cuchilla_verdugo', 'cuchilla_demolicion'],
    spear: ['daga', 'lanza', 'daga_serpiente'],
    blunt: ['martillo_mano', 'martillo_guerra'],
    magic: ['varita_magica'],
  };
  for (const [category, models] of Object.entries(attacks)) {
    for (const weapon of models) {
      const actors = new Map(units);
      const grip = weapon === 'varita_magica' ? 'focus' : 'one_hand';
      actors.set('a', { kind: 'hero', grip, config: { weapon } });
      const { effect } = planEvent(event({ skillId: 'hit' }), actors, registry);
      assert.equal(effect.id, `weapon:${category}`, weapon);
      assert.ok(effect.travel?.length || effect.impact?.length, weapon);
    }
  }
  assert.equal(registry.get('weapon:heavy-blade').impact[0].component, 'corte_pesado');
});

test('bloqueo, curación, movimiento y muerte salen del acontecimiento', () => {
  assert.equal(planEvent(event({ to: 10 }), units, registry).effect.id, 'generic:block');
  assert.equal(planEvent(event({ sourceId: 'b', to: 12 }), units, registry).effect.id, 'generic:heal');
  const walk = event({ sourceId: 'a', targetId: 'a', to: 10, moved: true, x: 3 });
  assert.equal(planEvent(walk, units, registry).effect.id, 'move');
  assert.equal(planEvent({ ...walk, x: 9 }, units, registry).effect.id, 'generic:teleport');
  assert.equal(planEvent(event({ to: 0 }), units, registry).death.id, 'generic:death');
  assert.equal(planEvent(event({ sourceId: 'b', targetId: 'b', to: 10 }), units, registry), null);
});

test('una técnica de área prepara una vez e impacta a cada objetivo confirmado', () => {
  const seen = new Set();
  const first = planEvent(event({ skillId: 'fireball' }), units, registry, seen);
  const second = planEvent(event({ skillId: 'fireball' }), units, registry, seen);
  assert.ok(first.effect.cast.length > 0);
  assert.equal(second.effect.cast.length, 0);
  assert.equal(second.effect.impact.length, first.effect.impact.length);
  assert.ok(registry.get('fireball').cast.length > 0);
});

test('los estados reflejan al personaje real y desaparecen con él', () => {
  const unit = { hp: 10, stun: 1, shield: 4, baIraPoints: 3, evRes: { a: 2 } };
  assert.deepEqual(unitStates(unit).map(state => state.id), ['stun', 'shield', 'resonance', 'ira']);
  assert.equal(unitStates(unit).find(state => state.id === 'ira').level, 3);
  assert.deepEqual(unitStates({ ...unit, hp: 0 }), []);
  assert.deepEqual(unitStates({ hp: 10, stun: 0, shield: 0, bindingVines: {}, evPrison: {} }), []);
});

test('las zonas salen del estado y respetan su caducidad', () => {
  const state = {
    round: 3,
    enemies: [{ id: 'e', hp: 5, x: 4, y: 4 }],
    party: [{ id: 'a', hp: 9, x: 0, y: 0, radGrass: { x: 2, y: 2, radius: 1, expiresRound: 5 } }],
    mines32: [{ x: 1, y: 1, radius: 0 }],
    grenades34: [{ x: 0, y: 0, target: 'e', radius: 1 }]
  };
  const fields = boardFields(state);
  assert.deepEqual(fields.map(field => field.kind), ['grass', 'mine', 'grenade']);
  assert.equal(fields[0].tiles.length, 9);
  assert.deepEqual(fields[2].center, [4, 4]);
  assert.equal(boardFields({ ...state, round: 5 })[0].kind, 'mine');
});

test('las formas de vista previa cubren cuadrado, círculo, línea y cono', () => {
  const origin = { x: 0, y: 0 };
  assert.equal(shapeTiles('square', origin, 2).length, 25);
  assert.equal(shapeTiles('circle', origin, 2).length, 21);
  assert.deepEqual(shapeTiles('line', origin, 3), [[1, 0], [2, 0], [3, 0]]);
  assert.equal(shapeTiles('cone', origin, 3).length, 9);
  assert.throws(() => shapeTiles('estrella', origin), /desconocida/);
});

test('observar acontecimientos y estados no modifica la partida ni consume azar', () => {
  const original = Math.random;
  Math.random = () => assert.fail('Los efectos no deben usar Math.random.');
  try {
    const state = { round: 1, enemies: [], party: [{ id: 'a', hp: 5, stun: 2, x: 0, y: 0 }] };
    const copy = structuredClone(state);
    const sample = event({ skillId: 'fireball' });
    planEvent(Object.freeze(sample), units, registry);
    unitStates(state.party[0]);
    boardFields(state);
    assert.deepEqual(state, copy);
  } finally {
    Math.random = original;
  }
});

test('las armas cuerpo a cuerpo del catálogo y los estados del motor tienen representación', () => {
  const hero = weapon => ({ kind: 'hero', grip: 'one_hand', ranged: false, config: { weapon } });
  assert.equal(fallbackFor(hero('machete_industrial')), 'weapon:blade');
  assert.equal(fallbackFor(hero('porra_acero')), 'weapon:blunt');
  assert.equal(fallbackFor(hero('pica_industrial')), 'weapon:spear');
  const ids = unit => unitStates({ hp: 5, ...unit }).map(state => state.id);
  assert.deepEqual(ids({ sleep31: true }), ['stun']);
  assert.deepEqual(ids({ acSheep: 2 }), ['transform']);
  assert.deepEqual(ids({ wildPoison: { p0: 2 } }), ['poison']);
});

test('las zonas enemigas sin radio propio marcan las casillas vecinas', () => {
  const enemy = { id: 'e', hp: 5, ai62: { zone: { x: 4, y: 4 }, spring: { x: 7, y: 7 },
    mine: { x: 1, y: 1, radius: 0 } } };
  const sizes = Object.fromEntries(boardFields({ enemies: [enemy] }).map(field => [field.key, field.tiles.length]));
  assert.deepEqual(sizes, { 'hazard:e:mine': 1, 'hazard:e:zone': 9, 'hazard:e:spring': 9 });
});

test('las zonas junto al borde no salen del tablero', () => {
  const grass = { x: 0, y: 9, radius: 1, expiresRound: 5 };
  const [field] = boardFields({ round: 1, party: [{ id: 'a', hp: 9, radGrass: grass }] });
  assert.deepEqual(field.tiles, [[0, 8], [1, 8], [0, 9], [1, 9]]);
});
