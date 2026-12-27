import test from 'node:test';
import assert from 'node:assert/strict';
import { C } from '../../js/data/class-catalog.mjs';
import { ENEMY_ARCHETYPES as types50, ENEMY_COLORS as colors50 } from '../../js/data/enemies.mjs';
import { ATTR } from '../../js/data/attributes.mjs';
import { profile50 } from '../../js/systems/enemy-generation.mjs';
import { createSaveInitialization } from '../../js/systems/save-initialization.mjs';
import * as progression from '../../js/systems/player-progression.mjs';
import { addRelic, equipRelic, hasRelic, relicRemovalBlockFor, unequipRelic } from '../../js/systems/relics.mjs';
import { consumeBook, initializeBookInventory } from '../../js/systems/books.mjs';
import { traitAttribute, updateTraitChoices } from '../../js/systems/traits.mjs';
import { awardCombatReward } from '../../js/systems/rewards.mjs';

const saveInitialization = createSaveInitialization({
  types50, colors50, C,
  profile50: (role, cls) => profile50(role, cls, C),
  classMigrations: {}, equipmentMigrations: {}
});

test('la migración de nombres de enemigos conserva etiquetas y es idempotente', () => {
  assert.equal(C.conjurador.name, 'Zahorí');
  const enemyProfile = (role, cls) => profile50(role, cls, C);
  assert.equal(enemyProfile('zahori', 'conjurador').name, 'Taumaturgo Zahorí');
  for (const cls of Object.keys(colors50).filter(key => key !== 'mistico')) {
    assert.equal(enemyProfile('zahori', cls).name, 'Taumaturgo ' + C[cls].name);
  }

  const game = { enemies: [
    { ...enemyProfile('zahori', 'conjurador'), name: 'Jefe · Zahorí conjurador' },
    { ...enemyProfile('centinela', 'conjurador'), name: 'Centinela conjurador' },
    { ...enemyProfile('zahori', 'arcanista'), name: 'Zahorí arcanista' },
    { ...enemyProfile('zahori', 'evocador'), name: 'Ada' }
  ] };
  saveInitialization.refreshNames64(saveInitialization.refreshNames64(game));
  assert.deepEqual(game.enemies.map(enemy => enemy.name), [
    'Jefe · Taumaturgo Zahorí', 'Centinela Zahorí', 'Taumaturgo Arcanista', 'Ada'
  ]);
  assert.equal(C.evocador.name, 'Hechicero');

  const oldNames = { enemies: [
    { ...enemyProfile('zahori', 'evocador'), name: 'Jefe · Hechicero Evocador' },
    { ...enemyProfile('zahori', 'conjurador'), name: 'Hechicero Zahorí' },
    { ...enemyProfile('duelista', 'evocador'), name: 'Duelista evocador' },
    { ...enemyProfile('zahori', 'evocador'), name: 'Zahorí evocador' }
  ] };
  saveInitialization.refreshNames64(saveInitialization.refreshNames64(oldNames));
  assert.deepEqual(oldNames.enemies.map(enemy => enemy.name), [
    'Jefe · Taumaturgo Hechicero', 'Taumaturgo Zahorí', 'Duelista Hechicero', 'Taumaturgo Hechicero'
  ]);
  assert.equal(C.aruspice.name, 'Teurgo');
  for (const role of Object.keys(types50).filter(key => key !== 'mistico')) {
    const enemy = enemyProfile(role, 'aruspice');
    assert.equal(enemy.name, types50[role][0] + ' Teurgo');
    const previous = role === 'zahori' ? ['Zahorí', 'Hechicero', 'Taumaturgo'] : [types50[role][0]];
    for (const old of previous) {
      const state = { enemies: [{ ...enemy, name: 'Jefe · ' + old + ' arúspice' }] };
      assert.equal(saveInitialization.refreshNames64(saveInitialization.refreshNames64(state)).enemies[0].name,
        'Jefe · ' + enemy.name);
    }
  }
});

