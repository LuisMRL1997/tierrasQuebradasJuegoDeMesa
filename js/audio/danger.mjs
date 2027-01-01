import { resolveMiniature } from '../data/miniatures.mjs';
import { ENCOUNTERS } from '../data/encounter-scaling.mjs';
import { REGION_FOES } from '../data/region-foes.mjs';

const bossKinds = new Set(Object.values(ENCOUNTERS).filter(encounter => encounter.profile === 'boss')
  .flatMap(encounter => encounter.base));
const bossNames = new Set([...bossKinds].map(kind => REGION_FOES[kind].name));

export function isCombatBoss(unit) {
  return bossKinds.has(unit.foeKind) || bossNames.has(unit.name) ||
    resolveMiniature(unit, { isEnemy: true })?.category === 'boss';
}

export function combatDanger({ party = [], enemies = [] }, previous = false, observed = new Map()) {
  const alive = unit => unit.hp > 0;
  const standing = party.filter(alive).length;
  const hostile = enemies.filter(alive);
  const health = party.reduce((sum, unit) => {
    const maximum = Math.max(unit.maxHp ?? unit.max ?? 0, observed.get(unit.id) ?? 0, unit.hp);
    observed.set(unit.id, maximum);
    return sum + (alive(unit) && maximum > 0 ? Math.min(1, unit.hp / maximum) : 0);
  }, 0) / Math.max(1, party.length);
  const pressure = Math.max(0, (hostile.length - standing) / Math.max(1, party.length));
  const danger = party.length ? Math.min(1, .62 * (1 - health) + .26 * pressure
    + .3 * (1 - standing / party.length)) : 0;
  const boss = enemies.some(isCombatBoss);
  const threshold = previous ? .24 : .36;
  return { boss, difficult: danger >= threshold, intensity: Math.min(1, Math.max(0, (danger - .24) / .62)) };
}
