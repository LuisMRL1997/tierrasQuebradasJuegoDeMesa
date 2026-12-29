import { centered } from "./humanoid-meshes.mjs";
import { loft } from "./mesh-builder.mjs";

function haircut(id, m) {
  const hairline = id === "short" ? 1.700 : id === "ponytail" ? 1.690 : 1.680;
  const parts = [
    loft(m.hair, centered("head", [
      [hairline, 0.103, 0.102, -0.010],
      [1.753, 0.106, 0.103, -0.013],
      [1.791, 0.094, 0.097, -0.007],
      [1.826, 0.072, 0.077, -0.004],
      [1.846, 0.036, 0.046, -0.003],
      [1.851, 0.016, 0.020, -0.004],
    ]), {
      sides: 14,
      cap: [false, true],
      shape: (x, z, ring) => [x, z, ring === 0 ? 0.061 * z + 0.012 * x : 0.008 * x],
    }),
  ];
  if (id === "long") {
    parts.push(loft(m.hair, centered("head", [
      [1.354, 0.124, 0.053, -0.123, ["head", "chest", 0.50]],
      [1.429, 0.119, 0.058, -0.103, ["head", "chest", 0.38]],
      [1.535, 0.104, 0.062, -0.079, ["head", "neck", 0.23]],
      [1.651, 0.103, 0.067, -0.065],
      [1.729, 0.089, 0.062, -0.052],
    ]), { sides: 12, shape: (x, z, ring) => [x, z, ring === 0 ? 0.012 * x : 0] }));
  }
  if (id === "ponytail") {
    parts.push(loft(m.hair, centered("head", [
      [1.448, 0.014, 0.012, -0.177, ["head", "neck", 0.33]],
      [1.496, 0.023, 0.020, -0.164, ["head", "neck", 0.2]],
      [1.561, 0.035, 0.030, -0.158],
      [1.635, 0.041, 0.043, -0.153],
      [1.702, 0.024, 0.027, -0.119],
      [1.727, 0.023, 0.025, -0.101],
    ]), { sides: 9 }));
    parts.push(loft(m.trim, centered("head", [
      [1.692, 0.027, 0.027, -0.126],
      [1.713, 0.027, 0.031, -0.111],
    ]), { sides: 9 }));
  }
  return parts;
}

function beard(id, m) {
  const full = id === "full";
  return [
    loft(m.hair, centered("head", [
      [full ? 1.512 : 1.53, full ? 0.029 : 0.012, 0.017, 0.067],
      [1.549, full ? 0.057 : 0.024, 0.029, 0.072],
      [1.587, full ? 0.077 : 0.036, 0.045, 0.061],
      [1.614, full ? 0.079 : 0.035, 0.034, 0.064],
    ]), { sides: 12, shape: (x, z, ring) => [x, z, ring > 1 ? 0.028 * Math.abs(x) : 0] }),
    ...[-1, 1].map(sign => loft(m.hair, [
      [1.605, sign * 0.035, 0.095, 0.023, 0.014, ["head"]],
      [1.619, sign * 0.028, 0.104, 0.029, 0.018, ["head"]],
      [1.626, sign * 0.016, 0.106, 0.019, 0.010, ["head"]],
    ], { sides: 8 })),
  ];
}

export const hairMeshes = { hair: haircut, beard };
