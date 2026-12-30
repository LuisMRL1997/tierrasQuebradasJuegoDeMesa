// Paso de la exploración al combate en el mismo mapa y regreso al punto de partida.
import { MAPS } from '../data/maps.mjs';
import { cellToWorld, withRegion } from '../scenarios3d/battle-region.mjs';
import { enemyCount } from '../systems/combat-encounter.mjs';
import { meets } from './conditions.mjs';
import { planDeployment } from './deployment.mjs';
import { beginCombat, endCombat } from './state.mjs';

const DEPLOY_SECONDS = 1.4;

// Todo lo que puede fallar se comprueba aquí, antes de cambiar el estado o la escena.
export function prepareEncounter(map, state, id) {
  const definition = map.encounters.find(item => item.id === id);
  if (!definition) throw new Error('El escenario no define este encuentro.');
  if (state.encounters.includes(id)) throw new Error('Este encuentro ya está superado.');
  if (!meets(state, definition.requires)) throw new Error('Todavía no se cumplen las condiciones del encuentro.');
  const area = withRegion(map, definition.region);
  const participants = state.participants.filter(item => item.connected)
    .map(({ id: ref, x, z }) => ({ ref, x, z }));
  const plan = planDeployment(area, participants, enemyCount(MAPS[definition.stage], participants.length));
  const scenario = definition.region ? `${map.id}@${definition.region}` : map.id;
  return { definition, area, participants, plan, scenario };
}

function animate(seconds, frame) {
  return new Promise(resolve => {
    const began = performance.now();
    const tick = now => {
      const progress = Math.min(1, (now - began) / (seconds * 1000));
      frame(progress);
      if (progress < 1) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });
}

// fight({ definition, scenario, area, participants }) resuelve { won } cuando termina el combate.
export function createEncounterRunner(fight) {
  return async ({ id, map, state, party, overlay, events, commit }) => {
    const prepared = prepareEncounter(map, state, id);
    const { definition, plan } = prepared;
    const fighting = beginCombat(state, id, plan.participants);
    // Se anota antes de luchar: si la página se cierra, se recuerda a dónde volver.
    commit(fighting);
    overlay.showGrid(map, plan);
    events.emit('combatStart', { scenario: map.id, encounter: id });
    await animate(DEPLOY_SECONDS, progress => {
      for (const { ref, cell, returnTo } of plan.participants) {
        party.glide(map, ref, returnTo, cellToWorld(plan.region, cell.column, cell.row), progress);
      }
    });
    let won = false;
    try {
      ({ won } = await fight({ ...prepared, definition }));
    } finally {
      events.emit('combatEnd', { scenario: map.id, encounter: id, won });
    }
    return { state: endCombat(fighting, won) };
  };
}