test('la progresión directa conserva puntos para las siete clases', () => {
  const starter = {
    aruspice: { skill: 'heal', talent: 'wildAruspice' },
    conjurador: { skill: 'bolt', talent: 'fire' },
    evocador: { skill: 'evshield', talent: 'evEcho' },
    arcanista: { skill: 'acDis', talent: 'acDeep' },
    barbaro: { skill: 'charge', talent: 'baIra' },
    encantador: { skill: 'pulse', talent: 'enRapid' },
    mistico: { skill: 'echo', talent: 'echoBond' }
  };
  const allClasses = Object.keys(C);
  assert.equal(allClasses.length, 7);
  for (const cls of allClasses) {
    const info = starter[cls];
    const attrs = Array(ATTR.length).fill(0);
    attrs[0] = 5;
    const character = {
      id: 'p0', name: cls, cls, attrs, level: 1, upgrade: 0, tp: 0, portrait: 1,
      weapon: 0, gear: { armor: 1, relics: [], weaponLevels: {}, armorLevels: {} },
      talents: [info.talent], learned: { [info.skill]: 1 }
    };
    progression.levelUp(character);
    assert.deepEqual([character.level, character.upgrade, character.tp], [2, 1, 1]);
    progression.levelUp(character);
    assert.deepEqual([character.level, character.upgrade, character.tp], [3, 2, 2]);
    assert.equal(progression.levelUp(character).attributePoints, 1);
    assert.equal(progression.levelUp(character).attributePoints, 2);
    assert.deepEqual([character.level, character.upgrade, character.tp], [5, 5, 4]);
    assert.equal(progression.allocateAttribute(character, 0), true);
    assert.deepEqual([character.attrs[0], character.upgrade], [6, 4]);
  }
});

test('libros, rasgos, reliquias y recompensas operan sobre el estado importado', () => {
  const state = { phase: 'camp', books: { intellect: 1, talent: 1 }, party: [], relicInventory: [], nextRelicId: 1,
    traits: ['illumination'], traitChoices: [], traitChoicesGranted: 0 };
  const character = { id: 'p0', attrs: [5, 0, 0], bookAttrs: [0, 0, 0], tp: 0,
    learned: { charge: 1 }, gear: { relics: [] }, level: 6 };
  state.party.push(character);
  initializeBookInventory(state);
  assert.equal(consumeBook(state, character, 'intellect'), true);
  assert.equal(character.bookAttrs[2], 1);
  assert.equal(consumeBook(state, character, 'talent'), true);
  assert.equal(character.tp, 1);

  const crystal = addRelic(state, 'foresightCrystal');
  assert.ok(crystal);
  assert.equal(equipRelic(state, character, crystal.id, { capacity: () => 4 }), true);
  assert.equal(hasRelic(character, 'foresightCrystal', state.relicInventory), true);
  assert.equal(equipRelic(state, character, crystal.id), false);
  character.learned = { charge: 4 };
  assert.equal(relicRemovalBlockFor(state, character, crystal.id, { metrics: () => ({ wisdom: 4, wisdomUsed: 4 }) }),
    'Libera 2 punto(s) de habilidad antes de retirar esta reliquia.');
  assert.deepEqual(unequipRelic(state, character, crystal.id, { metrics: () => ({ wisdom: 4, wisdomUsed: 4 }) }), {
    ok: false, message: 'Libera 2 punto(s) de habilidad antes de retirar esta reliquia.'
  });

  assert.equal(traitAttribute(character, 2, state.party, state.traits), 1);
  assert.equal(traitAttribute({ id: 'outside' }, 2, state.party, state.traits), 0);
  updateTraitChoices(state, { random: () => 0 });
  assert.equal(state.traitChoices.length, 2);
  assert.ok(state.traitChoices.every(choice => choice.options.length === 3 && new Set(choice.options).size === 3));

  const rewardState = { books: {}, relicInventory: [], nextRelicId: 1 };
  const reward = awardCombatReward(rewardState, 4, { random: () => 0 });
  assert.equal(reward.category, 'relic');
  assert.equal(awardCombatReward(rewardState, 4, { random: () => { throw new Error('recompensa duplicada'); } }), reward);
});
