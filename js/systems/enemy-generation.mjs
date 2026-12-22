import { ENEMY_ARCHETYPES, ENEMY_COLORS } from '../data/enemies.mjs';
import { MELEE_ROLES, RANGED_ROLES } from '../data/enemy-stats.mjs';
import { initializeStats, pick52 } from './enemy-stats.mjs';
import { equipment52 } from './enemy-equipment.mjs';
export { valid52 } from './enemy-equipment.mjs';

export function profile50(role, magic, classes) {
  if (!Object.hasOwn(ENEMY_ARCHETYPES, role) || !Object.hasOwn(ENEMY_COLORS, magic) ||
      (role === 'mistico') !== (magic === 'mistico')) {
    throw Error('Combinación enemiga inválida');
  }
  const [label, , range] = ENEMY_ARCHETYPES[role];
  let name = label;
  if (role !== 'mistico') {
    const proper = role === 'zahori' || ['conjurador', 'evocador', 'aruspice'].includes(magic);
    name += ' ' + (proper ? classes[magic].name : classes[magic].name.toLowerCase());
  }
  return { archetype: role, enemyClass: magic, name, range, mobility50: role === 'duelista' ? 3 : 2 };
}

export function generate52(e, level, rules, random = Math.random) {
  initializeStats(e, level, random);
  equipment52(e, rules, random);
  const spare = e.strength - rules.strengthUsed(e);
  if (spare > 0) {
    e.gear.medallion56 = spare;
    e.versatility53 += spare;
  }
  e.hp = e.max += Math.floor(e.versatility53 / 3);
  e.mobility50 += Math.floor(e.versatility53 / 4);
  e.stats58 = true;
  e.dmg += Math.floor(e.versatility53 / 3) + e.melee53;
}

export function assignEnemies50(enemies, stage, level, classes, rules, random = Math.random) {
  const take = list => list.splice(Math.floor(random() * list.length), 1)[0];
  const melee = [...MELEE_ROLES], far = [...RANGED_ROLES];
  const magic = Object.keys(ENEMY_COLORS).filter(k => k !== 'mistico');
  const roles = [take(melee), stage === 3 ? 'hostigador' : take(far)];
  const pool = [...melee, ...far.filter(k => !roles.includes(k)), 'auxiliar', 'mistico'];
  // Sortear la reserva completa incluso si el encuentro usa solo dos enemigos.
  while (pool.length) roles.push(take(pool));
  if (enemies.length === 2 && stage !== 3 && random() < 0.4) roles[1] = roles[2];
  enemies.forEach((e, i) => {
    const role = roles[i], boss = e.aberration === false ? e.name : '';
    const cls = role === 'mistico' ? 'mistico' : pick52(magic, random);
    Object.assign(e, profile50(role, cls, classes));
    if (boss) e.name = boss + ' · ' + e.name;
    generate52(e, level, rules, random);
  });
}
