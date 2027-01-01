// Paso de la exploración al combate en el mismo mapa y regreso a explorar.
import { MAPS } from '../data/maps.mjs';
import { cellToWorld, withRegion } from '../scenarios3d/battle-region.mjs';
import { createWalker } from '../scenarios3d/collision.mjs';
import { enemyCount } from '../systems/combat-encounter.mjs';
import { meets } from './conditions.mjs';
import { planDeployment } from './deployment.mjs';
import { findEncounter, sideEncounter } from './region-encounters.mjs';
import { freeSpot } from './path.mjs';
import { beginCombat, endCombat, move } from './state.mjs';

const DEPLOY_SECONDS = 1.4;

// Todo lo que puede fallar se comprueba aquí, antes de cambiar el estado o la escena.
export function prepareEncounter(map, state, id, party = []) {
  const definition = findEncounter(map, id);
  if (!definition) throw new Error('El escenario no define este encuentro.');
  if (state.encounters.includes(id)) throw new Error('Este encuentro ya está superado.');
  if (!meets(state, definition.requires)) throw new Error('Todavía no se cumplen las condiciones del encuentro.');
  const area = withRegion(map, definition.region);
  const participants = state.participants.filter(item => item.connected)
    .map(({ id: ref, x, z }) => ({ ref, x, z }));
  const encounter = definition.side ? sideEncounter(definition, party) : null;
  const plan = planDeployment(area, participants,
    encounter?.roster.length ?? enemyCount(MAPS[definition.stage], participants.length));
  const scenario = definition.region ? `${map.id}@${definition.region}` : map.id;
  return { definition, area, participants, plan, scenario, encounter };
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

// Tras vencer, cada superviviente queda donde terminó en el tablero; sin ese dato, donde estaba.
export function settle(map, definition, state, result) {
  const next = endCombat(state, result?.won ?? false);
  if (!result?.won || !result.units) return next;
  const area = withRegion(map, definition.region);
  const region = { cell: 1, ...area.combat.region };
  const walker = createWalker(area);
  const taken = [];
  return state.participants.reduce((current, { id }, index) => {
    const unit = result.units[index];
    if (!unit) return current;
    const spot = freeSpot(area, walker, cellToWorld(region, unit.x, unit.y), taken);
    if (unit.hp > 0) taken.push(spot);
    return move(current, id, spot);
  }, next);
}

// check(definition) devuelve null, { done, message } o { message } antes de tocar nada.
// fight({...}) termina cuando se cierra el combate; outcome() lee su desenlace de la campaña.
// party(): fichas de la campaña, para escalar los encuentros de región.
export function createEncounterRunner({ check, fight, outcome, party: heroes = () => [] }) {
  return async ({ id, map, state, party, overlay, events, commit, resume = false }) => {
    const definition = findEncounter(map, id);
    if (!definition) throw new Error('El escenario no define este encuentro.');
    let fighting = state;
    let request;
    if (resume) {
      // Puede haberse resuelto ya (recarga tras el último golpe o desde el refugio).
      const result = outcome();
      if (!result?.pending) return { state: settle(map, definition, state, result) };
      const area = withRegion(map, definition.region);
      const scenario = definition.region ? `${map.id}@${definition.region}` : map.id;
      request = { definition, area, scenario, participants: [] };
    } else {
      const block = check(definition);
      if (block?.done && !state.encounters.includes(id)) {
        return { state: { ...state, encounters: [...state.encounters, id] }, message: block.message };
      }
      if (block) throw new Error(block.message);
      request = prepareEncounter(map, state, id, heroes());
      const { plan } = request;
      fighting = beginCombat(state, id, plan.participants);
      // Se anota antes de luchar: si la página se cierra, se recuerda a dónde volver.
      commit(fighting);
      overlay.showGrid(map, plan);
      events.emit('combatStart', { scenario: map.id, encounter: id });
      await animate(DEPLOY_SECONDS, progress => {
        for (const { ref, cell, returnTo } of plan.participants) {
          party.glide(map, ref, returnTo, cellToWorld(plan.region, cell.column, cell.row), progress);
        }
      });
    }
    let result = null;
    let message;
    try {
      await fight({ ...request, exploration: fighting, resume });
      result = outcome();
    } catch (error) {
      result = outcome();
      if (!result?.pending) throw error;
      message = `El combate sigue pendiente. Recarga la página para reintentarlo. ${error.message}`;
    } finally {
      events.emit('combatEnd', { scenario: map.id, encounter: id, won: result?.won ?? false });
    }
    if (result?.pending) return { state: { ...fighting, combat: result.combat ?? fighting.combat }, message };
    return { state: settle(map, definition, fighting, result) };
  };
}
