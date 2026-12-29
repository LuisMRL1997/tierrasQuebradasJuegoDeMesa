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
    for (const [localX, localZ, width, depth] of footprintOf(entry, base)) {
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

// Primer punto del suelo dibujado que toca un rayo descendente, sea una cara superior o un lateral.
export function surfacePoint(map, origin, direction) {
  if (direction.y >= 0) return null;
  const reach = level => (level - origin.y) / direction.y;
  const at = distance => ({ x: origin.x + direction.x * distance, z: origin.z + direction.z * distance });
  // Tramo del rayo comprendido entre los dos bordes de una casilla en un eje.
  const span = (axis, centre, length) => {
    if (!direction[axis]) return Math.abs(origin[axis] - centre) <= length / 2 ? [-Infinity, Infinity] : [Infinity, -Infinity];
    return [-1, 1].map(side => (centre + side * length / 2 - origin[axis]) / direction[axis]).sort((a, b) => a - b);
  };
  let best = null;
  for (const cell of groundCells(map)) {
    const top = reach(cell.elevation);
    const [nearX, farX] = span('x', cell.x, cell.width);
    const [nearZ, farZ] = span('z', cell.z, cell.depth);
    const near = Math.max(top, nearX, nearZ);
    const far = Math.min(reach(-0.2), farX, farZ);
    // Una casilla que contiene el origen no se ve desde dentro, así que tampoco intercepta.
    if (near > far || near <= 0) continue;
    // Un lateral se toca en el borde: el margen deja el punto dentro de su casilla.
    if (!best || near < best.near) best = { near, point: near > top ? near + 1e-6 : near };
  }
  return at(best ? best.point : reach(0));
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

  function free(x, z, fromElevation, radius = PLAYER_RADIUS) {
    if (Math.abs(x) > halfW - radius || Math.abs(z) > halfD - radius) return false;
    const ground = terrainAt(map, x, z);
    if (ground.type === 'water') return false;
    if (fromElevation !== undefined && Math.abs(ground.elevation - fromElevation) > MAX_STEP) return false;
    return !solids.some(box => hits(box, x, z, radius));
  }

  // Avanza en pasos cortos y prueba cada eje por separado para deslizarse junto a las paredes.
  function move(position, dx, dz) {
    let { x, z } = position;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1));
    for (let step = 0; step < steps; step++) {
      const elevation = terrainAt(map, x, z).elevation;
      if (free(x + dx / steps, z, elevation)) x += dx / steps;
      if (free(x, z + dz / steps, terrainAt(map, x, z).elevation)) z += dz / steps;
    }
    return { x, z, y: terrainAt(map, x, z).elevation };
  }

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

  return { free, move, nearestFree, solids };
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
