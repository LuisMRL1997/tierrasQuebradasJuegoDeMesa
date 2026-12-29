// Proyección de los puertos de combate de una sesión real.
// Los delegados sujetos a capas de reglas siguen llegando como accesores vivos.
import {createCombatContext} from '../systems/combat-context.mjs';
import { C, S, WEAP } from '../data/catalogs.mjs';
import { RANGE_RULES, FIXED_WEAPON_SKILLS } from '../data/abilities.mjs';
import { EV_SKILLS } from '../data/classes/evocador/abilities.mjs';
import { ARC } from '../data/classes/arcanista/abilities.mjs';
import { enchants32, tech32 } from '../data/classes/encantador/abilities.mjs';
import { ADV, ULT } from '../data/class-catalog.mjs';
import { TALENT_GROUPS } from '../data/talents.mjs';
import { THROW_ITEMS, THROW_SKILLS } from '../data/throwables.mjs';
import { WREQ, WEAPON_FAMILY, SPELL_ADJUSTMENT_093, LEGACY_WEAPON_REQUIREMENTS_55 } from '../data/weapons.mjs';
import { OFFHAND, LEGACY_OFFHAND_REQUIREMENTS_55 } from '../data/offhands.mjs';
import { ARM, LEGACY_ARMOR_REQUIREMENTS_55 } from '../data/armor.mjs';

const catalogs = {
  RANGE_RULES, ULT, ADV, TALENT_GROUPS, WEAPON_FAMILY, OFFHAND,
  LEGACY_WEAPON_REQUIREMENTS_55, LEGACY_ARMOR_REQUIREMENTS_55,
  LEGACY_OFFHAND_REQUIREMENTS_55, WREQ, SPELL_ADJUSTMENT_093, C,
  FIXED_WEAPON_SKILLS, ARC, EV_SKILLS, THROW_ITEMS, ARM, enchants32, S,
  tech32, THROW_SKILLS, WEAP,
};
const rules = [
  'ECHO_PASSIVES', 'RT', 'CJ_SPEC', 'CJ_COMMON', 'CJ_LEGACY', 'FIRE_SKILLS', 'FIRE_TAL',
  'AIR_SKILLS', 'AIR_TAL', 'WATER_SKILLS', 'WATER_TAL', 'EARTH_SKILLS', 'EARTH_TAL',
  'WILD_SKILLS', 'WILD_TAL', 'FROST_SKILLS', 'ELECTRIC_SKILLS', 'NORMAL_SKILLS', 'NORMAL_TAL', 'DIST_SKILLS', 'DIST_TAL',
  'TEMPEST_TAL', 'EV_MELEE', 'EV_TAL', 'AC_TAL', 'ecoTree', 'ecoKeys', 'partyAuraKeys',
  'BA25', 'new26', 'barbarianSkills', 'EN37', 'areas58', 'AC_MELEE',
];
const readable = [
  'gatheredAmmo', 'repairAllowed', 'repairAction', 'collectStones', 'restAction',
  'acAmmo', 'acDirection', 'evWallAxis', 'state',
];
const writable = [
  'acAlly', 'acOmni', 'acRawVision', 'starTarget58', 'bonePick31', 'evPeriodic',
  'echoMagic', 'normChoice', 'normContext', 'normTarget', 'wildChoice', 'wildEnemyPhase',
  'wildPeriodic', 'wildPoisonKiller', 'wildSupplyChoice', 'action24', 'aim44',
  'auraLoading', 'bouncePick', 'bounceTarget', 'ecoCtx', 'selected', 'source40',
  'evAttackShieldOwner', 'evImpact', 'echoAttacker', 'echoMatch', 'echoRealTarget',
];

export function createSessionCombatContext(session, ruleDefinitions, live, sources) {
  const bindings = Object.defineProperties({}, Object.getOwnPropertyDescriptors(live));
  function add(name, get, set) {
    if (Object.hasOwn(bindings, name)) {
      throw new Error('Dependencia de combate duplicada: ' + name);
    }
    Object.defineProperty(bindings, name, {enumerable: true, configurable: true, get, set});
  }

  for (const name of Object.keys(catalogs)) {
    add(name, () => catalogs[name]);
  }
  for (const name of rules) {
    add(name, () => ruleDefinitions()[name]);
  }
  for (const name of readable) {
    add(name, () => session[name]);
  }
  for (const name of writable) {
    add(name, () => session[name], value => { session[name] = value; });
  }
  if (Object.hasOwn(bindings, 'onFamiliarAttack')) {
    throw new Error('Dependencia de combate duplicada: onFamiliarAttack');
  }
  // Este callback era una propiedad de datos, no un accesor.
  Object.defineProperty(bindings, 'onFamiliarAttack', {
    enumerable: true, configurable: true, writable: true,
    value: (game, actor, label) => session.desktop?.combat.label(game, actor, label)
  });
  return createCombatContext(bindings, sources);
}
