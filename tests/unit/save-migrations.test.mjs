import test from 'node:test';
import assert from 'node:assert/strict';
import { createClassMigrations } from '../../js/systems/save-class-migrations.mjs';
import { createEquipmentMigrations } from '../../js/systems/save-equipment-migrations.mjs';
import { LEGACY_WEAPON_REQUIREMENTS_55 } from '../../js/data/weapons.mjs';
import { LEGACY_ARMOR_REQUIREMENTS_55 } from '../../js/data/armor.mjs';
import { LEGACY_OFFHAND_REQUIREMENTS_55 } from '../../js/data/offhands.mjs';
import { COSTS_55 } from '../../js/data/equipment-progression.mjs';

const hasTalent = (p, key) => (p.talents || []).includes(key);

test('la migración de Salvaje distingue al teurgo del zahorí', () => {
  const { migrateLegacyAruspiceWildTalents } = createClassMigrations({});
  const teurgo = { cls: 'aruspice', talents: ['wild', 'wild2'] };
  const zahori = { cls: 'conjurador', talents: ['wild'] };
  for (let i = 0; i < 2; i++) {
    migrateLegacyAruspiceWildTalents(teurgo);
    migrateLegacyAruspiceWildTalents(zahori);
  }
  assert.deepEqual(teurgo.talents, ['wildAruspice', 'wildAruspice2']);
  assert.deepEqual(zahori.talents, ['wild']);
});

test('la Bola de fuego conserva rangos aprendidos y no repite la migración', () => {
  const { migrateFireStandard0103 } = createClassMigrations({ hasTalent });
  const game = { party: [
    { cls: 'conjurador', talents: ['fire'], learned: { immolate: 3 } },
    { cls: 'conjurador', talents: ['fire'], learned: { fireball: 2 } },
    { cls: 'conjurador', talents: ['water'], learned: { immolate: 2 } }
  ] };
  assert.equal(migrateFireStandard0103(game), game);
  assert.deepEqual(game.party.map(p => p.learned), [
    { fireball: 3 }, { fireball: 2, immolate: 1 }, { immolate: 2 }
  ]);
  assert.equal(game.fireStandard0103, true);
  const migrated = structuredClone(game);
  migrateFireStandard0103(game);
  assert.deepEqual(game, migrated);
});

test('la escala histórica conserva los costes que cambiaron en héroes y enemigos', () => {
  const oldCost55 = {
    weapon: LEGACY_WEAPON_REQUIREMENTS_55,
    armor: LEGACY_ARMOR_REQUIREMENTS_55,
    offhand: LEGACY_OFFHAND_REQUIREMENTS_55
  };
  const { migrate55 } = createEquipmentMigrations({ oldCost55, COSTS_55 });
  const key = Object.keys(oldCost55.weapon).find(k =>
    Number.isInteger(oldCost55.weapon[k]) && COSTS_55[oldCost55.weapon[k]] !== oldCost55.weapon[k]
  );
  assert.notEqual(key, undefined);
  const game = { party: [{ weapon: +key }], enemies: [{ weapon: +key }] };
  assert.equal(migrate55(game), game);
  for (const unit of [...game.party, ...game.enemies]) {
    assert.deepEqual(unit.legacy55, { weapon: +key });
  }
  assert.equal(game.scale55, true);
  const migrated = structuredClone(game);
  migrate55(game);
  assert.deepEqual(game, migrated);
});

test('los drones y el alcance antiguo migran sin eliminar torretas ni duplicar reembolsos', () => {
  const { migrate40 } = createEquipmentMigrations({
    hasLearned: p => Object.keys(p.learned || {}).length > 0
  });
  const game = {
    party: [
      { id: 'p0', cls: 'encantador', learned: { drone: 1 } },
      { id: 'p1', cls: 'encantador', learned: { enRange: 3, enFocus: 2 },
        weapon32: { k: 'enRange' }, crit32: true }
    ],
    fam: [
      { id: 'fp0', owner: 'p0', name: 'Dron' },
      { id: 'fp1', owner: 'p1', name: 'Dron', turret32: true }
    ]
  };
  migrate40(game);
  assert.deepEqual(game.party[0].learned, {});
  assert.equal(game.party[0].refund42, true);
  assert.deepEqual(game.party[1].learned, { enFocus: 3 });
  assert.equal(game.party[1].weapon32.k, 'enFocus');
  assert.equal(game.party[1].crit32, 1);
  assert.deepEqual(game.fam.map(f => f.id), ['fp1']);
  const migrated = structuredClone(game);
  migrate40(game);
  assert.deepEqual(game, migrated);
});
