import { centered } from "./humanoid-meshes.mjs";
import { combineSurfaces, loft } from "./mesh-builder.mjs";

function locks(m, long) {
  return [-1, 1].flatMap(sign => (long ? [0, 1] : [0]).map(index => {
    const bend = index * 0.020;
    return loft(m.hair, [
      [long ? 1.355 + bend * 2 : 1.646, sign * (0.104 - bend), long ? -0.139 : -0.034, 0.007, 0.008,
        long ? ["head", "chest", 0.48] : ["head"]],
      [long ? 1.408 + bend : 1.687, sign * (0.108 - bend), long ? -0.108 : -0.012, 0.019, 0.025,
        long ? ["head", "chest", 0.36] : ["head"]],
      [long ? 1.524 : 1.752, sign * (0.091 - bend), long ? -0.073 : 0.009, 0.024, 0.031, ["head", "neck", long ? 0.17 : 0]],
      [1.786, sign * (0.052 - bend), -0.027, 0.025, 0.037, ["head"]],
    ], { sides: 8, shape: (x, z) => [x, z, sign * x * 0.011] });
  }));
}

function haircut(id, m) {
  const hairline = id === "short" ? 1.710 : id === "ponytail" ? 1.702 : 1.685;
  const parts = [
    loft(m.hair, centered("head", [
      [hairline, 0.100, 0.105, -0.010],
      [1.752, 0.108, 0.108, -0.014],
      [1.784, 0.098, 0.104, -0.011],
      [1.820, 0.082, 0.084, -0.006],
      [1.846, 0.047, 0.056, -0.006],
      [1.858, 0.012, 0.016, -0.011],
    ]), {
      sides: 24,
      cap: [false, true],
      shape: (x, z, ring, angle) => {
        const wave = 1 + Math.cos(7 * angle + ring * 0.42) * 0.035;
        const swept = Math.max(0, z) * (0.019 * Math.sin(3 * angle + 0.8) + 0.012 * x);
        const edge = ring === 0 ? 0.038 * z + swept : ring === 1 ? swept * 0.72 : swept * 0.32;
        return [x * wave, z * wave, edge + 0.010 * x];
      },
    }),
  ];
  if (id === "long") {
    parts.push(loft(m.hair, centered("head", [
      [1.354, 0.124, 0.053, -0.123, ["head", "chest", 0.50]],
      [1.429, 0.119, 0.058, -0.103, ["head", "chest", 0.38]],
      [1.535, 0.104, 0.062, -0.079, ["head", "neck", 0.23]],
      [1.651, 0.103, 0.067, -0.065],
      [1.729, 0.089, 0.062, -0.052],
    ]), { sides: 16, shape: (x, z, ring, theta) => [
      x, z * (1 + 0.12 * Math.cos(theta * 7 + ring * 0.4)), ring < 2 ? 0.017 * Math.cos(theta * 3) : 0,
    ] }));
  }
  if (id !== "ponytail") parts.push(...locks(m, id === "long"));
  if (id === "ponytail") {
    parts.push(loft(m.hair, centered("head", [
      [1.437, 0.007, 0.006, -0.173, ["head", "neck", 0.38]],
      [1.474, 0.017, 0.016, -0.185, ["head", "neck", 0.31]],
      [1.522, 0.025, 0.022, -0.183, ["head", "neck", 0.21]],
      [1.574, 0.035, 0.031, -0.174, ["head", "neck", 0.10]],
      [1.635, 0.038, 0.039, -0.152],
      [1.702, 0.024, 0.027, -0.119],
      [1.727, 0.023, 0.025, -0.101],
    ]), { sides: 12, shape: (x, z, ring, theta) => [x * (1 + 0.08 * Math.cos(theta * 4 + ring * 0.22)), z] }));
    parts.push(loft(m.trim, centered("head", [
      [1.692, 0.027, 0.027, -0.126],
      [1.713, 0.027, 0.031, -0.111],
    ]), { sides: 9 }));
  }
  return combineSurfaces(parts);
}

function beard(id, m) {
  const full = id === "full";
  return combineSurfaces([
    loft(m.hair, centered("head", [
      [full ? 1.535 : 1.545, full ? 0.034 : 0.010, 0.009, 0.066],
      [1.558, full ? 0.058 : 0.020, 0.025, 0.073],
      [1.580, full ? 0.074 : 0.030, 0.031, 0.064],
      [1.585, full ? 0.081 : 0.027, 0.025, 0.068],
    ]), { sides: 18, shape: (x, z, ring, theta) => [
      x, z * (1 + Math.cos(theta * 6) * 0.07), (full ? 0.037 : 0.009) * Math.abs(x) ** 1.6 * ring / 3,
    ] }),
    ...(full ? [-1, 1].map(sign => loft(m.hair, [
      [1.578, sign * 0.060, 0.052, 0.013, 0.021, ["head"]],
      [1.607, sign * 0.076, 0.040, 0.012, 0.025, ["head"]],
      [1.635, sign * 0.088, 0.020, 0.010, 0.017, ["head"]],
      [1.672, sign * 0.095, 0.006, 0.008, 0.010, ["head"]],
    ], { sides: 8 })) : []),
    ...[-1, 1].map(sign => loft(m.hair, [
      [1.604, sign * 0.036, 0.074, 0.006, 0.005, ["head"]],
      [1.611, sign * 0.026, 0.087, 0.018, 0.009, ["head"]],
      [1.619, sign * 0.019, 0.090, 0.017, 0.011, ["head"]],
      [1.625, sign * 0.012, 0.093, 0.011, 0.006, ["head"]],
    ], { sides: 8, shape: (x, z) => [x, z, -sign * x * 0.004] })),
  ]);
}

export const hairMeshes = { hair: haircut, beard };
