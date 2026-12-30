// Geometría pura de colisiones, elevaciones, interacciones y ocultación. No depende de Three.js.
import { catalog, footprintOf } from './catalog/index.mjs';

export const PLAYER_RADIUS = 0.22;
const MAX_STEP = 0.35;

export function resolveEntry(map, type) {
  return Object.hasOwn(catalog, type) ? catalog[type] : map.models[type];
}

export function objectBox(map, object) {
  const entry = resolveEntry(map, object.type);
  const scale = object.scale ?? 1;
  const size = (object.size ?? entry.size).map(value => value * scale);
  return { entry, size, angle: (object.rotation ?? 0) * Math.PI / 180 };
}

// Cada colisionador es un rectángulo orientado: centro, semiejes y giro.
export function colliders(map) {
  const result = [];
  for (const object of map.objects) {
    const { entry, angle } = objectBox(map, object);
    if (!(object.solid ?? entry.solid ?? true) || (object.y ?? 0) >= 1.1) continue;
    const scale = object.scale ?? 1;
    const base = (object.size ?? entry.size);
    for (const [localX, localZ, width, depth] of footprintOf(entry, base, object.options)) {
      result.push({
        x: object.x + (Math.cos(angle) * localX + Math.sin(angle) * localZ) * scale,
        z: object.z + (-Math.sin(angle) * localX + Math.cos(angle) * localZ) * scale,
        halfW: width * scale / 2, halfD: depth * scale / 2, angle, id: object.id
      });
    }
  }
  for (const npc of map.npcs) result.push({ x: npc.x, z: npc.z, halfW: 0.14, halfD: 0.14, angle: 0, id: npc.id });
  for (const rect of map.colliders) {
    result.push({ x: rect.x, z: rect.z, halfW: rect.width / 2, halfD: rect.depth / 2, angle: 0, id: rect.id });
  }
  return result;
}

export function hits(box, x, z, radius) {
  const dx = x - box.x;
  const dz = z - box.z;
  const cos = Math.cos(box.angle);
  const sin = Math.sin(box.angle);
  const localX = cos * dx - sin * dz;
  const localZ = sin * dx + cos * dz;
  const nearX = Math.max(-box.halfW, Math.min(box.halfW, localX));
  const nearZ = Math.max(-box.halfD, Math.min(box.halfD, localZ));
  return Math.hypot(localX - nearX, localZ - nearZ) < radius;
}

// ¿Pasa el tramo a menos de radius de la caja? Exacto: un muestreo puede saltarse el pico de una esquina.
function sweeps(box, from, to, radius) {
  const cos = Math.cos(box.angle);
  const sin = Math.sin(box.angle);
  const local = ({ x, z }) => [cos * (x - box.x) - sin * (z - box.z), sin * (x - box.x) + cos * (z - box.z)];
  const a = local(from);
  const b = local(to);
  const half = [box.halfW, box.halfD];
  const delta = [b[0] - a[0], b[1] - a[1]];
  let near = 0;
  let far = 1;
  for (let axis = 0; axis < 2; axis++) {
    if (delta[axis]) {
      const first = (-half[axis] - a[axis]) / delta[axis];
      const second = (half[axis] - a[axis]) / delta[axis];
      near = Math.max(near, Math.min(first, second));
      far = Math.min(far, Math.max(first, second));
    } else if (Math.abs(a[axis]) > half[axis]) far = -1;
  }
  if (near <= far || hits(box, from.x, from.z, radius) || hits(box, to.x, to.z, radius)) return true;
  // Si no la cruza ni empieza o acaba junto a ella, lo más cercano es una de sus esquinas.
  const length = delta[0] ** 2 + delta[1] ** 2;
  return length > 0 && [[-1, -1], [-1, 1], [1, -1], [1, 1]].some(([sideX, sideZ]) => {
    const x = sideX * half[0];
    const z = sideZ * half[1];
    const along = Math.max(0, Math.min(1, ((x - a[0]) * delta[0] + (z - a[1]) * delta[1]) / length));
    return Math.hypot(a[0] + delta[0] * along - x, a[1] + delta[1] * along - z) < radius;
  });
}

