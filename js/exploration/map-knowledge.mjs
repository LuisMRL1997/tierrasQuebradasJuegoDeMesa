// Qué puede figurar en el plano: solo lo que el grupo ya conoce de los escenarios visitados. Puro.
// Los encuentros, los contenedores y lo oculto sin descubrir nunca salen por sí mismos.
import { QUESTS } from '../data/quests.mjs';
import { REGIONS } from '../data/regions/index.mjs';
import { triggerOf } from './region-encounters.mjs';
import { questReady } from './quest-progress.mjs';
import { available, pass, visible } from './story.mjs';

const SERVICES = { merchant: 'merchant', rest: 'rest' };

// Escenarios que se pueden consultar: los visitados de la región en la que se está.
export function knownScenarios(state, current) {
  const region = REGIONS.find(item => Object.values(item.subzones).includes(current));
  if (!region) return [current];
  return Object.values(region.subzones).filter(id => id === current || state.visited.includes(id));
}

// De quién encargó algo se acuerda el diario aunque el grupo esté ya en otra región.
export function journalScenarios(state, current) {
  const visited = REGIONS.flatMap(region => Object.values(region.subzones)).filter(id => state.visited.includes(id));
  return [...new Set([...knownScenarios(state, current), ...visited])];
}

const place = (kind, item, label, extra = {}) => ({ kind, id: item.id, x: item.x, z: item.z, label, ...extra });

// Comerciantes, encargos pendientes de escuchar, lugares de descanso y accesos de un escenario visitado.
export function mapPlaces(state, map) {
  const people = map.npcs.flatMap(npc => {
    const talk = map.interactions.find(item => item.id === npc.interaction);
    if (!talk || !available(state, map, talk)) return [];
    const quests = Object.entries(QUESTS)
      .filter(([, quest]) => quest.giver.map === map.id && quest.giver.npc === npc.id);
    if (SERVICES[talk.kind]) return [place(SERVICES[talk.kind], npc, npc.name)];
    if (!quests.length) return [];
    const offer = quests.find(([id]) => !state.quests[id]);
    return [place('npc', npc, npc.name, offer ? { offer: offer[1].kind } : {})];
  });
  const rest = map.interactions
    .filter(item => item.kind === 'rest' && visible(state, map, item) && !map.npcs.some(npc => npc.interaction === item.id))
    .map(item => place('rest', item, item.title));
  // Comprobar un paso no lo abre: el estado devuelto se descarta.
  const accesses = map.transitions.map(item =>
    place('access', item, item.prompt, { locked: !item.target || !pass(state, map, item).allowed, target: item.target ?? null }));
  return [...people, ...rest, ...accesses];
}

const giverOf = (quest, maps) => {
  const map = maps.find(item => item.id === quest.giver.map);
  const npc = map?.npcs.find(item => item.id === quest.giver.npc);
  return npc ? [{ map: map.id, id: npc.id, x: npc.x, z: npc.z, label: npc.name }] : [];
};

function pending(state, quest, maps) {
  const { kind, ids } = quest.objective;
  return maps.flatMap(map => map.interactions
    .filter(item => {
      const key = kind === 'encounters' ? triggerOf(map, item) : item.id;
      return ids.includes(key) && !state[kind].includes(key) && visible(state, map, item);
    })
    .map(item => ({ map: map.id, id: item.id, x: item.x, z: item.z, label: item.title })));
}

function destination(quest, maps) {
  const map = maps.find(item => item.id === quest.destination?.map);
  const door = map?.transitions.find(item => item.id === quest.destination.transition);
  return door ? [{ map: map.id, id: door.id, x: door.x, z: door.z, label: door.prompt }] : [];
}

// Puntos a los que lleva una entrada del diario; vacío si todavía no se sabe dónde es.
export function objectiveTargets(state, entry, maps) {
  if (entry.status === 'done') return [];
  const quest = QUESTS[entry.id];
  const points = entry.status === 'available' || questReady(state, entry.id) ? giverOf(quest, maps)
    : quest.objective ? pending(state, quest, maps) : destination(quest, maps);
  return points.map(point => ({ ...point, quest: entry.id, main: entry.kind === 'main' }));
}

// Acceso de `current` por el que empieza el camino más corto, entre escenarios conocidos, hacia el objetivo.
export function routeDoor(maps, current, targets) {
  const wanted = new Set(targets.map(item => item.map));
  if (!wanted.size || wanted.has(current)) return null;
  const byId = new Map(maps.map(map => [map.id, map]));
  const queue = [[current, null]];
  const seen = new Set([current]);
  for (const [id, first] of queue) {
    for (const door of byId.get(id)?.transitions ?? []) {
      if (!door.target || seen.has(door.target) || !byId.has(door.target)) continue;
      const start = first ?? door;
      if (wanted.has(door.target)) return { id: start.id, x: start.x, z: start.z, label: start.prompt };
      seen.add(door.target);
      queue.push([door.target, start]);
    }
  }
  return null;
}
