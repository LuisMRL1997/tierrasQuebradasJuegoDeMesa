import test from 'node:test';
import assert from 'node:assert/strict';
import {createCharacterActions} from '../../js/systems/character-actions.mjs';

function fixture(overrides = {}) {
  const calls = [];
  const hero = {
    cls: 'barbaro',
    learned: {},
    talents: [],
    weapon: 0,
    offhand: 'shield',
    gear: {armor: 0}
  };

  const api = {
    WEAP: [[0, 0, 0, 1], [0, 0, 0, 2]],
    FIRE_SKILLS: ['fireSkill'],
    AIR_SKILLS: ['airSkill'],
    WATER_SKILLS: ['waterSkill'],
    EARTH_SKILLS: ['earthSkill'],
    WILD_SKILLS: ['wildSkill'],
    NORMAL_SKILLS: ['normalSkill'],
    DIST_SKILLS: ['distSkill'],
    CJ_SPEC: {
      fire: {skill: 'fireSpec'},
      air: {skill: 'airSpec'}
    },
    rank: (p, k) => p.learned[k] || 0,
    canRank: () => true,
    wisdomFree: () => 3,
    skillCost: () => 1,
    freeElement: () => false,
    trimWisdom: p => calls.push(['trim', p]),
    normalizeEquipment: () => {},
    talentOptions: () => ['fire', 'air', 'talent', 'talent2'],
    canOffhand: (p, value) => value !== 'invalid',
    gearLegal: (p, slot, value) => value !== 'invalid',
    gearValue: (p, slot) => slot === 'weapon'
      ? p.weapon
      : slot === 'armor' ? p.gear.armor : p.offhand,
    spendTalentPoint: (p, k) => {
      calls.push(['spend', p, k]);
      return k === 'talent';
    },
    ...overrides
  };

  return {
    hero,
    calls,
    actions: createCharacterActions(api)
  };
}

test('aprende y mejora habilidades durante la creacion', () => {
  const {hero, actions, calls} = fixture();

  assert.equal(actions.changeSkill(hero, 'skill', '1', true), true);
  assert.equal(hero.learned.skill, 1);

  actions.changeSkill(hero, 'skill', '1', true);
  assert.equal(hero.learned.skill, 2);
  assert.equal(calls.length, 2);
});

test('impide aprender sin puntos suficientes', () => {
  const {hero, actions} = fixture({wisdomFree: () => 0});

  actions.changeSkill(hero, 'skill', '1', true);

  assert.deepEqual(hero.learned, {});
});

test('impide aprender habilidades que no cumplen requisitos', () => {
  const {hero, actions} = fixture({canRank: () => false});

  actions.changeSkill(hero, 'skill', '1', true);

  assert.deepEqual(hero.learned, {});
});

test('permite liberar rangos durante la creacion', () => {
  const {hero, actions} = fixture();
  hero.learned.skill = 2;

  actions.changeSkill(hero, 'skill', '-1', true);
  assert.equal(hero.learned.skill, 1);

  actions.changeSkill(hero, 'skill', '-1', true);
  assert.equal(Object.hasOwn(hero.learned, 'skill'), false);
});

test('el refugio no permite liberar rangos con reserva positiva', () => {
  const {hero, actions, calls} = fixture();
  hero.learned.skill = 2;

  actions.changeSkill(hero, 'skill', '-1', false);

  assert.equal(hero.learned.skill, 2);
  assert.equal(calls.length, 0);
});

test('el refugio permite corregir una reserva negativa', () => {
  const {hero, actions} = fixture({wisdomFree: () => -1});
  hero.learned.skill = 2;

  actions.changeSkill(hero, 'skill', '-1', false);

  assert.equal(hero.learned.skill, 1);
});

