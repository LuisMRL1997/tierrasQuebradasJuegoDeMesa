import { objectBox, terrainAt } from '../collision.mjs';
import { footprintBox } from './footprint.mjs';

export const isSewer = map => ['cazal-sewers', 'alcantarillado'].includes(map?.id);
export const sewerAtmosphere = { effects: ['fog'], fogColor: '#121c19', fogNear: 36, fogFar: 57 };
const fullEffects = { speed: 1, water: 5, vapor: 2, droplets: 2, flies: 7 };
const reducedEffects = { speed: 0.35, water: 2, vapor: 1, droplets: 0, flies: 0 };
const noEffects = { speed: 0, water: 0, vapor: 0, droplets: 0, flies: 0 };

export function sewerEffectProfile(level) {
  if (level === 'off') return noEffects;
  if (level === 'reduced') return reducedEffects;
  return fullEffects;
}
export const waterDepth = 0.26;

export function sewerWater(map) {
  return map.objects.filter(({ type }) => type === 'canal_aguas' || type === 'charco').map(object => {
    const { size: [width, , depth], angle } = objectBox(map, object);
    const { x, z } = object;
    const elevation = terrainAt(map, x, z).elevation + (object.y ?? 0);
    return { x, z, width, depth, angle, elevation, canal: object.type === 'canal_aguas' };
  });
}

export function sewerGrates(map) {
  return map.objects.filter(({ type }) => type === 'rejilla_paso').map(object => {
    const { size: [width, height, depth], angle } = objectBox(map, object);
    const elevation = terrainAt(map, object.x, object.z).elevation + (object.y ?? 0);
    return { x: object.x, z: object.z, width, height, depth, angle, elevation };
  });
}

export function channelCutouts(water) {
  return water.filter(zone => zone.canal).map(zone => ({ ...zone, ...footprintBox(zone) }));
}

export function corridorSide(map, wall, width) {
  const horizontal = Math.abs(Math.cos((wall.rotation ?? 0) * Math.PI / 180)) > 0.9;
  const across = horizontal ? 'z' : 'x';
  const along = horizontal ? 'x' : 'z';
  const opposite = map.objects.find(candidate => {
    if (candidate === wall || candidate.type !== 'muro') return false;
    const delta = Math.abs(candidate[across] - wall[across]);
    if (delta < 3.5 || delta > 4.1 || Math.abs(candidate[along] - wall[along]) >= width / 2) return false;
    return Math.abs(Math.cos(((candidate.rotation ?? 0) - (wall.rotation ?? 0)) * Math.PI / 180)) > 0.9;
  });
  const angle = (wall.rotation ?? 0) * Math.PI / 180;
  return opposite ? Math.sign((opposite.x - wall.x) * Math.sin(angle) + (opposite.z - wall.z) * Math.cos(angle)) : 0;
}