// El último terreno declarado en un punto es el que manda.
export function terrainAt(map, x, z) {
  const rect = map.terrain[terrainIndexAt(map, x, z)];
  return rect ? { type: rect.type, elevation: rect.elevation ?? 0 } : { type: map.ground, elevation: 0 };
}

// Índice del terreno pintado que manda en un punto, o -1 si solo está el suelo base.
export function terrainIndexAt(map, x, z) {
  // Lo que sobresale del mapa no se dibuja ni se puede elegir.
  if (Math.abs(x) > map.size.width / 2 || Math.abs(z) > map.size.depth / 2) return -1;
  return map.terrain.findLastIndex(rect => Math.abs(x - rect.x) <= rect.width / 2
    && Math.abs(z - rect.z) <= rect.depth / 2);
}

// Tramo [desde, hasta] del rayo que sobrevuela un rectángulo; vacío si desde >= hasta.
function footprintSpan(origin, direction, rect, from, to) {
  for (const [axis, length] of [['x', rect.width], ['z', rect.depth]]) {
    const offset = rect[axis] - origin[axis];
    if (direction[axis]) {
      const first = (offset - length / 2) / direction[axis];
      const second = (offset + length / 2) / direction[axis];
      from = Math.max(from, Math.min(first, second));
      to = Math.min(to, Math.max(first, second));
    } else if (Math.abs(offset) > length / 2) to = from;
  }
  return [from, to];
}

// La casilla que contiene el origen no se ve desde dentro: devuelve dónde sale el rayo de ella.
function exitOfEnclosingCell(map, origin, direction) {
  const half = { x: map.size.width / 2, z: map.size.depth / 2 };
  if (Math.abs(origin.x) > half.x || Math.abs(origin.z) > half.z) return 0;
  if (origin.y > terrainAt(map, origin.x, origin.z).elevation) return 0;
  const tile = axis => {
    const low = Math.floor(origin[axis] + half[axis]) - half[axis];
    return [low, Math.min(low + 1, half[axis])];
  };
  const bounds = { x: tile('x'), z: tile('z') };
  const overlaps = (rect, axis, length) => rect[axis] - length / 2 < bounds[axis][1]
    && rect[axis] + length / 2 > bounds[axis][0];
  const lines = { x: [...bounds.x], z: [...bounds.z] };
  for (const rect of map.terrain) {
    if (!overlaps(rect, 'x', rect.width) || !overlaps(rect, 'z', rect.depth)) continue;
    lines.x.push(rect.x - rect.width / 2, rect.x + rect.width / 2);
    lines.z.push(rect.z - rect.depth / 2, rect.z + rect.depth / 2);
  }
  return Math.min(...['x', 'z'].flatMap(axis => lines[axis]
    .map(line => (line - origin[axis]) / direction[axis]).filter(distance => distance > 0)));
}

// Primer punto del suelo dibujado que toca un rayo descendente, sea una cara superior o un lateral.
// Solo recorre las zonas pintadas: se llama en cada movimiento del puntero.
export function surfacePoint(map, origin, direction) {
  if (direction.y >= 0) return null;
  const reach = level => (level - origin.y) / direction.y;
  const at = distance => ({ x: origin.x + direction.x * distance, z: origin.z + direction.z * distance });
  const board = { x: 0, z: 0, width: map.size.width, depth: map.size.depth };
  const [from, to] = footprintSpan(origin, direction, board,
    exitOfEnclosingCell(map, origin, direction), reach(-0.2));
  const covered = [];
  let best = Infinity;
  let side = false;
  // De la última zona a la primera y al final el suelo base: cada una solo asoma donde no la tapan.
  for (let index = map.terrain.length - 1; index >= -1; index--) {
    const rect = map.terrain[index] ?? board;
    const [start, end] = footprintSpan(origin, direction, rect, from, to);
    if (start >= end) continue;
    let visible = [[start, end]];
    for (const [low, high] of covered) {
      visible = visible.flatMap(([a, b]) => [[a, Math.min(b, low)], [Math.max(a, high), b]])
        .filter(([a, b]) => b - a > 1e-9);
    }
    covered.push([start, end]);
    const top = reach(rect.elevation ?? 0);
    for (const [a, b] of visible) {
      const entry = Math.max(a, top);
      if (entry <= b && entry < best) {
        best = entry;
        side = a > top;
      }
    }
  }
  // Un lateral se toca en el borde: el margen deja el punto dentro de su zona.
  if (best === Infinity) return at(reach(0));
  return at(side ? best + 1e-6 : best);
}

