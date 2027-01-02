import { AC_TACHION_COST } from '../data/classes/arcanista/abilities.mjs';
import { findMovePath } from './combat-geometry.mjs';
import { potentialHealing, radiantHealPower } from './combat-healing.mjs';
import { arcaneActionCost } from './arcane-rules.mjs';
import { enemyActionRestriction } from './combat-targeting.mjs';

export function createCombatPreview(actor, context) {
  const { queries, at, valid, skillDef, state, towPath38 } = context;
  const restriction = key => enemyActionRestriction(actor, key, queries.normalThrow ?? context.normalThrow);
  function movementPath(range, cell) {
    const tow = towPath38(actor, cell.x, cell.y);
    if (tow) return tow;
    const reachable = queries.reachable(actor, range).find(({ x, y }) => x === cell.x && y === cell.y);
    return reachable?.path ?? findMovePath({ free: queries.free }, actor, range, cell);
  }
  return {
    action(key, tiles, disabled) {
      const ability = skillDef(actor, key);
      if (!ability) return {};
      const tachions = AC_TACHION_COST[key] ?? 0;
      const aura = queries.usesAura(actor) && queries.skillPool(actor).includes(key);
      const free = queries.quickFree(actor, key) || context.evBonus(actor, key);
      const arcaneActions = actor.cls === 'arcanista' && key.startsWith('ac') ? arcaneActionCost(actor, key) : null;
      const cost = [arcaneActions != null ? `${arcaneActions} acc.` : free ? 'Acc. adicional o gratuita' : '≥1 acc.', `${ability[3] || 0} FV base`,
        tachions && `${tachions} taq.`].filter(Boolean).join(' · ');
      const blocked = restriction(key);
      if (blocked && (disabled || !tiles.some(({ x, y }) => valid(actor, key, x, y)))) return { cost, reason: blocked };
      if ((context.isUlt(key) && actor.ultUsed) || actor.used?.[key] || actor.acCombat?.[key])
        return { cost, reason: disabled ? 'Habilidad ya utilizada' : '' };
      if (disabled && tachions > (actor.acTachions ?? 0)) return { cost, reason: `Taquiones insuficientes (${actor.acTachions ?? 0}/${tachions})` };
      if (disabled && aura && ability[3] > actor.fv && !actor.empower) return { cost, reason: `FV insuficiente (${actor.fv}/${ability[3]})` };
      if (disabled && aura && actor.auraSpent && !queries.free37(actor, key)) return { cost, reason: 'Aura agotada' };
      if (disabled && arcaneActions != null && actor.actions < arcaneActions)
        return { cost, reason: `Acciones insuficientes (${actor.actions}/${arcaneActions})` };
      if (disabled && !actor.actions && !free && arcaneActions == null)
        return { cost, reason: 'Sin acciones disponibles' };
      if (disabled) return { cost, reason: 'No disponible ahora' };
      if (!['enemy', 'ally'].includes(ability[1]) || tiles.some(({ x, y }) => valid(actor, key, x, y))) return { cost };
      const units = ability[1] === 'enemy' ? state.enemies : state.party;
      const candidates = units.filter(queries.alive);
      if (!candidates.length) return { cost, reason: ability[1] === 'enemy' ? 'No hay enemigos vivos' : 'No hay aliados vivos' };
      return { cost, reason: candidates.every(unit => queries.distance(actor, unit) > ability[2])
        ? 'Fuera de alcance' : 'Objetivo inválido' };
    },
    tile(key, x, y) {
      const ability = skillDef(actor, key);
      if (!ability) return {};
      const target = at(x, y);
      const cell = { x, y };
      const allowed = Boolean(valid(actor, key, x, y));
      const reason = allowed ? '' : restriction(key) || (queries.distance(actor, cell) > ability[2] ? 'Fuera de alcance' : 'Objetivo inválido');
      const area = allowed && key === 'shout' ? queries.coneEnemies(actor, x, y) : [];
      const destination = !allowed ? null : key === 'separate' ? queries.separationLanding(actor, target) :
        ['charge', 'intervene'].includes(key) ? queries.rushCell(actor, target, key) : null;
      const path = allowed && key === 'move' ? movementPath(ability[2], cell) : [];
      const baseDamage = allowed && key === 'hit' ? context.getStats(actor).directBase : null;
      const healing = allowed && key === 'heal' && target?.id.startsWith('p') ?
        potentialHealing(target, radiantHealPower(actor, queries.rank(actor, key) || 1, queries.hasTalent, queries.skill58),
          context.getStats, queries.normMax) : null;
      return { reason, area, destination, path, baseDamage, healing };
    }
  };
}
