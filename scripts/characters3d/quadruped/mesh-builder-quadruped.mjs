import { jointIndex } from "./skeleton-quadruped.mjs";

const subtract = (a, b) => a.map((value, axis) => value - b[axis]);
const cross = ([ax, ay, az], [bx, by, bz]) => [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
const unit = vector => {
  const length = Math.hypot(...vector);
  if (length < 1e-9) throw new RangeError("Vector degenerado en el perfil de cuadrúpedo.");
  return vector.map(value => value / length);
};

export function loft(material, rings, { sides = 10, faceMaterial = () => material, flat = false, levelRings = false, indices = jointIndex } = {}) {
  const positions = [];
  const joints = [];
  const weights = [];
  const faces = [];
  const centers = rings.map(ring => ring.slice(0, 3));
  function vertex(point, binding) {
    const [first, second = first, share = 0] = typeof binding === "string" ? [binding] : binding;
    if (!Object.hasOwn(indices, first) || !Object.hasOwn(indices, second) || !(share >= 0 && share <= 1)) {
      throw new TypeError("Influencia de articulación no válida.");
    }
    positions.push(point);
    joints.push([indices[first], indices[second], 0, 0]);
    weights.push([1 - share, share, 0, 0]);
  }

  for (const [row, [, , , width, depth, binding]] of rings.entries()) {
    const tangent = levelRings ? unit(subtract(centers.at(-1), centers[0])) :
      unit(subtract(centers[Math.min(row + 1, rings.length - 1)], centers[Math.max(row - 1, 0)]));
    const horizontal = Math.abs(tangent[0]) > 0.87 ? [0, 0, 1] : [1, 0, 0];
    const v = unit(cross(tangent, horizontal));
    const u = cross(v, tangent);
    for (let side = 0; side < sides; side++) {
      const angle = 2 * Math.PI * side / sides;
      vertex(centers[row].map((value, axis) =>
        value + width * Math.cos(angle) * u[axis] + depth * Math.sin(angle) * v[axis]), binding);
      if (row > 0) {
        const a = (row - 1) * sides + side;
        const b = (row - 1) * sides + (side + 1) % sides;
        const slot = faceMaterial(row - 1, angle + Math.PI / sides);
        faces.push([slot, a, b, a + sides], [slot, b, b + sides, a + sides]);
      }
    }
  }
  for (const row of [0, rings.length - 1]) {
    const center = positions.length;
    vertex(centers[row], rings[row][5]);
    for (let side = 0; side < sides; side++) {
      const a = row * sides + side;
      const b = row * sides + (side + 1) % sides;
      faces.push(row === 0 ? [material, center, b, a] : [material, center, a, b]);
    }
  }

  const sums = positions.map(() => [0, 0, 0]);
  const faceNormals = faces.map(([, a, b, c]) => {
    const normal = cross(subtract(positions[b], positions[a]), subtract(positions[c], positions[a]));
    for (const index of [a, b, c]) {
      for (let axis = 0; axis < 3; axis++) sums[index][axis] += normal[axis];
    }
    return unit(normal);
  });
  const smooth = flat ? null : sums.map(unit);
  const primitives = new Map();
  for (const [[slot, ...corners], face] of faces.map((entry, index) => [entry, index])) {
    if (!primitives.has(slot)) {
      primitives.set(slot, { material: slot, positions: [], normals: [], joints: [], weights: [], indices: [], vertices: new Map() });
    }
    const primitive = primitives.get(slot);
    for (const [corner, index] of corners.entries()) {
      const key = flat ? 3 * face + corner : index;
      if (!primitive.vertices.has(key)) {
        primitive.vertices.set(key, primitive.positions.length / 3);
        primitive.positions.push(...positions[index]);
        primitive.normals.push(...(flat ? faceNormals[face] : smooth[index]));
        primitive.joints.push(...joints[index]);
        primitive.weights.push(...weights[index]);
      }
      primitive.indices.push(primitive.vertices.get(key));
    }
  }
  return Array.from(primitives.values(), ({ vertices, ...primitive }) => primitive);
}

export function mergeSurfaces(surfaces) {
  const bySlot = new Map();
  for (const surface of surfaces.flat()) {
    if (!bySlot.has(surface.material)) {
      bySlot.set(surface.material, { material: surface.material, positions: [], normals: [], joints: [], weights: [], indices: [] });
    }
    const target = bySlot.get(surface.material);
    const offset = target.positions.length / 3;
    target.indices.push(...surface.indices.map(index => offset + index));
    for (const field of ["positions", "normals", "joints", "weights"]) target[field].push(...surface[field]);
  }
  return [...bySlot.values()];
}
