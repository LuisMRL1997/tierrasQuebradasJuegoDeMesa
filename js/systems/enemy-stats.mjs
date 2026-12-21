import { hp52 } from '../data/enemy-stats.mjs';

export function roll51(level, random = Math.random) {
  return Math.max(0, level - 1) + Math.floor(random() * 4)
}

export function random52(max, random = Math.random) {
  return Math.floor(random() * (Math.max(0, max) + 1))
}

export function pick52(items, random = Math.random) {
  return items[random52(items.length - 1, random)]
}

export function agility53(e, level, random = Math.random) {
  e.initiative53 = true;
  e.extra53 = level >= 5 && random() < 0.15;
  e.maxActions = 1 + Math.floor(e.agility / 7) + Number(e.extra53);
  e.saves = Math.floor((e.dex53 || 0) / 10);
  e.mobility50 = (e.mobility50 || 2) + Math.floor(e.agility / 3);
}

export function apply53(e, n, random = Math.random) {
  const r = e.archetype;
  const half = Math.floor(n / 2);
  const fourth = Math.floor(n / 4);
  e.versatility53 = r === 'devastador' ? half : 0;
  e.protection53 = r === 'centinela' ? fourth : 0;
  e.dex53 = r === 'hostigador' ? n : 0;
  e.spirit53 = r === 'auxiliar' ? n : 0;
  e.spell53 = r === 'auxiliar' ? fourth : 0;
  e.regen53 = r === 'zahori' ? fourth : 0;
  e.melee53 = r === 'duelista' ? Math.floor(n / 3) : 0;
  if (r === 'duelista') e.agility += half;
  if (r === 'devastador') e.strength += n;
  if (r === 'hostigador') e.range += Math.floor(n / 5);
  if (r === 'zahori') e.cunning += n;
  e.hp = e.max = e.max + (r === 'centinela' ? 2 * n : 0);
  e.regen53 += Math.floor(e.spirit53 / 3);
  e.fv = e.maxFV = e.maxFV + e.spirit53 + Math.floor(e.cunning / 5);
  agility53(e, n, random);
}

export function initializeStats(e, level, random = Math.random) {
  e.stats52 = true;
  e.level = level;
  e.healthRoll52 = 4 + 2 * level + random52(4, random);
  e.hp = e.max = Math.round(e.healthRoll52 * hp52[e.archetype] / 100) + (e.aberration === false ? 5 : 0);
  e.fv = e.maxFV = 2 + random52(level, random);
  e.strength = random52(level - 2, random);
  e.cunning = random52(level, random);
  e.luck = random52(level, random);
  e.agility = roll51(level, random);
  apply53(e, level, random);
  e.progress44 = 0;
  e.critEvery44 = Math.max(4, 7 - Math.floor(e.luck / 10));
  e.critBonus52 = 1 + e.luck;
}
