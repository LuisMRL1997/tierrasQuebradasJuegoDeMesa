// Empieza un encuentro del escenario en el motor. Lo comparten la partida local y la del servidor.
import { MAPS } from '../data/maps.mjs';
import { enemyCount } from '../systems/combat-encounter.mjs';
import { encounterBlock } from './campaign.mjs';
import { planDeployment } from './deployment.mjs';

// Sigue las reglas de avance del refugio y deja el combate anotado en la campaña.
export function beginEncounterCombat(request, state, domain) {
  const { stage, map, participants, exploration, encounter } = request;
  if (participants.length !== state.party.length) throw new Error('El grupo explorador no coincide con el de combate.');
  const block = encounterBlock(state, stage);
  if (block) throw new Error(block);
  // Tras una victoria se llega con lo que quedó.
  const vitals = state.phase === 'victory' ? state.party.map(({ fv, armorDur }) => ({ fv, armorDur })) : null;
  if (domain.campOperations.advanceMission(state, { allowPending: true }) !== 'encounter') throw new Error('La campaña no puede avanzar.');
  const plan = planDeployment(map, participants, encounter?.roster.length ?? enemyCount(MAPS[stage], participants.length));
  const goldBefore = state.gold;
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
  state.exploration = { ...exploration, combat: { ...exploration.combat, encounterId: state.encounterId, stage, goldBefore } };
}
