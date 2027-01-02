// Zonas de encuentro y contenedores que la región declara sobre sus mapas. No avanzan capítulos.
import { CAZAL_REGION } from '../data/regions/cazal.mjs';
import { buildEncounter } from '../systems/encounter-scaling.mjs';

export function regionZone(mapId, id) {
  return CAZAL_REGION.encounters.find(zone => zone.map === mapId && zone.interaction === id) ?? null;
}

// El encuentro superado se anota con el identificador de su zona.
export const triggerOf = (map, item) => item.encounter ?? (regionZone(map.id, item.id) ? item.id : null);

export function findEncounter(map, id) {
  const chapter = map.encounters.find(item => item.id === id);
  if (chapter) return chapter;
  const zone = regionZone(map.id, id);
  return zone ? { id, region: zone.region, side: zone.encounter } : null;
}

export const sideEncounter = (definition, party) => buildEncounter(definition.side, party);

export function containerType(mapId, id) {
  const { containers } = CAZAL_REGION;
  if (containers.map === mapId && containers.interactions.includes(id)) return containers.type;
  return CAZAL_REGION.stashes.find(stash => stash.map === mapId && stash.interaction === id)?.type ?? null;
}

export const containerKey = (mapId, id) => `${mapId}/${id}`;
export const searchedFlag = id => `registrado-${id}`;

export const isRegionExit = (mapId, transitionId) =>
  CAZAL_REGION.exit.map === mapId && CAZAL_REGION.exit.transition === transitionId;
export const EXIT_FLAG = `region-${CAZAL_REGION.id}-superada`;
export const EXIT_TEXT = 'Este pasaje lleva al siguiente barrio de Cazal. La búsqueda de Choco continuará allí cuando el sector esté disponible.';

export function merchantStock(mapId, id) {
  return mapId === CAZAL_REGION.subzones.city ? CAZAL_REGION.merchants.find(item => item.npc === id) ?? null : null;
}

// Lo que salta solo al acercarse: las zonas de la región (los jefes se retan a propósito) y los acechos.
export function springs(map, item) {
  const zone = regionZone(map.id, item.id);
  return item.kind === 'encounter' && (zone ? !zone.boss : !!(item.hidden && item.encounter));
}

// Si un puesto especializado vende ese producto; sin puesto es un comerciante general.
export function stocks(stall, { kind, key }) {
  if (!stall) return true;
  if (stall.sells === 'throwables') return kind === 'bag';
  if (stall.sells === 'relics') return kind === 'relic';
  return kind === 'item' && stall.stock.includes(key);
}