// Casillas de suelo a dibujar: cada unidad se parte por los bordes de terreno que la cruzan,
// para que lo visible coincida con lo que bloquea el paso.
export function groundCells(map) {
  const { width, depth } = map.size;
  const cells = [];
  const cuts = (low, high, edges) => [...new Set([low, high, ...edges.filter(edge => edge > low && edge < high)])]
    .sort((a, b) => a - b);
  for (let row = 0; row < Math.ceil(depth); row++) {
    const top = row - depth / 2;
    const bottom = Math.min(row + 1, depth) - depth / 2;
    for (let column = 0; column < Math.ceil(width); column++) {
      const left = column - width / 2;
      const right = Math.min(column + 1, width) - width / 2;
      const near = map.terrain.filter(rect => Math.abs(rect.x - (left + right) / 2) < (rect.width + right - left) / 2
        && Math.abs(rect.z - (top + bottom) / 2) < (rect.depth + bottom - top) / 2);
      const xs = cuts(left, right, near.flatMap(rect => [rect.x - rect.width / 2, rect.x + rect.width / 2]));
      const zs = cuts(top, bottom, near.flatMap(rect => [rect.z - rect.depth / 2, rect.z + rect.depth / 2]));
      for (let i = 1; i < xs.length; i++) {
        for (let j = 1; j < zs.length; j++) {
          const x = (xs[i - 1] + xs[i]) / 2;
          const z = (zs[j - 1] + zs[j]) / 2;
          cells.push({ x, z, width: xs[i] - xs[i - 1], depth: zs[j] - zs[j - 1], ...terrainAt(map, x, z) });
        }
      }
    }
  }
  return cells;
}

