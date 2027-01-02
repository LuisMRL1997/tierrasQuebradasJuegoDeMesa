// Personalidades regionales: decisiones puras sobre objetivos y casillas ya validadas.
import { REGION_FOES } from '../data/region-foes.mjs';
import { armorIsBroken } from './snake-venom.mjs';
import { approachCell } from './enemy-turn-targets.mjs';

const PACK = new Set(['pack', 'packLeader']);
const GANG = new Set(['gang', 'opportunist', 'skirmisher', 'breaker', 'gangLeader']);
const RANGED = new Set(['skirmisher', 'gangLeader']);
const tacticOf = unit => REGION_FOES[unit?.foeKind]?.tactic ?? 'default';

function companions(enemy, enemies, alive, group) {
  return enemies.filter(unit => unit !== enemy && unit.id !== enemy.id && alive(unit) &&
    !unit.burrow && group.has(tacticOf(unit)));
}

// Calcula una vez por candidato; el selector común conserva provocación, alcance y desempate.
export function regionalTargetPreference(enemy, targets, { enemies, alive, distance, enemyRange }) {
  const tactic = tacticOf(enemy);
  if (tactic === 'default') return null;
  const group = PACK.has(tactic) ? PACK : GANG.has(tactic) ? GANG : null;
  const allies = group ? companions(enemy, enemies, alive, group) : [];
  const pressure = target => Math.min(3, allies.filter(unit => !unit.stun && distance(unit, target) <= enemyRange(unit)).length);
  const score = target => {
    switch (tactic) {
      case 'pack':
      case 'gang':
      case 'skirmisher':
        return -pressure(target);
      case 'packLeader':
        return -pressure(target) - Number(distance(enemy, target) <= enemyRange(enemy));
      case 'gangLeader':
        // A igual apoyo, el jefe elige al rival con menos PS actuales.
        return -pressure(target) + target.hp / (target.hp + 10);
      case 'venom':
        return armorIsBroken(target) && !target.snakeVenom ? -2 : 0;
      case 'opportunist':
        // Los navajeros prefieren presas que puedan derribar pronto, no las más fuertes.
        return target.hp + (target.armorDur > 0 ? target.armor || 0 : 0);
      case 'breaker':
        return target.armorDur > 0 ? -1 : 0;
      case 'territorial':
        return distance(enemy, target) <= enemyRange(enemy) ? -2 - Number(target.root > 0) : 0;
      default:
        return 0;
    }
  };
  const scores = new Map(targets.map(target => [target, score(target)]));
  return (_enemy, target) => scores.get(target) ?? 0;
}

export function wantsDistance(enemy, distanceToTarget, range) {
  return RANGED.has(tacticOf(enemy)) && range > 1 && distanceToTarget < 2;
}

export function regionalMoveCell(enemy, target, cells, { distance, free, range, enemies, alive, provoked }) {
  const current = distance(enemy, target);
  const fallback = () => current > range ? approachCell(enemy, target, cells, { distance, free, range }) : null;
  const tactic = tacticOf(enemy);
  if (provoked) return fallback();
  const steps = cell => cell.d ?? distance(enemy, cell);

  if (RANGED.has(tactic) && range > 1) {
    // No se retira más allá del alcance ni vuelve a moverse cuando ya tiene espacio suficiente.
    if (current >= 2 && current <= range) return null;
    const firing = cells.filter(cell => distance(cell, target) >= 2 && distance(cell, target) <= range);
    if (firing.length) return firing.sort((a, b) =>
      distance(b, target) - distance(a, target) || steps(a) - steps(b))[0];
  }
  if (PACK.has(tactic) && current > range) {
    const nearby = companions(enemy, enemies, alive, PACK).filter(unit => distance(unit, target) <= 1);
    const attackCells = cells.filter(cell => distance(cell, target) <= range);
    if (nearby.length && attackCells.length) {
      // Abrir un flanco: agruparse alrededor de la presa y no en la misma esquina.
      const separation = cell => Math.min(...nearby.map(unit => distance(cell, unit)));
      return attackCells.sort((a, b) => separation(b) - separation(a) || steps(a) - steps(b))[0];
    }
  }
  return fallback();
}
