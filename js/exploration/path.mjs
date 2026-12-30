// Rutas sobre el suelo libre (A* en una rejilla fina) y separación entre figuras. Sin Three.js.
import { terrainAt } from '../scenarios3d/collision.mjs';

const CELL = 0.4;
export const SPACING = 0.6;
const NEIGHBOURS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

const elevation = (map, point) => terrainAt(map, point.x, point.z).elevation;

export function clearLine(walker, from, to) {
  const moved = walker.move(from, to.x - from.x, to.z - from.z);
  return Math.hypot(moved.x - to.x, moved.z - to.z) < 0.05;
}

function pop(queue) {
  let best = 0;
  for (let i = 1; i < queue.length; i++) if (queue[i].score < queue[best].score) best = i;
  return queue.splice(best, 1)[0];
}

// Devuelve los puntos a recorrer hasta el destino (o el punto alcanzable más cercano a él).
export function findPath(map, walker, from, goal) {
  const start = { x: from.x, z: from.z };
  if (walker.free(goal.x, goal.z) && clearLine(walker, start, goal)) return [{ x: goal.x, z: goal.z }];
  const point = (column, row) => ({ x: start.x + column * CELL, z: start.z + row * CELL });
  const remaining = place => Math.hypot(place.x - goal.x, place.z - goal.z);
  const first = { column: 0, row: 0, cost: 0, score: remaining(start), place: start, parent: null };
  const seen = new Map([['0,0', first]]);
  const queue = [first];
  const limit = Math.ceil(map.size.width / CELL) * Math.ceil(map.size.depth / CELL);
  let closest = first;
  for (let visits = 0; queue.length && visits < limit; visits++) {
    const node = pop(queue);
    if (remaining(node.place) < remaining(closest.place)) closest = node;
    if (remaining(node.place) <= CELL) break;
    const level = elevation(map, node.place);
    for (const [dx, dz] of NEIGHBOURS) {
      const column = node.column + dx;
      const row = node.row + dz;
      const place = point(column, row);
      const cost = node.cost + Math.hypot(dx, dz) * CELL;
      const key = `${column},${row}`;
      if (seen.get(key)?.cost <= cost || !walker.free(place.x, place.z, level)) continue;
      // En diagonal no se recortan esquinas.
      if (dx && dz && !(walker.free(point(column, node.row).x, point(column, node.row).z, level)
        && walker.free(point(node.column, row).x, point(node.column, row).z, level))) continue;
      const next = { column, row, cost, score: cost + remaining(place), place, parent: node };
      seen.set(key, next);
      queue.push(next);
    }
  }
  const route = [];
  for (let node = closest; node.parent; node = node.parent) route.unshift(node.place);
  const end = route.at(-1) ?? start;
  if (walker.free(goal.x, goal.z) && clearLine(walker, end, goal)) route.push({ x: goal.x, z: goal.z });
  return smooth(walker, start, route);
}

// Salta los puntos intermedios que se ven en línea recta.
function smooth(walker, start, route) {
  const result = [];
  let from = start;
  for (let i = 0; i < route.length; i++) {
    if (i + 1 < route.length && clearLine(walker, from, route[i + 1])) continue;
    result.push(route[i]);
    from = route[i];
  }
  return result;
}

// Hueco libre junto a un punto, sin pisar a nadie ni cambiar de altura si es posible.
export function freeSpot(map, walker, wanted, taken) {
  const level = elevation(map, wanted);
  const open = (place, height) => walker.free(place.x, place.z, height)
    && taken.every(other => Math.hypot(other.x - place.x, other.z - place.z) >= SPACING);
  for (const height of [level, undefined]) {
    for (let ring = 0; ring <= 8; ring++) {
      for (let turn = 0; turn < (ring ? 16 : 1); turn++) {
        const angle = turn * Math.PI / 8;
        const place = { x: wanted.x + Math.cos(angle) * ring * 0.35, z: wanted.z + Math.sin(angle) * ring * 0.35 };
        if (open(place, height)) return place;
      }
    }
  }
  return walker.nearestFree(wanted.x, wanted.z) ?? { x: wanted.x, z: wanted.z };
}

// Objeto, acceso o persona que se ha señalado al pulsar cerca de él.
export function targetAt(entries, point) {
  const gap = ({ item }) => Math.hypot(item.x - point.x, item.z - point.z);
  return entries.filter(entry => gap(entry) <= Math.min(entry.item.radius, 0.9))
    .sort((a, b) => gap(a) - gap(b))[0] ?? null;
}