export function createWalker(map) {
  const solids = colliders(map);
  const halfW = map.size.width / 2;
  const halfD = map.size.depth / 2;

  // Ni agua ni un desnivel que no se pueda subir o bajar.
  function passable(x, z, fromElevation) {
    const ground = terrainAt(map, x, z);
    return ground.type !== 'water'
      && (fromElevation === undefined || Math.abs(ground.elevation - fromElevation) <= MAX_STEP);
  }

  // Recorre el tramo de borde en borde del terreno: así no se salta ni la punta de una zona.
  function passableLine(x, z, toX, toZ) {
    const dx = toX - x;
    const dz = toZ - z;
    const crossings = [];
    for (const rect of map.terrain) {
      for (const side of [-0.5, 0.5]) {
        const edgeX = rect.x + side * rect.width;
        const edgeZ = rect.z + side * rect.depth;
        const alongX = (edgeX - x) / dx;
        const alongZ = (edgeZ - z) / dz;
        if (alongX > 0 && alongX < 1) crossings.push({ along: alongX, x: edgeX, z: z + dz * alongX });
        if (alongZ > 0 && alongZ < 1) crossings.push({ along: alongZ, x: x + dx * alongZ, z: edgeZ });
      }
    }
    let previous = 0;
    const samples = [];
    for (const point of crossings.sort((a, b) => a.along - b.along)) {
      const middle = (previous + point.along) / 2;
      // Dos bordes cortados a la vez son una esquina: entre ellos no hay suelo que pisar.
      if (point.along - previous > 1e-9) samples.push({ x: x + dx * middle, z: z + dz * middle });
      samples.push({ ...point, touch: true });
      previous = point.along;
    }
    const last = (previous + 1) / 2;
    samples.push({ x: x + dx * last, z: z + dz * last }, { x: toX, z: toZ });
    // Cada desnivel se mide contra el tramo anterior, no contra el de partida: dos peldaños se suben.
    let level = terrainAt(map, x, z).elevation;
    return samples.every(sample => {
      // Rozar un punto moja si es agua, pero ni sirve de peldaño ni cuenta como desnivel.
      if (sample.touch) return passable(sample.x, sample.z);
      if (!passable(sample.x, sample.z, level)) return false;
      level = terrainAt(map, sample.x, sample.z).elevation;
      return true;
    });
  }

  function free(x, z, fromElevation, radius = PLAYER_RADIUS) {
    if (Math.abs(x) > halfW - radius || Math.abs(z) > halfD - radius) return false;
    return passable(x, z, fromElevation) && !solids.some(box => hits(box, x, z, radius));
  }

  // Avanza en pasos cortos y prueba cada eje por separado para deslizarse junto a las paredes.
  function move(position, dx, dz) {
    let { x, z } = position;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1));
    for (let step = 0; step < steps; step++) {
      const nx = x + dx / steps;
      const nz = z + dz / steps;
      // Primero en línea recta: probar un eje y luego otro se sale de ella y roza esquinas que no toca.
      if (free(nx, nz) && passableLine(x, z, nx, nz)) {
        x = nx;
        z = nz;
        continue;
      }
      if (free(nx, z) && passableLine(x, z, nx, z)) x = nx;
      if (free(x, nz) && passableLine(x, z, x, nz)) z = nz;
    }
    return { x, z, y: terrainAt(map, x, z).elevation };
  }

  // Ningún bulto roza la recta. El terreno no cuenta.
  const unobstructed = (from, to) => !solids.some(box => sweeps(box, from, to, PLAYER_RADIUS));

  // El punto libre más cercano, buscando en anillos; null si no hay ninguno.
  function nearestFree(x, z, fromElevation) {
    if (free(x, z, fromElevation)) return { x, z };
    for (let ring = 0.25; ring <= Math.max(map.size.width, map.size.depth); ring += 0.25) {
      for (let turn = 0; turn < 24; turn++) {
        const angle = turn * Math.PI / 12;
        const point = { x: x + Math.cos(angle) * ring, z: z + Math.sin(angle) * ring };
        if (free(point.x, point.z, fromElevation)) return point;
      }
    }
    return null;
  }

  return { free, move, nearestFree, passableLine, unobstructed, solids };
}

export function nearestTrigger(map, { x, z }) {
  const candidates = [
    ...map.interactions.map(item => ({ kind: 'interaction', item })),
    ...map.transitions.map(item => ({ kind: 'transition', item }))
  ].map(entry => ({ ...entry, distance: Math.hypot(entry.item.x - x, entry.item.z - z) }))
    .filter(entry => entry.distance <= entry.item.radius);
  return candidates.sort((a, b) => a.distance - b.distance)[0] ?? null;
}

// ¿Cruza el segmento la caja alineada con los ejes? Sirve para atenuar lo que tapa al personaje.
export function segmentHitsBox(from, to, min, max) {
  let near = 0;
  let far = 1;
  for (let axis = 0; axis < 3; axis++) {
    const delta = to[axis] - from[axis];
    if (Math.abs(delta) < 1e-9) {
      if (from[axis] < min[axis] || from[axis] > max[axis]) return false;
      continue;
    }
    const first = (min[axis] - from[axis]) / delta;
    const second = (max[axis] - from[axis]) / delta;
    near = Math.max(near, Math.min(first, second));
    far = Math.min(far, Math.max(first, second));
    if (near > far) return false;
  }
  return true;
}

// Proyección de una zona de combate a casillas libres, preparada para la integración táctica posterior.
export function tacticalGrid(map, zone) {
  const walker = createWalker(map);
  const cells = [];
  for (let row = 0; row < Math.floor(zone.depth); row++) {
    for (let column = 0; column < Math.floor(zone.width); column++) {
      const x = zone.x - zone.width / 2 + column + 0.5;
      const z = zone.z - zone.depth / 2 + row + 0.5;
      cells.push({ column, row, x, z, walkable: walker.free(x, z, undefined, 0.3) });
    }
  }
  return cells;
}
