import { ARM, visibleArmor } from '../data/armor.mjs';
import { OFFHAND } from '../data/offhands.mjs';
import { REL, STORE_RELIC_KEYS } from '../data/relics.mjs';
import { ACCESSORIES, ACCESSORY_SLOTS } from '../data/unique-gear.mjs';
import { SERPENT_DAGGER_ID, WEAP, WEAPON_ATTRS, WEAPON_EFFECTS, WEAPON_FAMILY, WREQ, visibleWeapon } from '../data/weapons.mjs';
import { TAL } from '../data/talents.mjs';
import { unitStats, WEAPONS } from './balance.mjs';
import { equipmentEffects } from './equipment-effects.mjs';

const attributeNames = ['fuerza', 'agilidad', 'intelecto', 'astucia', 'aguante', 'espiritu', 'versatilidad', 'suerte', 'maestria', 'pericia'];
const familyStyles = {
  0: 'sword', 1: 'beam', 2: 'axe', 3: 'ranged', 4: 'beam', 5: 'dagger', 6: 'blunt',
  7: 'spear', 8: 'ranged', 9: 'dagger', 10: 'ranged', 11: 'beam', 30: 'axe',
  277: 'sword', 298: 'axe', 320: 'axe', 341: 'blunt', 363: 'blunt', 384: 'dagger',
  406: 'spear', 427: 'dagger', 449: 'axe', 470: 'dagger', 492: 'sword', 513: 'spear', 534: 'beam', 556: 'dagger',
  [SERPENT_DAGGER_ID]: 'dagger'
};
const twoHanded = new Set([1, 2, 7, 8, 10, 11, 277, 320, 363, 406, 449, 492, 513]);
const offhandFamilies = new Set(['none', 'shield', 'knife', 'focus', 'manual', 'cell']);
const relicIds = ['heart', ...STORE_RELIC_KEYS];
const talentEffects = {
  arcanista: { acSky: { maxFv: 1, abilityRange: 1 }, acVoidEdge: { voidEdge: true } },
  aruspice: { rawFlesh: { lowHealthDamage: 1 }, renew: { renewal: 1 } },
  conjurador: { fire: { attributes: { maestria: 1, versatilidad: 1 }, summonBonus: 1 }, earth: { attributes: { aguante: 1, versatilidad: 1 } } },
  evocador: { evLead: { attributes: { agilidad: 1 }, speed: 0.15 }, evWallTal2: { guard: 1 } },
  barbaro: { baStrength: { attributes: { fuerza: 1 } }, baAgility: { attributes: { agilidad: 1 } }, baScavenge: {} },
  encantador: { enGenius: { genius: true }, enDrones: { basicRate: 0.2 }, enCollector: {} },
  mistico: { power: { echoDamage: 2 }, vigor: { maxHp: 4 } }
};

export const SESSION_ATTRIBUTES = {
  aguante: 3, espiritu: 3, pericia: 10, agilidad: 3, suerte: 3,
  fuerza: 4, intelecto: 8, astucia: 2, versatilidad: 2, maestria: 3
};

const addAttributes = (result, levels) => {
  for (const [index, value] of Object.entries(levels ?? {})) {
    const attr = attributeNames[index];
    if (attr) result[attr] = (result[attr] ?? 0) + value;
  }
};
const exists = (catalog, id) => Number.isSafeInteger(id) && Object.hasOwn(catalog, id);
const validWeapon = id => exists(WEAP, id) && Object.hasOwn(familyStyles, WEAPON_FAMILY[id]);
const validArmor = id => exists(ARM, id);
const validAuxiliary = id => typeof id === 'string' && Object.hasOwn(OFFHAND, id) && offhandFamilies.has(id.replace(/\d+$/, ''));
const validList = list => Array.isArray(list) && list.every(id => typeof id === 'string') && new Set(list).size === list.length;

export function validLoadout(state) {
  return Boolean(state && typeof state === 'object' && validWeapon(state.weapon) && validArmor(state.armor)
    && validAuxiliary(state.offhand) && validList(state.relics) && state.relics.every(id => Object.hasOwn(REL, id))
    && typeof state.talent === 'string' && (state.talent === '' || Object.hasOwn(TAL, state.talent))
    && validList(state.learned) && ACCESSORY_SLOTS.every(slot => state[slot] === undefined
      || state[slot] === '' || (Object.hasOwn(ACCESSORIES, state[slot]) && ACCESSORIES[state[slot]].slot === slot)));
}

