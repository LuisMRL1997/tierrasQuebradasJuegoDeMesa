import { objectBox, terrainAt } from '../collision.mjs';

export const isSewer = map => ['cazal-sewers', 'alcantarillado'].includes(map?.id);
export const sewerAtmosphere = { effects: ['fog'], fogColor: '#121c19', fogNear: 36, fogFar: 57 };
export const sewerEffectsEnabled = level => level !== 'off';

export function sewerWater(map) {
  return map.objects.filter(({ type }) => type === 'canal_aguas' || type === 'charco').map(object => {
    const { size: [width, , depth], angle } = objectBox(map, object);
    const { x, z } = object;
    const elevation = terrainAt(map, x, z).elevation + (object.y ?? 0);
    return { x, z, width, depth, angle, elevation, canal: object.type === 'canal_aguas' };
  });
}

export function channelCutouts(water) {
  return water.filter(zone => zone.canal).map(zone => {
    const c = Math.abs(Math.cos(zone.angle));
    const s = Math.abs(Math.sin(zone.angle));
    return { ...zone, width: zone.width * c + zone.depth * s, depth: zone.width * s + zone.depth * c };
  });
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