test('protege el rango elemental gratuito del zahori', () => {
  const {hero, actions} = fixture({
    freeElement: () => true,
    rank: (p, k) => p.learned[k] || 1
  });

  hero.cls = 'conjurador';
  hero.learned.fireSkill = 1;

  actions.changeSkill(hero, 'fireSkill', '-1', true);
  assert.equal(hero.learned.fireSkill, 1);

  hero.learned.fireSkill = 2;
  actions.changeSkill(hero, 'fireSkill', '-1', true);
  assert.equal(Object.hasOwn(hero.learned, 'fireSkill'), false);
});

test('el talento inicial sustituye la seleccion anterior', () => {
  const {hero, actions} = fixture();
  hero.talents = ['old'];

  actions.changeTalent(hero, 'talent', true);

  assert.deepEqual(hero.talents, ['talent']);
});

test('el talento inicial rechaza rangos avanzados y opciones prohibidas', () => {
  const {hero, actions} = fixture({
    talentOptions: () => ['talent2', 'enFeedback', 'ecoSwap']
  });

  hero.talents = ['old'];

  for (const key of ['talent2', 'enFeedback', 'ecoSwap', 'unknown']) {
    actions.changeTalent(hero, key, true);
    assert.deepEqual(hero.talents, ['old']);
  }
});

test('cambiar especializacion elimina las tecnicas descartadas', () => {
  const {hero, actions} = fixture();
  hero.cls = 'conjurador';
  hero.learned = {
    fireSkill: 2,
    airSkill: 1,
    waterSkill: 1,
    earthSkill: 1,
    wildSkill: 1,
    normalSkill: 1,
    distSkill: 1,
    fireSpec: 1,
    airSpec: 1,
    common: 1
  };

  actions.changeTalent(hero, 'fire', true);

  assert.deepEqual(hero.talents, ['fire']);
  assert.deepEqual(hero.learned, {
    fireSkill: 2,
    fireSpec: 1,
    common: 1
  });
});

test('el refugio delega el gasto de talentos a progresion', () => {
  const {hero, actions, calls} = fixture();

  assert.equal(actions.changeTalent(hero, 'talent', false), true);
  assert.equal(actions.changeTalent(hero, 'invalid', false), false);

  assert.deepEqual(calls, [
    ['spend', hero, 'talent'],
    ['spend', hero, 'invalid']
  ]);
});

test('un arma de dos manos libera la ranura auxiliar', () => {
  const {hero, actions} = fixture();

  assert.equal(actions.changeEquipment(hero, 'weapon', '1', true), true);
  assert.equal(hero.weapon, 1);
  assert.equal(hero.offhand, 'none');
});

test('el equipamiento invalido no modifica al personaje', () => {
  const {hero, actions} = fixture();
  const before = structuredClone(hero);

  assert.equal(
    actions.changeEquipment(hero, 'weapon', 'invalid', false),
    false
  );

  actions.changeOffhand(hero, 'invalid');

  assert.deepEqual(hero, before);
});

test('cambiar armadura conserva las otras piezas', () => {
  const {hero, actions} = fixture();

  actions.changeEquipment(hero, 'armor', '2', true);

  assert.equal(hero.gear.armor, 2);
  assert.equal(hero.weapon, 0);
  assert.equal(hero.offhand, 'shield');
});

test('conserva los costes historicos de las piezas no modificadas', () => {
  const {hero, actions} = fixture();

  hero.legacy55 = {
    weapon: 0,
    armor: 0,
    offhand: 'shield'
  };

  actions.changeEquipment(hero, 'armor', '2', true);

  assert.deepEqual(hero.legacy55, {
    weapon: 0,
    offhand: 'shield'
  });
});

test('las operaciones toleran personajes inexistentes', () => {
  const {actions} = fixture();

  assert.equal(actions.changeSkill(null, 'skill', '1', true), false);
  assert.equal(actions.changeTalent(null, 'talent', true), false);
  assert.equal(actions.changeEquipment(null, 'weapon', '1', true), false);
  assert.doesNotThrow(() => actions.changeOffhand(null, 'shield'));
});