export const startingEquipment = state => ({
  weapon: state.weapon, armor: state.armor, offhand: state.offhand
});

export const validStartingEquipment = state => Boolean(state && validWeapon(state.weapon) && state.weapon < 12
  && validArmor(state.armor) && state.armor < 2 && validAuxiliary(state.offhand) && ['none', 'shield', 'knife'].includes(state.offhand));

export function recordEquippedOwnership(loadout, loot) {
  if (!loadout) return;
  const equipped = [
    { category: 'gear', key: `weapon:${loadout.weapon}` },
    ...(loadout.armor === 0 ? [] : [{ category: 'gear', key: `armor:${loadout.armor}` }]),
    ...(loadout.offhand === 'none' ? [] : [{ category: 'gear', key: `offhand:${loadout.offhand}` }]),
    ...ACCESSORY_SLOTS.filter(slot => loadout[slot]).map(slot => ({ category: 'gear', key: `accessory:${loadout[slot]}` })),
    ...loadout.relics.map(key => ({ category: 'relic', key }))
  ];
  loot.push(...equipped.filter(({ category, key }) => !loot.some(item => item.category === category && item.key === key)));
}

export function ownsLoadout(state, initial, loot) {
  const owned = (category, key) => loot.some(item => item.category === category && item.key === key);
  return (state.weapon === initial.weapon || owned('gear', `weapon:${state.weapon}`))
    && (state.armor === 0 || state.armor === initial.armor || owned('gear', `armor:${state.armor}`))
    && (state.offhand === 'none' || state.offhand === initial.offhand || owned('gear', `offhand:${state.offhand}`))
    && state.relics.every(id => owned('relic', id))
    && ACCESSORY_SLOTS.every(slot => !state[slot] || owned('gear', `accessory:${state[slot]}`));
}

export function defaultLoadout(cls, attributes, skills) {
  const weapon = cls === 'barbaro' && attributes?.fuerza >= WREQ[2] ? 2 : cls === 'encantador' ? 3 : 0;
  return { weapon, armor: 1, offhand: 'none', talent: '', relics: [],
    learned: Object.keys(skills).slice(0, unitStats(attributes).learningBudget) };
}

export function loadoutBudget(state, cls, attributes) {
  const stats = unitStats({ ...attributes,
    fuerza: (attributes?.fuerza ?? 0) + (talentEffects[cls]?.[state.talent]?.attributes?.fuerza ?? 0) });
  return {
    used: WREQ[state.weapon] + ARM[state.armor].req + OFFHAND[state.offhand].req,
    equipment: stats.equipmentBudget, relics: stats.relicSlots, skills: stats.learningBudget
  };
}

export function validateLoadout(state, cls, attributes, skills) {
  if (!validLoadout(state)) return 'El equipo contiene una opción no válida.';
  const talents = talentEffects[cls] ?? {};
  if (state.talent && !Object.hasOwn(talents, state.talent)) return 'Ese talento no pertenece a tu clase.';
  const budget = loadoutBudget(state, cls, attributes);
  if (budget.used > budget.equipment) {
    return 'El equipo supera tu presupuesto de Fuerza.';
  }
  if (state.offhand !== 'none' && twoHanded.has(WEAPON_FAMILY[state.weapon])) return 'El arma requiere las dos manos.';
  if (state.relics.length > budget.relics) return 'No quedan ranuras de reliquias.';
  if (state.learned.length > budget.skills) return 'Las técnicas superan tu presupuesto de Intelecto.';
  if (!state.learned.every(id => Object.hasOwn(skills, id))) return 'Hay una técnica que no pertenece a tu clase.';
  return '';
}

