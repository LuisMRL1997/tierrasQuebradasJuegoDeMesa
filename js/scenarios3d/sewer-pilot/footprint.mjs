import { objectBox } from '../collision.mjs';
import { dryGround } from '../cazal-pilot/water-layout.mjs';

// Cazal no tiene módulos de suelo: el perímetro del decorado sigue las plantas de sus muros.
const cazalRooms = [
  [-22, -16, 12, 18], [-20, -8, -4, 8],
  [-18, -2, 8, 12], [-2, 2, -8, 22], [2, 10, 8, 12], [10, 14, 2, 12],
  [10, 22, -2, 2], [-12, -2, -18, -14], [-6, -2, -14, -12],
  [-6, 6, -12, -8], [6, 8, -10, -8], [6, 20, -24, -10]
];

export function footprintBox({ x, z, width, depth, angle }) {
  const c = Math.abs(Math.cos(angle));
  const s = Math.abs(Math.sin(angle));
  return { x, z, width: width * c + depth * s, depth: width * s + depth * c };
}

export function sewerFloor(map, cells) {
  const rooms = map.id === 'cazal-sewers' ? cazalRooms : map.id === 'alcantarillado' ? map.objects
    .filter(object => object.type === 'suelo')
    .map(object => {
      const { size: [w, , d], angle } = objectBox(map, object);
      const { x, z, width, depth } = footprintBox({ x: object.x, z: object.z, width: w, depth: d, angle });
      return [x - width / 2, x + width / 2, z - depth / 2, z + depth / 2];
    }) : [];
  const interior = cells.flatMap(cell => rooms.flatMap(([left, right, near, far]) => {
    const a = Math.max(left, cell.x - cell.width / 2);
    const b = Math.min(right, cell.x + cell.width / 2);
    const c = Math.max(near, cell.z - cell.depth / 2);
    const d = Math.min(far, cell.z + cell.depth / 2);
    return b - a > 1e-8 && d - c > 1e-8
      ? [{ ...cell, x: (a + b) / 2, z: (c + d) / 2, width: b - a, depth: d - c }] : [];
  }));
  if (map.id !== 'alcantarillado') return interior;
  const modules = rooms.map(([left, right, near, far]) => ({
    x: (left + right) / 2, z: (near + far) / 2, width: right - left, depth: far - near
  }));
  // Los módulos delimitan el acabado, no el paso: la Red permite rodear sus muros.
  const apron = dryGround(cells, modules).map(cell => ({ ...cell, exterior: true }));
  return [...interior, ...apron];
}
