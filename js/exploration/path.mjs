// Rutas sobre el suelo libre (A* en una rejilla fina) y separación entre figuras. Sin Three.js.
import { PLAYER_RADIUS, terrainAt } from '../scenarios3d/collision.mjs';

const CELL = 0.4;
const STRIDE = 0.2;
const NUDGE = 0.005;
const NOOK = 0.2;
export const SPACING = 0.6;
const NEIGHBOURS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

const elevation = (map, point) => terrainAt(map, point.x, point.z).elevation;

// Recta sin un solo roce, comprobada en pasos más finos que los de la marcha: resbalar no cuenta.
export function clearLine(walker, from, to) {
  if (!walker.unobstructed(from, to)) return false;
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.03));
  const dx = (to.x - from.x) / steps;
  const dz = (to.z - from.z) / steps;
  let at = from;
  for (let step = 1; step <= steps; step++) {
    at = walker.move(at, dx, dz);
    if (Math.hypot(at.x - from.x - dx * step, at.z - from.z - dz * step) > 1e-6) return false;
  }
  return true;
}

// Sin nada alrededor del tramo corto no hace falta recorrerlo, que es lo caro.
function openLeg(walker, from, to) {
  const half = Math.hypot(to.x - from.x, to.z - from.z) / 2;
  return walker.free((from.x + to.x) / 2, (from.z + to.z) / 2, undefined, PLAYER_RADIUS + half)
    && walker.passableLine(from.x, from.z, to.x, to.z)
    || clearLine(walker, from, to);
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
  const open = walker.free(goal.x, goal.z);
  for (let visits = 0; queue.length && visits < limit; visits++) {
    const node = pop(queue);
    if (remaining(node.place) < remaining(closest.place)) closest = node;
    // Estar cerca no basta si el último tramo está tapado: hay que seguir rodeando.
    if (open && remaining(node.place) <= CELL * 2 && clearLine(walker, node.place, goal)) {
      closest = node;
      break;
    }
    if (!open && remaining(node.place) <= CELL) break;
    for (const [dx, dz] of NEIGHBOURS) {
      const column = node.column + dx;
      const row = node.row + dz;
      const place = point(column, row);
      const cost = node.cost + Math.hypot(dx, dz) * CELL;
      const key = `${column},${row}`;
      if (seen.get(key)?.cost <= cost || !walker.free(place.x, place.z)
        || !openLeg(walker, node.place, place)) continue;
      // En diagonal no se recortan esquinas.
      if (dx && dz && !(walker.free(point(column, node.row).x, point(column, node.row).z)
        && walker.free(point(node.column, row).x, point(node.column, row).z))) continue;
      const next = { column, row, cost, score: cost + remaining(place), place, parent: node };
      seen.set(key, next);
      queue.push(next);
    }
  }
  const route = [];
  for (let node = closest; node.parent; node = node.parent) route.unshift(node.place);
  const end = route.at(-1) ?? start;
  if (open && clearLine(walker, end, goal)) route.push({ x: goal.x, z: goal.z });
  return smooth(walker, start, route);
}

// Inundación que avanza como camina el jugador, resbalando: entra en huecos más estrechos que la rejilla.
// Junto al origen da pasos cortos, para poder salir de un rincón arrimado a las paredes.
function* flood(walker, start, goal) {
  const stride = place => Math.hypot(place.x - start.x, place.z - start.z) < NOOK ? NUDGE : STRIDE;
  const key = place => `${stride(place)}:${Math.round(place.x / stride(place))},${Math.round(place.z / stride(place))}`;
  const remaining = place => Math.hypot(place.x - goal.x, place.z - goal.z);
  const queue = [{ place: start, score: remaining(start) }];
  const seen = new Set([key(start)]);
  while (queue.length) {
    const { place } = pop(queue);
    if (remaining(place) <= STRIDE * 2) {
      const end = walker.move(place, goal.x - place.x, goal.z - place.z);
      if (remaining(end) < 0.05) return true;
    }
    const length = stride(place);
    for (const [dx, dz] of NEIGHBOURS) {
      const next = walker.move(place, dx * length, dz * length);
      if (seen.has(key(next))) continue;
      seen.add(key(next));
      queue.push({ place: next, score: remaining(next) });
    }
    yield;
  }
  return false;
}

// Avanza las búsquedas por turnos: la que sale de un rincón no espera a que la otra agote el mapa.
function anyArrives(searches) {
  while (searches.length) {
    for (const search of [...searches]) {
      const { done, value } = search.next();
      if (value) return true;
      if (done) searches.splice(searches.indexOf(search), 1);
    }
  }
  return false;
}

// ¿Se llega andando? Separa un destino libre pero cerrado de uno al que hay camino.
export function reachable(map, walker, from, goal) {
  const start = walker.free(from.x, from.z) ? from : walker.nearestFree(from.x, from.z) ?? from;
  const end = findPath(map, walker, start, goal).at(-1) ?? start;
  if (Math.hypot(end.x - goal.x, end.z - goal.z) < 0.05) return true;
  // El camino vale en los dos sentidos, y desde dentro de un hueco es fácil salir pero no acertar a entrar.
  // La vuelta desde la salida solo hace falta si es ella la que está arrimada: así un destino cerrado cuesta poco.
  if (!walker.free(goal.x, goal.z)) return false;
  const searches = [flood(walker, goal, start)];
  if (!walker.free(start.x, start.z, undefined, PLAYER_RADIUS + 0.05)) searches.push(flood(walker, start, goal));
  return anyArrives(searches);
}

// Desde cada giro salta al punto más lejano que se ve en línea recta.
function smooth(walker, start, route) {
  const result = [];
  let from = start;
  for (let i = 0; i < route.length; i++) {
    let next = route.length - 1;
    while (next > i && !clearLine(walker, from, route[next])) next--;
    i = next;
    result.push(route[i]);
    from = route[i];
  }
  return result;
}

// Da por alcanzados los puntos de la ruta. Hay que llegar a cada uno: soltarlo antes recorta la esquina.
export function advance(route, position) {
  while (route.length && Math.hypot(route[0].x - position.x, route[0].z - position.z) < 0.001) route.shift();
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

// Qué hacer al pulsar. Lo que ya está al alcance se usa sin andar, aunque su centro esté ocupado.
export function planWalk(map, walker, from, entries, point) {
  const target = targetAt(entries, point);
  const reached = Boolean(target)
    && Math.hypot(target.item.x - from.x, target.item.z - from.z) <= target.item.radius;
  return { target, reached, route: reached ? [] : findPath(map, walker, from, target ? target.item : point) };
}