export function loadoutProfile(state, cls, attributes) {
  const talent = talentEffects[cls]?.[state.talent] ?? {};
  const armor = ARM[state.armor];
  const offhand = OFFHAND[state.offhand];
  const relics = state.relics.map(key => REL[key]);
  const accessories = ACCESSORY_SLOTS.map(slot => ACCESSORIES[state[slot]]).filter(Boolean);
  const effective = { ...attributes };
  for (const [key, value] of Object.entries(talent.attributes ?? {})) effective[key] = (effective[key] ?? 0) + value;
  if (talent.genius) effective.astucia = (effective.astucia ?? 0) + Math.floor((effective.intelecto ?? 0) / 3);
  for (const source of [WEAPON_ATTRS[state.weapon], armor.attrs, offhand.attrs, ...relics.map(item => item.attrs), ...accessories.map(item => item.attrs)]) {
    addAttributes(effective, source);
  }
  const stats = unitStats(effective);
  const relicBonus = key => relics.reduce((sum, relic) => sum + (relic[key] ?? 0), 0);
  stats.maxHp += talent.maxHp ?? 0;
  stats.maxFv += (talent.maxFv ?? 0) + relicBonus('maxFV');
  stats.speed += (talent.speed ?? 0) + Math.max(-1, Math.min(1, armor.actions ?? 0)) * 0.1;
  stats.speed += accessories.reduce((sum, item) => sum + (item.move ?? 0) * 0.2, 0);
  const family = WEAPON_FAMILY[state.weapon];
  const style = familyStyles[family];
  const shape = style === 'beam' ? { type: 'beam', range: 4, cooldown: 0.85 } : WEAPONS[style];
  const [ , damage, reach ] = WEAP[state.weapon];
  const distanceScale = shape.type === 'arc' ? 0.65 : 1.2;
  const basic = {
    ...shape, range: shape.range + Math.max(0, reach - 1) * distanceScale,
    damage: damage + relicBonus('weaponDamage')
      + Math.floor((effective.pericia ?? 0) / (shape.type === 'arc' ? 2 : 4)),
    criticalDamage: [5, 427, 470, 556].includes(family) ? 2 : 0,
    penetration: family === 6 ? 1 : 0,
    cooldown: shape.cooldown / (1 + (talent.basicRate ?? 0))
  };
  stats.crit = Math.min(0.85, stats.crit + (basic.criticalDamage ? 0.05 : 0));
  return {
    stats, basic, talent, armor: armor.armor, accessoryArmor: accessories.reduce((sum, item) => sum + (item.armor ?? 0), 0),
    maxDurability: armor.dur ? armor.dur + Math.floor((effective.agilidad ?? 0) / 3) : 0,
    abilityRange: (talent.abilityRange ?? 0) + relicBonus('abilityRange'),
    focusDamage: WEAPON_EFFECTS[state.weapon]?.kind === 'focus' ? WEAPON_EFFECTS[state.weapon].power : 0,
    effects: equipmentEffects(state), block: offhand.block ?? 0,
    knifeBonus: offhand.knifeBonus ?? 0
  };
}

export function loadoutChoices(cls, availableRelics = relicIds, rewards = [], initial) {
  const owned = new Set(rewards.filter(item => item.category === 'gear').map(item => item.key));
  return {
    weapons: WEAP.flatMap(([name, , , , description], id) => validWeapon(id)
      && ((initial ? id === initial.weapon : visibleWeapon(id) || id < 12) || owned.has(`weapon:${id}`))
      ? [{ id, name, cost: WREQ[id], description }] : []),
    armors: ARM.flatMap(({ name, req }, id) => (initial ? id === 0 || id === initial.armor : visibleArmor(id))
      || owned.has(`armor:${id}`) ? [{ id, name, cost: req }] : []),
    offhands: Object.entries(OFFHAND).flatMap(([id, entry]) => validAuxiliary(id)
      && (!initial || id === 'none' || id === initial.offhand || owned.has(`offhand:${id}`))
      ? [{ id, name: entry.name, cost: entry.req, description: entry.desc }] : []),
    relics: availableRelics.filter(id => Object.hasOwn(REL, id)).map(id => ({ id, name: REL[id].name, description: REL[id].desc })),
    talents: Object.keys(talentEffects[cls] ?? {}).map(id => ({ id, name: TAL[id][0], description: TAL[id][1] })),
    ...Object.fromEntries(ACCESSORY_SLOTS.map(slot => [slot, [{ id: '', name: 'Sin equipar' },
      ...Object.entries(ACCESSORIES).filter(([id, item]) => item.slot === slot && owned.has(`accessory:${id}`))
        .map(([id, item]) => ({ id, name: item.name, description: item.desc }))]]))
  };
}
