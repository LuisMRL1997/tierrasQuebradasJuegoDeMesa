import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombatPreview } from '../../js/systems/combat-preview.mjs';
import { createBoardQueries, findAttachedRoutes, findReachable } from '../../js/systems/combat-geometry.mjs';
import { validateBase } from '../../js/systems/combat-targeting.mjs';
import { createEnchanterDevices } from '../../js/systems/enchanter-devices.mjs';
import { createEnchanterGear } from '../../js/systems/enchanter-gear.mjs';
import { combatResources } from '../../js/ui/battle-resources.mjs';

test('consulta alcance, costes y destinos sin resolver acciones', () => {
  const hero = { id: 'p0', cls: 'arcanista', x: 0, y: 0, actions: 1 };
  const enemy = { id: 'e0', x: 2, y: 0, hp: 3 };
  const state = { enemies: [enemy], party: [hero] };
  const definitions = { move: ['Mover', 'empty', 2, 0], hit: ['Golpe', 'enemy', 1, 0],
    acStar: ['Estrella', 'enemy', 2, 1], heal: ['Curar', 'ally', 2, 1] };
  const queries = {
    alive: unit => unit.hp > 0, distance: (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)),
    usesAura: () => false, quickFree: () => false, free: (x, y) => x >= 0 && y >= 0 && !(x === 1 && y === 0),
    rank: () => 1, hasTalent: () => false, skill58: () => 0, normMax: () => 0,
    reachable: (unit, range) => findReachable(queries, unit, range)
  };
  const preview = createCombatPreview(hero, {
    state, queries, evBonus: () => false, isUlt: () => false, towPath38: () => null,
    at: (x, y) => x === 0 && y === 0 ? hero : enemy,
    valid: (_hero, key) => ['move', 'heal'].includes(key), skillDef: (_hero, key) => definitions[key],
    getStats: () => ({ hp: 7, directBase: 3 })
  });
  assert.match(preview.action('acStar', [], true).cost, /1 taq\./);
  assert.equal(preview.action('acStar', [], true).reason, 'Recurso especial insuficiente');
  assert.equal(preview.action('hit', [enemy], false).reason, 'Fuera de alcance');
  state.enemies = [];
  assert.equal(preview.action('hit', [], false).reason, 'Objetivo inválido');
  assert.deepEqual(preview.tile('move', 2, 0).path, [{ x: 1, y: 1 }, { x: 2, y: 0 }]);
  hero.hp = 5;
  assert.equal(preview.tile('heal', 0, 0).healing, 2);
  assert.equal(hero.hp, 5);
  assert.deepEqual(preview.tile('unknown', 2, 0), {});
});

test('el camino no se separa del objetivo arponeado salvo al arrastrarlo con Patines', () => {
  const hero = { id: 'p0', x: 1, y: 1, hp: 5, actions: 1, line38: { id: 'e0' } };
  const enemy = { id: 'e0', x: 2, y: 2, hp: 5 };
  const state = { phase: 'battle', party: [hero], enemies: [enemy], fam: [], walls: [] };
  const context = {
    ...createBoardQueries(() => state),
    state,
    skillDef: () => ['Mover', 'empty', 2, 0],
    canUseSkill: () => true,
    evAnchor: () => false,
    evImmobile: () => false
  };
  const gear = createEnchanterGear(context);
  Object.assign(context, gear, {
    route32: createEnchanterDevices(context).route32,
    reach38: (unit, range) => findReachable(context, unit, range),
    routes38: (unit, range, other, drag) => findAttachedRoutes(context, unit, range, other, drag),
    reachable: gear.reachableWithHarpoon,
    queries: context,
    valid: (...args) => validateBase(context, ...args)
  });
  const preview = createCombatPreview(hero, context);
  const before = structuredClone(state);
  assert.deepEqual(preview.tile('move', 1, 3).path, [{ x: 1, y: 2 }, { x: 1, y: 3 }]);
  assert.deepEqual(preview.tile('move', 0, 3).path, []);
  assert.deepEqual(state, before);

  hero.y = 2;
  hero.rollers32 = true;
  assert.deepEqual(preview.tile('move', 1, 4).path, [{ x: 1, y: 3 }, { x: 1, y: 4 }]);
  enemy.root = 1;
  assert.deepEqual(preview.tile('move', 1, 3).path, [{ x: 1, y: 3 }]);
  assert.deepEqual(preview.tile('move', 1, 4).path, []);
});

test('los siete indicadores tienen estado vacío y proyectan los recursos actuales', () => {
  const state = { fam: [{ owner: 'p0', hp: 2, herbal: true }] };
  const cases = [
    ['arcanista', { acTachions: 1 }, /Taquiones 1\/5/],
    ['evocador', { evInnate: 2 }, /Resonancia 2/],
    ['aruspice', { burnPain: 3 }, /Sufrimiento 3/],
    ['conjurador', {}, /Familiares 1/],
    ['barbaro', { baIraPoints: 2 }, /Ira 2\//],
    ['encantador', { auraSpent: true }, /Aura agotada/],
    ['mistico', { copyAlly: 'p1' }, /Vínculo activo/]
  ];
  for (const [cls, value, expected] of cases) {
    assert.ok(combatResources({ cls }, {}).length);
    assert.match(combatResources({ cls, id: 'p0', ...value }, state).join(' · '), expected);
  }
  assert.deepEqual(combatResources({ cls: 'unknown' }, {}), []);
  assert.deepEqual(combatResources(null), []);
});
