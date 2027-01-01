// Qué señales muestra un mapa según el progreso de la campaña. Puro.
import { QUESTS } from '../data/quests.mjs';
import { CAZAL_REGION } from '../data/regions/cazal.mjs';
import { containerType, searchedFlag } from './region-encounters.mjs';
import { questReady } from './quest-progress.mjs';
import { available } from './story.mjs';

export const INDICATORS = Object.freeze(['ready', 'available', 'progress', 'talk']);

export function npcIndicator(state, map, npc) {
  const interaction = map.interactions.find(item => item.id === npc.interaction);
  if (!interaction || !available(state, map, interaction)) return null;
  const signals = Object.entries(QUESTS)
    .filter(([, quest]) => quest.giver.map === map.id && quest.giver.npc === npc.id)
    .map(([id, quest]) => {
      if (questReady(state, id)) return 'ready';
      if (!state.quests[id]) return quest.kind === 'main' ? 'available' : 'talk';
      return state.quests[id] === 'accepted' ? 'progress' : 'talk';
    });
  return INDICATORS.find(kind => signals.includes(kind)) ?? 'talk';
}

export const npcIndicators = (state, map) => map.npcs
  .map(npc => ({ id: npc.id, x: npc.x, z: npc.z, kind: npcIndicator(state, map, npc) }))
  .filter(entry => entry.kind);

export const trashBags = (state, map) => map.interactions
  .filter(item => state.quests[CAZAL_REGION.trash.quest] === 'accepted'
    && CAZAL_REGION.trash.interactions.includes(item.id) && available(state, map, item))
  .map(item => ({ id: item.id, x: item.x, z: item.z, kind: 'bag' }));

const searched = (state, map) => map.interactions
  .filter(item => !item.hidden && containerType(map.id, item.id) && state.flags.includes(searchedFlag(item.id)))
  .map(item => ({ id: item.id, x: item.x, z: item.z, kind: 'searched' }));

// Avisos de los jugadores que señalan algo en este escenario.
const pings = (state, map) => Object.entries(state.pings ?? {})
  .filter(([, ping]) => ping.scenario === map.id)
  .map(([id, ping]) => ({ id: `ping-${id}-${ping.count}`, x: ping.x, z: ping.z, kind: 'ping' }));

export const mapSigns = (state, map) =>
  [...npcIndicators(state, map), ...trashBags(state, map), ...searched(state, map), ...pings(state, map)];
