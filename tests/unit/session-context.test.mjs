import test from 'node:test';
import assert from 'node:assert/strict';
import {createViewContext} from '../../js/ui/view-context.mjs';
import {createClassSystems} from '../../js/systems/combat-class-composition.mjs';

const sharedKeys = [
  'abilityRange', 'AC_AMMO', 'acBlind', 'acCopies', 'acN',
  'acNum', 'acR', 'acRawMove', 'acStarCount', 'acStarRange',
  'acTarget', 'activeHerbal', 'acVisionRange', 'airZone', 'alive',
  'ammo32', 'ammo35', 'ammoDamage', 'ammoRange', 'ammoReady33',
  'ARM', 'at', 'attack57', 'availableSkills', 'barbAmmo',
  'barbChoice', 'canUseSkill', 'cap35', 'center34', 'checkLinks',
  'choosingBounce', 'chosen31', 'CJ_FAMILIAR_PASSIVE', 'CJ_ITEMS', 'CJ_SPEC',
  'coneEnemies', 'current', 'distance', 'earthBear', 'earthRank',
  'echoRank', 'ecoRestore', 'ecoSource', 'ecoEnemyKeys', 'effectiveAttr', 'enemyBudget33',
  'enemyMove', 'evCorpse', 'evImmobile', 'evSkeletons', 'familiarOf',
  'fireRank', 'foes62', 'free37', 'free', 'FROST_AMMO_SKILLS', 'frostAmmoCount',
  'frostAmmoOptions', 'frostConeEnemies', 'frostSelected', 'frostShotPreview', 'getStats', 'normalThrow',
  'hasTalent', 'hook38', 'isShot', 'itemAllowed', 'launcher32',
  'load32', 'normEffectOptions', 'normEnemy', 'normMax', 'normRank',
  'pendingBurn', 'petHas', 'quickFree', 'rank', 'rankedFVCost',
  'reach35', 'reachable', 'rushCell', 'render', 'resolveResonance', 'restValue',
  'S', 'save', 'separationLanding', 'shotChoice', 'shotName',
  'shotOptions', 'shotReach', 'skillDef', 'skill58', 'skillPool', 'specs',
  'stormBreathCost', 'stormMain', 'stormPets', 'stormRank', 'stormSelectedPet',
  'THROW_ITEMS', 'useAmmo33', 'usesAura', 'valid', 'wall',
  'waterRank', 'WEAP', 'weaponFamily', 'WILD_BLADES', 'wildAmmoCount',
  'wildAmmoName', 'wildAmmoOptions', 'wildRank', 'wildSelected', 'wisdomFree',
  'acAlly', 'acOmni', 'bonePick31', 'bouncePick', 'normChoice',
  'normTarget', 'selected', 'wildChoice', 'wildSupplyChoice',
];
const writableKeys = [
  'acAlly', 'acOmni', 'bonePick31', 'bouncePick', 'normChoice',
  'normTarget', 'selected', 'wildChoice', 'wildSupplyChoice'
];

function combatFixture() {
  let values = Object.fromEntries(sharedKeys.map(key => [key, key]));
  let reads = 0;
  const combat = {};
  for (const key of sharedKeys) {
    Object.defineProperty(combat, key, {
      enumerable: true, configurable: true,
      get() { reads++; return values[key]; },
      set(value) { values[key] = value; }
    });
  }
  return {
    combat, get reads() { return reads; },
    replace(next) { values = next; }
  };
}

test('la proyección no lee valores ni concede permisos de escritura adicionales', () => {
  const f = combatFixture();
  let label = 'primero';
  const view = createViewContext(f.combat, {
    get label() { return label; },
    set label(value) { label = value; }
  });
  assert.equal(f.reads, 0);
  assert.deepEqual(Object.keys(view).sort(), [...sharedKeys, 'label'].sort());
  for (const key of sharedKeys) {
    const descriptor = Object.getOwnPropertyDescriptor(view, key);
    assert.equal(typeof descriptor.get, 'function', key);
    assert.equal(!!descriptor.set, writableKeys.includes(key), key);
  }
  assert.equal(view.rank, 'rank');
  assert.throws(() => {view.rank = 'alterado';}, TypeError);
  view.selected = 'charge';
  assert.equal(f.combat.selected, 'charge');
  view.label = 'segundo';
  assert.equal(label, 'segundo');
});

test('la proyección sigue el estado vigente y no comunica sesiones', () => {
  const a = combatFixture();
  const b = combatFixture();
  const first = createViewContext(a.combat, {});
  const second = createViewContext(b.combat, {});
  a.replace({selected:'move', rank:17});
  assert.equal(first.rank, 17);
  first.selected = 'hit';
  assert.equal(a.combat.selected, 'hit');
  assert.equal(second.selected, 'selected');
  assert.equal(second.rank, 'rank');
});

test('una dependencia ausente o duplicada falla al componer la vista', () => {
  const f = combatFixture();
  assert.throws(() => createViewContext({}, {}), /Dependencia de vista incompatible/);
  assert.throws(() => createViewContext(f.combat, {rank: 1}), /rank/);
  Object.defineProperty(f.combat, 'selected', {get: () => 'move', set: undefined});
  assert.throws(() => createViewContext(f.combat, {}), /selected/);
});

test('los 47 sistemas de clase se crean sin acceder al contexto aún incompleto', () => {
  const context = new Proxy({}, {
    get() { throw new Error('lectura anticipada'); }
  });
  const a = createClassSystems(context);
  const b = createClassSystems(context);
  assert.equal(Object.keys(a).length, 47);
  assert.deepEqual(Object.keys(a), Object.keys(b));
  for (const key of Object.keys(a)) assert.notEqual(a[key], b[key], key);
  assert.equal(a.auraRules.usesAura({cls:'barbaro'}), true);
  assert.equal(b.auraRules.usesAura({cls:'arcanista'}), false);
});
