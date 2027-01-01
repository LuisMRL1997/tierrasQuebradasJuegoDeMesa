import { TACHION_CAPACITY } from '../data/classes/arcanista/abilities.mjs';
import { BARBARIAN_IRA_CAPACITY } from '../data/classes/barbaro/rules.mjs';

export function combatResources(actor, state, queries = {}) {
  if (!actor) return [];
  const allies = state?.fam ?? [];
  const enemies = state?.enemies ?? [];
  switch (actor.cls) {
    case 'arcanista':
      return [`Taquiones ${actor.acTachions ?? 0}/${TACHION_CAPACITY}`, `Incrustaciones ${queries.inlays?.(actor) ?? 0}`];
    case 'evocador':
      return [`Resonancia ${actor.evInnate ?? 0}`, `Entumecimiento ${queries.evNumb?.(actor) ?? 0}/5`,
        `Cristales incrustados ${enemies.reduce((count, unit) => count + (unit.hp > 0 && unit.evCrystal?.owner === actor.id ? unit.evCrystal.count : 0), 0)}`,
        actor.evShield || actor.evArmor ? 'Escudo o refuerzo activo' : 'Sin escudo de Éter'];
    case 'aruspice':
      return [`Sufrimiento ${actor.burnPain ?? 0}`, actor.wolf ? 'Lobo' : actor.tiger ? 'Tigre' : actor.bear ? 'Oso' : 'Sin transformación',
        allies.some(unit => unit.owner === actor.id && unit.herbal && unit.hp > 0) ? 'Herbal activo' : 'Sin Herbal',
        actor.renew?.length || actor.rejuv?.length ? 'Sanación sostenida' : 'Sin sanación sostenida',
        actor.radGrass ? 'Campo de hierba activo' : 'Sin campo de hierba'];
    case 'conjurador':
      return [`Familiares ${allies.filter(unit => unit.owner === actor.id && unit.hp > 0).length}`,
        ...(queries.specializations?.(actor) ?? [])];
    case 'barbaro':
      return [`Ira ${actor.baIraPoints ?? 0}/${BARBARIAN_IRA_CAPACITY}`,
        actor.baFrenzyState ? `Frenesí · ${actor.baFrenzyState.turns} turnos` : 'Sin Frenesí'];
    case 'encantador':
      return [actor.auraSpent ? 'Aura agotada' : 'Aura disponible', `Sobremarcha ${actor.drive46 ?? 0}/3`,
        actor.weapon32 || actor.armor32 || actor.empower ? 'Potenciación activa' : 'Sin potenciación',
        actor.enShoulder || actor.enRepair || actor.suit37 ? 'Dispositivo activo' : 'Sin dispositivo equipado'];
    case 'mistico':
      return [actor.copyAlly ? 'Vínculo activo' : 'Sin Vínculo', actor.copyEnemy ? 'Imitación activa' : 'Sin Imitación',
        ...(queries.borrowed?.(actor) ?? [])];
    default:
      return [];
  }
}
