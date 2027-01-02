import { blockingFootprint } from '../scenarios3d/catalog/index.mjs';
import { createWalker, objectBox, terrainAt } from '../scenarios3d/collision.mjs';

export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const along = (from, direction, length) => ({ x: from.x + direction.x * length, z: from.z + direction.z * length });

export function direction(x, z) {
  const length = Math.hypot(x, z);
  return Number.isFinite(length) && length > 0 ? { x: x / length, z: z / length } : null;
}

export function circleImpact(from, aim, range, center, radius) {
  const x = center.x - from.x;
  const z = center.z - from.z;
  const projection = x * aim.x + z * aim.z;
  const depth = radius * radius - (x * x + z * z - projection * projection);
  if (depth < 0 || projection + Math.sqrt(depth) < 0) return Infinity;
  const hit = Math.max(0, projection - Math.sqrt(depth));
  return hit <= range ? hit : Infinity;
}

function boxImpact(from, aim, range, box, margin) {
  const c = Math.cos(box.angle);
  const s = Math.sin(box.angle);
  const x = from.x - box.x;
  const z = from.z - box.z;
  let low = 0;
  let high = range;
  for (const [origin, delta, half] of [
    [c * x - s * z, c * aim.x - s * aim.z, box.halfW + margin],
    [s * x + c * z, s * aim.x + c * aim.z, box.halfD + margin]
  ]) {
    if (Math.abs(delta) < 1e-9) {
      if (Math.abs(origin) > half) return Infinity;
      continue;
    }
    const a = (-half - origin) / delta;
    const b = (half - origin) / delta;
    low = Math.max(low, Math.min(a, b));
    high = Math.min(high, Math.max(a, b));
    if (low > high) return Infinity;
  }
  return low;
}

export function createSpace(map) {
  const walker = createWalker(map);
  const objects = new Set(map.objects.map(object => object.id));
  const shotBoxes = walker.solids.filter(box => !objects.has(box.id));
  for (const object of map.objects) {
    const { entry, size, angle } = objectBox(map, object);
    if (!(object.solid ?? entry.solid ?? true)) continue;
    const scale = object.scale ?? 1;
    const bottom = (object.y ?? 0) + terrainAt(map, object.x, object.z).elevation;
    for (const [x, z, width, depth] of blockingFootprint(entry, object)) {
      shotBoxes.push({ x: object.x + (Math.cos(angle) * x + Math.sin(angle) * z) * scale,
        z: object.z + (-Math.sin(angle) * x + Math.cos(angle) * z) * scale,
        halfW: width * scale / 2, halfD: depth * scale / 2, angle, bottom, top: bottom + size[1] });
    }
  }
  const terrainEdges = map.terrain.map(rect => ({ x: rect.x, z: rect.z,
    halfW: rect.width / 2, halfD: rect.depth / 2, angle: 0 }));
  const walls = (from, aim, range, margin = 0, barriers = []) => {
    let nearest = Infinity;
    for (const box of walker.solids) nearest = Math.min(nearest, boxImpact(from, aim, range, box, margin));
    for (const box of barriers) nearest = Math.min(nearest, boxImpact(from, aim, range, box, margin));
    return nearest;
  };
  return {
    ground: point => terrainAt(map, point.x, point.z).elevation,
    free: walker.free,
    nearestFree: walker.nearestFree,
    walls,
    shotWall(from, aim, range, margin = 0, barriers = []) {
      const height = from.y + 0.55;
      let nearest = Infinity;
      for (const box of shotBoxes) {
        if (height + margin >= (box.bottom ?? -Infinity) && height - margin <= (box.top ?? Infinity)) {
          nearest = Math.min(nearest, boxImpact(from, aim, range, box, margin));
        }
      }
      for (const box of barriers) {
        if (height + margin >= box.y && height - margin <= box.y + 0.95) {
          nearest = Math.min(nearest, boxImpact(from, aim, range, box, margin));
        }
      }
      const end = along(from, aim, range);
      const reverse = { x: -aim.x, z: -aim.z };
      const edges = [0, range];
      for (const rect of terrainEdges) {
        const entry = boxImpact(from, aim, range, rect, 0);
        if (entry !== Infinity) edges.push(entry, range - boxImpact(end, reverse, range, rect, 0));
      }
      edges.sort((a, b) => a - b);
      for (let index = 1; index < edges.length && edges[index - 1] < nearest; index++) {
        if (edges[index] <= edges[index - 1]) continue;
        const spot = along(from, aim, (edges[index] + edges[index - 1]) / 2);
        if (terrainAt(map, spot.x, spot.z).elevation >= height - margin) return edges[index - 1];
      }
      return nearest;
    },
    move(unit, x, z, others, barriers = []) {
      const next = walker.move(unit, x, z);
      if (barriers.some(box => distance(next, box) < box.halfW + unit.radius)
          || others.some(other => other !== unit && other.hp > 0 &&
            distance(other, next) < other.radius + unit.radius && distance(other, next) < distance(other, unit))) return;
      Object.assign(unit, next);
    },
    dash(unit, aim, range, others, barriers = []) {
      let limit = Math.min(range, walls(unit, aim, range, unit.radius, barriers));
      for (const other of others) {
        if (other !== unit && other.hp > 0) limit = Math.min(limit, circleImpact(unit, aim, range, other, unit.radius + other.radius));
      }
      let last = unit;
      const count = Math.ceil(limit / 0.08);
      for (let step = 1; step <= count; step++) {
        const point = along(unit, aim, Math.max(0, limit * step / count - 0.015));
        if (!walker.free(point.x, point.z) || !walker.passableLine(last.x, last.z, point.x, point.z)) break;
        last = point;
      }
      Object.assign(unit, last);
      unit.y = terrainAt(map, unit.x, unit.z).elevation;
    }
  };
}
