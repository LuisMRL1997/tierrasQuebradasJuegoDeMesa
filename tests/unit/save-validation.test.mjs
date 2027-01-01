import test from 'node:test';
import assert from 'node:assert/strict';
import { createSaveValidation, validTimeline51 } from '../../js/systems/save-validation.mjs';
import { createState } from '../../js/exploration/state.mjs';
import { defaultAppearanceForClass } from '../../js/characters3d/appearance-contract.mjs';

function campaign() {
  return {
    version: 5, stage: 0, phase: 'camp', log: [], gold: 24,
    party: [{
      id: 'p0', name: 'Aprendiz', cls: 'barbaro', attrs: Array(10).fill(0),
      level: 1, portrait: 1, weapon: 0, learned: { charge: 1 }, talents: [],
      hp: 5, fv: 1, actions: 0, attacks: 0, tach: 0, shield: 0, boost: 0,
      root: 0, saves: 0, upgrade: 0
    }]
  };
}

function validator(overrides = {}) {
  const active = { name: 'Campaña en curso' };
  const context = { state: active };
  const order = [];
  let aura = active;
  const migrations = {};
  for (const name of ['migrate55', 'migrate40', 'migrateDex', 'ecoMigrate',
    'acMigrate', 'evMigrate', 'stormMigrate', 'migrateFireStandard0103', 'migrateWildStandard0110', 'distMigrate']) {
    migrations[name] = candidate => {
      assert.notEqual(candidate, active);
      assert.equal(context.state, candidate);
      order.push(name);
      return candidate;
    };
  }
  const system = createSaveValidation(context, {
    C: { barbaro: {} }, MAPS: [{}], ATTR: Array(10).fill('atributo'),
    weaponClassOK: () => true, strengthUsed: () => 0, strengthTotal: () => 0,
    effectiveAttr: (p, i) => p.attrs[i], combatRank: () => 0,
    hasTalent: (p, k) => p.talents.includes(k), ARM: [{}], WEAP: [[]], REL: {},
    relicCap: () => 0, equipCap: () => 0, S: {}, ITEMS: { bread: {} }, CJ_ITEMS: {},
    valid52: () => true, OFFHAND: { none: {} }, AMMO_BAGS: {}, TAL: {},
    skillPool: () => ['charge'], maxSkill26: () => 5, rank: (p, k) => p.learned[k] || 0,
    ULT: [], BA25: [], EN37: [], wisdomFree: () => 0, hasLearned: () => true,
    validSpecs: () => true,
    ...migrations,
    auraContext: (candidate, fn) => {
      const previous = aura;
      aura = candidate;
      try { return fn(candidate); } finally { aura = previous; }
    },
    ...overrides
  });
  return { ...system, context, active, order, getAura: () => aura };
}

test('la importación aplica las migraciones a una copia y respeta su orden histórico', () => {
  const input = campaign();
  const before = structuredClone(input);
  const v = validator({
    migrate55(candidate) {
      assert.notEqual(candidate, input);
      assert.equal(v.context.state, candidate);
      v.order.push('migrate55');
      candidate.log.push('migrado');
      return candidate;
    }
  });
  assert.equal(v.validImport(input), true);
  assert.deepEqual(input, before);
  assert.equal(v.context.state, v.active);
  assert.equal(v.getAura(), v.active);
  assert.deepEqual(v.order, [
    'migrate55', 'migrate40', 'migrateDex', 'ecoMigrate', 'acMigrate', 'evMigrate',
    'stormMigrate', 'migrateFireStandard0103', 'migrateWildStandard0110', 'distMigrate'
  ]);
});

test('la validación rechaza atributos, acciones físicas e inventarios incompatibles', () => {
  const v = validator();
  assert.equal(v.validImport(null), false);
  assert.equal(v.validImport(campaign()), true);
  for (const mutate of [
    x => { x.party[0].attrs[0] = -1; },
    x => { x.party[0].physical59 = 1; x.party[0].berserk59 = 2; },
    x => { x.personalInventory = true; x.party[0].inventory = { bread: -1 }; x.party[0].conjured = {}; },
    x => { x.progressionVersion = 2; }
  ]) {
    const input = campaign();
    mutate(input);
    assert.equal(v.validImport(input), false);
    assert.equal(v.context.state, v.active);
  }
});

test('la importación admite la apariencia opcional y exige un retrato clásico válido', () => {
  const v = validator();
  const input = campaign();
  input.party[0].appearance3d = defaultAppearanceForClass('barbaro');
  assert.equal(v.validImport(input), true);
  input.party[0].appearance3d.weapon = 'pistola';
  assert.equal(v.validImport(input), true);
  assert.equal(input.party[0].appearance3d.weapon, 'pistola');
  delete input.party[0].appearance3d;
  assert.equal(v.validImport(input), true);
  input.party[0].portrait = 9;
  assert.equal(v.validImport(input), false);
});

test('si una regla de validación lanza un error se restaura la partida activa y el aura', () => {
  const input = campaign();
  const original = structuredClone(input);
  const v = validator({ weaponClassOK() { throw new Error('regla'); } });
  assert.throws(() => v.validImport(input), /regla/);
  assert.equal(v.context.state, v.active);
  assert.equal(v.getAura(), v.active);
  assert.deepEqual(input, original);
});

test('la iniciativa heredada es admisible y se rechazan duplicados, IDs ajenos y agilidad inválida', () => {
  const x = { party: [{ id: 'p0' }], enemies: [{ id: 'e0', agility: 1 }], order: ['p0'] };
  assert.equal(validTimeline51(x), true);
  x.timeline51 = [{ id: 'p0', ag: 0 }, { id: 'e0', ag: 1 }];
  assert.equal(validTimeline51(x), true);
  for (const entry of [{ id: 'p0', ag: 0 }, { id: 'e99', ag: 1 }]) {
    assert.equal(validTimeline51({ ...x, timeline51: [...x.timeline51, entry] }), false);
  }
  assert.equal(validTimeline51({ ...x, timeline51: [{ id: 'p0', ag: 0 }, { id: 'e0', ag: NaN }] }), false);
  assert.equal(validTimeline51({ ...x, enemies: [{ id: 'e0', agility: -1 }] }), false);
});

test('la exploración guardada en la campaña es opcional, pero debe ser válida al importar', () => {
  const v = validator();
  assert.equal(v.validImport(campaign()), true);
  assert.equal(v.validImport({ ...campaign(), exploration: createState('cazal-streets') }), true);
  assert.equal(v.validImport({ ...campaign(), exploration: { version: 1 } }), false);
});

test('una campaña con piezas únicas inventadas no se importa', () => {
  const hostile = 'accessory:"><img src=x onerror=alert(1)>';
  const { validImport } = validator();
  const save = campaign();
  save.party[0].uniqueGear = ['accessory:crocodileGloves'];
  assert.equal(validImport(save), true);
  save.party[0].uniqueGear = [hostile];
  assert.equal(validImport(save), false);
  save.party[0].uniqueGear = [];
  save.spoils = { x: { xp: 0, level: 1, coins: 0, seen: false, loot: [{ id: 'x', category: 'gear', key: hostile }] } };
  assert.equal(validImport(save), false);
});
