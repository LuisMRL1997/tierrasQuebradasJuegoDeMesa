import { objectBox, terrainAt } from '../collision.mjs';

export function waterZones(map) {
  const terrain = map.terrain.filter(zone => zone.type === 'water')
    .map(zone => ({ ...zone, elevation: zone.elevation ?? 0, canal: true }));
  const pools = map.objects.filter(object => object.type === 'water_pool').map(object => {
    const { size: [width, , depth] } = objectBox(map, object);
    const { x, z } = object;
    return { x, z, width, depth, elevation: terrainAt(map, x, z).elevation, canal: false };
  });
  return [...terrain, ...pools];
}

export function dryGround(cells, pools) {
  let dry = cells.filter(cell => cell.type !== 'water');
  for (const { x, z, width, depth } of pools) {
    const left = x - width / 2;
    const right = x + width / 2;
    const top = z - depth / 2;
    const bottom = z + depth / 2;
    dry = dry.flatMap(cell => {
      const a = cell.x - cell.width / 2;
      const b = cell.x + cell.width / 2;
      const c = cell.z - cell.depth / 2;
      const d = cell.z + cell.depth / 2;
      const low = Math.max(a, left);
      const high = Math.min(b, right);
      const near = Math.max(c, top);
      const far = Math.min(d, bottom);
      if (low >= high || near >= far) return [cell];
      return [[a, low, c, d], [high, b, c, d], [low, high, c, near], [low, high, far, d]]
        .filter(([l, r, t, b]) => r - l > 1e-8 && b - t > 1e-8)
        .map(([l, r, t, b]) => ({ ...cell, x: (l + r) / 2, z: (t + b) / 2, width: r - l, depth: b - t }));
    });
  }
  return dry;
}
