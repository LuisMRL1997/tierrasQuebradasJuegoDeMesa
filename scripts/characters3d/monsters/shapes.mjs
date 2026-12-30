import { smoothNormals } from "../mesh-builder.mjs";

const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const scale = (a, k) => a.map(v => v * k);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => scale(a, 1 / (Math.hypot(...a) || 1));

const surface = (material, positions, indices) => ({ material, positions, indices, normals: smoothNormals(positions, indices) });

// Tubo facetado a lo largo de puntos [x, y, z, radio].
export function tube(material, points, sides = 6) {
  const positions = [];
  const indices = [];
  points.forEach(([x, y, z, radius], ring) => {
    const [px, py, pz] = points[Math.max(0, ring - 1)];
    const [nx, ny, nz] = points[Math.min(points.length - 1, ring + 1)];
    const axis = unit([nx - px, ny - py, nz - pz]);
    const u = unit(cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const v = cross(axis, u);
    for (let side = 0; side < sides; side++) {
      const angle = 2 * Math.PI * side / sides;
      positions.push(...add([x, y, z], add(scale(u, Math.cos(angle) * radius), scale(v, Math.sin(angle) * radius))));
      if (ring) {
        const low = (ring - 1) * sides + side;
        const next = (ring - 1) * sides + (side + 1) % sides;
        indices.push(low, next, low + sides, next, next + sides, low + sides);
      }
    }
  });
  for (const [ring, flip] of [[0, true], [points.length - 1, false]]) {
    const center = positions.length / 3;
    positions.push(...points[ring].slice(0, 3));
    for (let side = 0; side < sides; side++) {
      const a = ring * sides + side;
      const b = ring * sides + (side + 1) % sides;
      indices.push(center, ...(flip ? [b, a] : [a, b]));
    }
  }
  return surface(material, positions, indices);
}

export const rod = (material, from, to, radius, endRadius = radius, sides = 6) =>
  tube(material, [[...from, radius], [...to, endRadius]], sides);

export const spike = (material, from, to, radius) => rod(material, from, to, radius, radius * 0.06, 5);

export function ball(material, center, [rx, ry = rx, rz = rx], sides = 8) {
  const rings = 5;
  const positions = [center[0], center[1] - ry, center[2]];
  const indices = [];
  for (let ring = 1; ring < rings; ring++) {
    const lat = Math.PI * ring / rings - Math.PI / 2;
    for (let side = 0; side < sides; side++) {
      const lon = 2 * Math.PI * side / sides;
      positions.push(...add(center, [Math.cos(lat) * Math.cos(lon) * rx, Math.sin(lat) * ry, Math.cos(lat) * Math.sin(lon) * rz]));
    }
  }
  const top = positions.length / 3;
  positions.push(center[0], center[1] + ry, center[2]);
  const at = (ring, side) => 1 + ring * sides + side % sides;
  for (let side = 0; side < sides; side++) {
    indices.push(0, at(0, side), at(0, side + 1));
    indices.push(top, at(rings - 2, side + 1), at(rings - 2, side));
    for (let ring = 0; ring < rings - 2; ring++) {
      indices.push(at(ring, side), at(ring + 1, side), at(ring, side + 1),
        at(ring, side + 1), at(ring + 1, side), at(ring + 1, side + 1));
    }
  }
  return surface(material, positions, indices);
}

export function box(material, [x, y, z], [w, h, d]) {
  const positions = [];
  const indices = [];
  const half = [w / 2, h / 2, d / 2];
  for (let axis = 0; axis < 3; axis++) {
    for (const sign of [-1, 1]) {
      const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
      const start = positions.length / 3;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const point = [x, y, z];
        point[axis] += sign * half[axis];
        point[u] += a * half[u];
        point[v] += b * half[v];
        positions.push(...point);
      }
      const faces = sign > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      indices.push(...faces.map(index => start + index));
    }
  }
  return surface(material, positions, indices);
}

// Lámina de dos caras para membranas.
export function sheet(material, points) {
  const positions = [...points.flat(), ...points.flat()];
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) {
    indices.push(0, i, i + 1, points.length, points.length + i + 1, points.length + i);
  }
  return surface(material, positions, indices);
}

export const pair = make => [make(1, "l"), make(-1, "r")];
export { add, sub };
