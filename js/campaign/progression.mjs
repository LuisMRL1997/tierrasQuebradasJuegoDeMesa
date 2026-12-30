// Decisiones de progresión que esperan al jugador. Solo consulta: no bloquea nada.
import { unassignedLoot } from './spoils.mjs';

// rules: { hasPendingTalents(game), skillPoints(unit) }.
export function pendingDecisions(game, rules) {
  if (!game?.party) return [];
  const units = game.party.flatMap(unit => [
    unit.upgrade > 0 && `${unit.name}: ${unit.upgrade} atributo(s)`,
    rules.hasPendingTalents({ ...game, party: [unit] }) && `${unit.name}: talentos`,
    rules.skillPoints(unit) > 0 && `${unit.name}: habilidades`
  ]).filter(Boolean);
  if (game.traitChoices?.length) units.push('Rasgo de grupo');
  if (unassignedLoot(game).length) units.push('Botín sin repartir');
  return units;
}
