import { UNIQUE_ARMOR } from '../data/armor.mjs';
import { UNIQUE_WEAPONS } from '../data/weapons.mjs';
import {C, ATTR, S, TAL, WEAP, WREQ} from '../data/catalogs.mjs';
import {ARM} from '../data/armor.mjs';
import {OFFHAND} from '../data/offhands.mjs';
import {PORTRAITS} from '../data/portraits.mjs';
import {isStartingEquipmentCost} from '../data/equipment-progression.mjs';
import {PLAYER_PROGRESSION_RULES} from '../data/player-progression.mjs';
import {isValidAppearance} from '../characters3d/appearance-contract.mjs';
import {validDiscards} from '../systems/build-discards.mjs';

// Solo entradas de creación, nunca una ficha de partida enviada por un cliente.
export function isRecord(value) {
  return value !== null && typeof value === 'object' &&
    [Object.prototype, null].includes(Object.getPrototypeOf(value)) &&
    Reflect.ownKeys(value).every(key => typeof key === 'string' &&
      Object.hasOwn(Object.getOwnPropertyDescriptor(value, key), 'value'));
}

export function hasFields(value, required, optional = []) {
  return isRecord(value) &&
    required.every(key => Object.hasOwn(value, key)) &&
    Reflect.ownKeys(value).every(key => required.includes(key) || optional.includes(key));
}

const fields = ['name', 'cls', 'portrait', 'weapon', 'attrs', 'learned', 'talents'];
const initialPoints = PLAYER_PROGRESSION_RULES.initialAttributePoints;
const validIndex = (index, length) => Number.isInteger(index) && index >= 0 && index < length;
const validName = name => typeof name === 'string' && name.trim().length > 0 && name.length <= 80;

export function createCommandCharacter(input, domain) {
  if (!hasFields(input, fields, ['armor', 'offhand', 'appearance3d', 'discarded'])) return null;
  const {name, cls, portrait, weapon, attrs, learned, talents, armor = 1, offhand = 'none', appearance3d, discarded} = input;
  if (appearance3d !== undefined && !(isRecord(appearance3d) && isValidAppearance(appearance3d))) return null;
  if (discarded !== undefined && !(isRecord(discarded) && validDiscards(discarded, {
    skills: key => Object.hasOwn(S, key), talents: key => Object.hasOwn(TAL, key)
  }))) return null;
  if (!validName(name) || typeof cls !== 'string' || !Object.hasOwn(C, cls) ||
      !Number.isInteger(portrait) || portrait < 1 || portrait > PORTRAITS[cls].length ||
      !validIndex(weapon, WEAP.length) || !validIndex(armor, ARM.length) ||
      UNIQUE_WEAPONS.has(weapon) || UNIQUE_ARMOR.has(armor) ||
      typeof offhand !== 'string' || !Object.hasOwn(OFFHAND, offhand) ||
      !Array.isArray(attrs) || attrs.length !== ATTR.length ||
      !Array.from(attrs).every(n => Number.isInteger(n) && n >= 0 && n <= initialPoints) ||
      !isRecord(learned) || !Array.isArray(talents) || talents.length !== 1 ||
      typeof talents[0] !== 'string') return null;

  if (![WREQ[weapon], ARM[armor].req, OFFHAND[offhand].req].every(isStartingEquipmentCost)) return null;

  const entries = Object.entries(learned);
  if (!entries.every(([key, n]) => Object.hasOwn(S, key) &&
      Number.isInteger(n) && n >= 1 && n <= 5)) return null;

  const player = {
    name: name.trim(), cls, portrait, level: 1, weapon, attrs: [...attrs],
    learned: {}, talents: [], offhand, gear: {armor, relics: [], weaponLevels: {}, armorLevels: {}},
    ...(appearance3d !== undefined && {appearance3d: {...appearance3d}}),
    ...(discarded !== undefined && {discarded: structuredClone(discarded)})
  };
  if (domain.remaining(player) !== 0) return null;
  domain.characterOperations.changeTalent(player, talents[0], true);
  if (!domain.initialTalent(player) || player.talents[0] !== talents[0]) return null;

  // Resolver requisitos entre técnicas, sin confiar en el orden de las claves.
  // El rango gratuito de una escuela ya lo aporta rank(); no cuesta puntos.
  const pending = new Map(entries);
  while (pending.size) {
    let progressed = false;
    for (const [key, desired] of pending) {
      if (!domain.skillPool(player).includes(key)) continue;
      const rank = domain.rank(player, key);
      if (rank > desired) return null;
      if (rank === desired) {
        pending.delete(key);
        progressed = true;
        continue;
      }
      if (!domain.canRank(player, key) || domain.wisdomFree(player) < domain.skillCost(player, key)) continue;
      domain.characterOperations.changeSkill(player, key, '1', true);
      if (domain.rank(player, key) !== rank + 1) return null;
      progressed = true;
    }
    if (!progressed) return null;
  }

  domain.normalizeEquipment(player);
  domain.trimWisdom(player);
  if (player.weapon !== weapon || player.gear.armor !== armor || player.offhand !== offhand ||
      !domain.canWeapon(player, weapon) || domain.buildProgression.creationIssues(player).length ||
      domain.wisdomFree(player) < 0 ||
      !entries.every(([key, n]) => domain.skillPool(player).includes(key) && domain.rank(player, key) === n)) return null;
  return player;
}
