// Convierte la definición de un encuentro y el grupo en una lista concreta de enemigos.
import { ENCOUNTERS, SCALING_PROFILES } from '../data/encounter-scaling.mjs';
import { REGION_FOES } from '../data/region-foes.mjs';

const step = (rule, amount) => rule ? rule.gain * Math.floor(amount / rule.every) : 0;

export const averageLevel = party =>
  Math.max(1, Math.round(party.reduce((total, hero) => total + (hero.level || 1), 0) / party.length));

export function scaleFoe(key, profileKey, { partySize, level }) {
  const base = REGION_FOES[key];
  const rule = SCALING_PROFILES[profileKey];
  const extra = level - 1;
  const allies = partySize - 1;
  const hp = Math.round(base.hp * (1 + (rule.hpPerAlly ?? 0) * allies)) + step(rule.hpPerLevel, extra);
  const armor = base.armor + step(rule.armorPerAlly, allies);
  return {
    name: base.name, foeKind: key, hp, max: hp,
    dmg: base.dmg + step(rule.damagePerLevel, extra) + step(rule.damagePerAlly, allies),
    armor, armorDur: armor ? base.armorDur + step(rule.armorPerAlly, allies) : 0,
    range: base.range, mobility50: base.mobility, agility: base.agility,
    maxActions: base.actions + Number(rule.extraActionAt !== undefined && partySize >= rule.extraActionAt),
    foeSkills: [...base.skills], venomous: base.venomous
  };
}

function composition(definition, partySize) {
  if (definition.perHero) {
    return Object.entries(definition.perHero).flatMap(([key, count]) => Array(count * partySize).fill(key));
  }
  const reinforcements = definition.reinforcements ?? [];
  const extra = Object.entries(definition.perExtraHero ?? {})
    .flatMap(([key, count]) => Array(count * Math.max(0, partySize - 1)).fill(key));
  return [...definition.base, ...reinforcements.slice(0, partySize - 1), ...extra];
}

export function buildEncounter(id, party) {
  const definition = ENCOUNTERS[id];
  if (!definition) throw new Error('Encuentro desconocido.');
  const size = { partySize: party.length, level: averageLevel(party) };
  const roster = composition(definition, party.length).map((key, index) => {
    const unit = scaleFoe(key, definition.profile, size);
    return { ...unit, name: REGION_FOES[key].boss ? unit.name : unit.name + ' ' + (index + 1) };
  });
  const coins = definition.coinsPerHero ? definition.coinsPerHero * party.length : definition.coinsPerFoe * roster.length;
  return { roster, reward: { coins: coins + size.level - 1, loot: definition.loot ?? null, xp: definition.xp } };
}
