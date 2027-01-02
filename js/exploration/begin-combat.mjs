// Empieza un encuentro del escenario en el motor. Lo comparten la partida local y la del servidor.
import { MAPS } from '../data/maps.mjs';
import { enemyCount } from '../systems/combat-encounter.mjs';
import { encounterBlock, sideBlock } from './campaign.mjs';
import { planDeployment } from './deployment.mjs';

// Sigue las reglas de avance del refugio y deja el combate anotado en la campaña.
export function beginEncounterCombat(request, state, domain) {
  const { stage, map, participants, exploration, encounter } = request;
  if (participants.length !== state.party.length) throw new Error('El grupo explorador no coincide con el de combate.');
  // Los encuentros de región no pertenecen a un capítulo: no lo avanzan ni cambian la fase al ganar.
  const side = request.side ? { returnPhase: state.phase ?? 'camp' } : null;
  const block = side ? sideBlock(state) : encounterBlock(state, stage);
  if (block) throw new Error(block);
  // Tras una victoria se llega con lo que quedó. Antes de la primera victoria no hay desgaste que heredar.
  const fought = state.phase === 'victory' || !!state.campaignExperience || state.party.some(unit => unit.level > 1);
  const vitals = fought && (side || state.phase === 'victory') ? state.party.map(({ fv, armorDur }) => ({ fv, armorDur })) : null;
  if (!side && domain.campOperations.advanceMission(state, { allowPending: true }) !== 'encounter') {
    throw new Error('La campaña no puede avanzar.');
  }
  if (side) state.side = side;
  const plan = planDeployment(map, participants, encounter?.roster.length ?? enemyCount(MAPS[state.stage], participants.length));
  const goldBefore = state.gold;
  state.exploration = exploration;
  domain.newEncounter({
    walls: plan.obstacles,
    party: plan.participants.map(item => item.cell),
    enemies: plan.enemies,
    vitals,
    key: request.key,
    foe: request.foe,
    roster: encounter?.roster,
    reward: encounter?.reward
  });
  state.exploration = { ...exploration, combat: { ...exploration.combat, encounterId: state.encounterId, stage: state.stage, goldBefore, side: !!side } };
}
