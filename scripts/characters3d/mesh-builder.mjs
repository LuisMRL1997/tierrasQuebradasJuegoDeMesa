import { jointIndex } from "./skeleton-humanoid.mjs";

function smoothNormals(positions, indices) {
  const sums = Array(positions.length).fill(0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map(index => index * 3);
    const u = positions.slice(b, b + 3).map((value, axis) => value - positions[a + axis]);
    const v = positions.slice(c, c + 3).map((value, axis) => value - positions[a + axis]);
    const cross = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    for (const index of [a, b, c]) {
      for (let axis = 0; axis < 3; axis++) sums[index + axis] += cross[axis];
    }
  }
  for (let i = 0; i < sums.length; i += 3) {
    const length = Math.hypot(sums[i], sums[i + 1], sums[i + 2]);
    if (length === 0) throw new RangeError("La superficie tiene un vértice degenerado.");
    for (let axis = 0; axis < 3; axis++) sums[i + axis] /= length;
  }
  return sums;
}

export function loft(material, rings, { sides = 10, shape, cap = [true, true] } = {}) {
  if (rings.length < 2 || !Number.isInteger(sides) || sides < 3) {
    throw new TypeError("Una superficie necesita al menos dos anillos y tres lados.");
  }
  const positions = [];
  const joints = [];
  const weights = [];
  const indices = [];
  function vertex(point, binding) {
    const [first, second = first, share = 0] = binding;
    if (!Object.hasOwn(jointIndex, first) || !Object.hasOwn(jointIndex, second) ||
        !Number.isFinite(share) || share < 0 || share > 1) {
      throw new TypeError("Influencia de articulación no válida.");
    }
    positions.push(...point);
    if (share === 1 || first === second || share === 0) {
      joints.push(jointIndex[share === 1 ? second : first], 0, 0, 0);
      weights.push(1, 0, 0, 0);
    } else {
      joints.push(jointIndex[first], jointIndex[second], 0, 0);
      weights.push(1 - share, share, 0, 0);
    }
  }

  for (const [ring, [y, x, z, width, depth, binding]] of rings.entries()) {
    for (let side = 0; side < sides; side++) {
      const angle = 2 * Math.PI * side / sides;
      const [px, pz, lift = 0] = shape?.(Math.cos(angle), Math.sin(angle), ring, angle) ?? [Math.cos(angle), Math.sin(angle)];
      vertex([x + px * width, y + lift, z + pz * depth], binding);
      if (ring > 0) {
        const low = (ring - 1) * sides + side;
        const next = (ring - 1) * sides + (side + 1) % sides;
        indices.push(low, low + sides, next, next, low + sides, next + sides);
      }
    }
  }
  for (const [end, enabled] of cap.entries()) {
    if (!enabled) continue;
    const ring = end === 0 ? 0 : rings.length - 1;
    const [y, x, z, , , binding] = rings[ring];
    const center = positions.length / 3;
    vertex([x, y, z], binding);
    for (let side = 0; side < sides; side++) {
      const a = ring * sides + side;
      const b = ring * sides + (side + 1) % sides;
      if (end === 0) indices.push(center, a, b);
      else indices.push(center, b, a);
    }
  }
  return { material, positions, normals: smoothNormals(positions, indices), joints, weights, indices };
}
