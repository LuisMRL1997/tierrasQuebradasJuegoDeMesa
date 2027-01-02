import { CAZAL_REGION } from '../data/regions/cazal.mjs';
import { QUESTS } from '../data/quests.mjs';
import { createState, parseState } from '../exploration/state.mjs';
import { discover, nearest, pass } from '../exploration/story.mjs';
import { triggerOf } from '../exploration/region-encounters.mjs';
import { revealNearby } from '../exploration/spatial-discovery.mjs';

export const CAZAL_START = 'cazal-streets';
export const CAZAL_PROLOGUE = 'alveric-office';
const maps = new Set([...Object.values(CAZAL_REGION.subzones), 'alveric-office']);

export function validCampaign(state) {
  if (!state || !maps.has(state.scenario) || state.controlled !== 'hero'
      || state.participants?.length !== 1 || state.participants[0]?.id !== 'hero' || state.combat !== null) return false;
  if (!state.quests || Array.isArray(state.quests) || typeof state.quests !== 'object'
      || !Object.entries(state.quests).every(([id, status]) => Object.hasOwn(QUESTS, id)
        && ['accepted', 'done'].includes(status))) return false;
  try {
    parseState(JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function createCampaign(name) {
  return createState(CAZAL_PROLOGUE, [{ id: 'hero', name }]);
}

export function surveyCampaign(state, map, position) {
  return revealNearby(discover(state, map, position).state, map, position);
}

export function nearbyAction(state, map, position) {
  return nearest(state, { ...map, interactions: map.interactions.filter(item => !triggerOf(map, item)) }, position);
}

export async function crossPortal(state, map, portal, loadMap) {
  if (!maps.has(portal.target)) return { text: portal.lockedText ?? 'Este acceso aún no está disponible.' };
  const access = pass(state, map, portal);
  if (!access.allowed) return { text: portal.lockedText ?? 'El paso está cerrado por ahora.' };
  const next = await loadMap(portal.target);
  const spawn = next.spawns.find(point => point.id === portal.spawn);
  if (!spawn) throw new Error('No se encontró la entrada del destino.');
  const visited = [...new Set([...state.visited, map.id, next.id])];
  return { state: { ...access.state, scenario: next.id, visited }, spawn };
}
