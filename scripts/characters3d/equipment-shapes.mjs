import { loft } from "./mesh-builder.mjs";

export function profile(material, rows, { sides = 8, shape, cap, joint = "root" } = {}) {
  return loft(material, rows.map(([y, width, depth, x = 0, z = 0]) => [
    y, x, z, width, depth, [joint],
  ]), { sides, shape, cap });
}

export function block(material, [x, y, z], [width, height, depth], joint) {
  const bevel = Math.min(width, height, depth) * 0.18;
  const lower = y - height / 2;
  const upper = y + height / 2;
  const w = width / 2;
  const d = depth / 2;
  return profile(material, [
    [lower, w - bevel, d - bevel, x, z], [lower + bevel, w, d, x, z],
    [upper - bevel, w, d, x, z], [upper, w - bevel, d - bevel, x, z],
  ], { joint, shape: (a, b) => [Math.sign(a) * Math.abs(a) ** 0.38, Math.sign(b) * Math.abs(b) ** 0.38] });
}

function transform(part, rotate, origin = [0, 0, 0]) {
  const { positions, normals } = part;
  for (let i = 0; i < positions.length; i += 3) {
    const point = rotate(positions.slice(i, i + 3));
    const normal = rotate(normals.slice(i, i + 3));
    for (let axis = 0; axis < 3; axis++) {
      positions[i + axis] = point[axis] + origin[axis];
      normals[i + axis] = normal[axis];
    }
  }
  return part;
}

export const faceForward = parts => parts.map(part => transform(part, ([x, y, z]) => [x, -z, y]));

function cross([x, y, z], [a, b, c]) {
  return [y * c - z * b, z * a - x * c, x * b - y * a];
}

function unit(vector) {
  const length = Math.hypot(...vector);
  return vector.map(value => value / length);
}

export function rod(material, start, end, radius, { tip = radius, sides = 8, joint } = {}) {
  const delta = end.map((value, axis) => value - start[axis]);
  const yAxis = unit(delta);
  const xAxis = unit(cross(yAxis, Math.abs(yAxis[2]) > 0.85 ? [0, 1, 0] : [0, 0, 1]));
  const zAxis = cross(xAxis, yAxis);
  const part = profile(material, [[0, radius, radius], [Math.hypot(...delta), tip, tip]], { sides, joint });
  return transform(part, ([x, y, z]) => xAxis.map((value, axis) => x * value + y * yAxis[axis] + z * zAxis[axis]), start);
}

export function grip(materials, radius = 0.023, start = -0.067, end = 0.067) {
  return [
    rod(materials.grip, [0, start, 0], [0, end, 0], radius),
    ...[start, end - 0.012].map(y => rod(materials.metal_dark, [0, y, 0], [0, y + 0.014, 0], radius + 0.006)),
    ...Array.from({ length: 4 }, (_, i) => {
      const y = start + (end - start) * (i + 1) / 5;
      return rod(materials.grip, [0, y, 0], [0, y + 0.006, 0], radius + 0.002);
    }),
  ];
}

export function crystal(material, start, end, width, depth = width) {
  const middle = (start + end) / 2;
  return profile(material, [
    [start, width * 0.24, depth * 0.24], [middle, width, depth], [end, width * 0.16, depth * 0.16],
  ], { sides: 6 });
}
