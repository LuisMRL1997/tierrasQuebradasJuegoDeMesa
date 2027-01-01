import { block, crystal, faceForward, grip, profile, rod } from "./equipment-shapes.mjs";
import { combineSurfaces } from "./mesh-builder.mjs";

const makeRing = (material, center, axisX, axisY, thickness, count = 16) => {
  const points = Array.from({ length: count }, (_, i) => {
    const angle = 2 * Math.PI * i / count;
    return center.map((value, axis) => value + axisX[axis] * Math.cos(angle) + axisY[axis] * Math.sin(angle));
  });
  return points.map((point, i) => rod(material, point, points[(i + 1) % count], thickness, { sides: 6 }));
};

function censer(m) {
  return [
    ...grip(m, 0.023, -0.052, 0.036),
    ...Array.from({ length: 5 }, (_, i) => makeRing(m.metal_dark, [0, -0.054 - i * 0.022, 0],
      i % 2 ? [0, 0, 0.010] : [0.010, 0, 0], [0, 0.015, 0], 0.003, 8)).flat(),
    profile(m.primary, [[-0.325, 0.022, 0.022], [-0.310, 0.050, 0.050], [-0.283, 0.067, 0.067],
      [-0.261, 0.065, 0.065]], { sides: 12 }),
    profile(m.accent, [[-0.269, 0.069, 0.069], [-0.257, 0.068, 0.068]], { sides: 12 }),
    profile(m.metal_dark, [[-0.231, 0.061, 0.061], [-0.211, 0.044, 0.044],
      [-0.185, 0.014, 0.014]], { sides: 12 }),
    crystal(m.ember, -0.266, -0.224, 0.041),
    ...Array.from({ length: 8 }, (_, i) => {
      const theta = Math.PI * i / 4;
      const point = (r, y) => [r * Math.cos(theta), y, r * Math.sin(theta)];
      return rod(m.metal_dark, point(0.062, -0.258), point(0.055, -0.225), 0.006);
    }),
    rod(m.accent, [0, -0.185, 0], [0, -0.149, 0], 0.008, { tip: 0.004 }),
  ];
}

function medallion(m) {
  const center = [0, -0.136, 0.025];
  return [
    ...grip(m, 0.023, -0.042, 0.031),
    ...makeRing(m.metal_dark, [0, -0.045, 0.016], [0.009, 0, 0], [0, 0.029, 0], 0.003, 12),
    rod(m.primary, [0, center[1], 0.008], [0, center[1], 0.028], 0.066, { sides: 20 }),
    ...makeRing(m.accent, center, [0.060, 0, 0], [0, 0.060, 0], 0.005),
    ...makeRing(m.metal_dark, [0, center[1], 0.029], [0.046, 0, 0], [0, 0.046, 0], 0.002),
    block(m.accent, [0, center[1], 0.032], [0.015, 0.071, 0.010]),
    block(m.accent, [0, center[1], 0.032], [0.063, 0.015, 0.010]),
    ...[-1, 1].flatMap(x => [-1, 1].map(y => rod(m.accent,
      [x * 0.024, center[1] + y * 0.024, 0.029], [x * 0.024, center[1] + y * 0.024, 0.038], 0.005))),
  ];
}

function wardShield(m) {
  const contour = [
    [-0.35, 0.012, 0.018], [-0.25, 0.086, 0.027], [-0.11, 0.157, 0.032],
    [0.050, 0.193, 0.034], [0.246, 0.194, 0.029], [0.260, 0.182, 0.026],
  ];
  const face = { sides: 12, shape: (x, z) => [Math.sign(x) * Math.abs(x) ** 0.50, z] };
  return [
    profile(m.metal_dark, contour.map(([y, w, d]) => [y, w, d, 0.088, 0.108]), face),
    profile(m.primary, contour.map(([y, w, d]) => [y * 0.914, w * 0.87, d, 0.088, 0.121]), face),
    rod(m.accent, [0.088, -0.297, 0.151], [0.088, 0.197, 0.158], 0.008),
    rod(m.metal_dark, [0.088, 0.025, 0.148], [0.088, 0.025, 0.184], 0.054, { tip: 0.045, sides: 12 }),
    rod(m.accent, [0.088, 0.025, 0.177], [0.088, 0.025, 0.211], 0.036, { tip: 0.012, sides: 10 }),
    ...[-0.066, 0.066].map(y => rod(m.grip, [-0.043, y, 0.034], [0.12, y, 0.104], 0.019)),
    ...[-1, 1].flatMap(sign => [[0.210, 0.157], [0.018, 0.155], [-0.130, 0.112], [-0.252, 0.043]]
      .map(([y, x]) => rod(m.accent, [0.088 + sign * x, y, 0.132], [0.088 + sign * x, y, 0.150],
        0.007, { sides: 6 }))),
  ];
}

function concentrationFocus(m) {
  return faceForward([
    ...grip(m, 0.020, -0.059, 0.065),
    profile(m.metal_dark, [[0.050, 0.021, 0.021], [0.095, 0.033, 0.025], [0.13, 0.023, 0.017]]),
    crystal(m.accent, 0.163, 0.348, 0.037),
    ...makeRing(m.primary, [0, 0.256, 0], [0.082, 0, 0], [0, 0.117, 0.021], 0.007, 24),
    ...makeRing(m.metal_dark, [0, 0.253, 0], [0.057, 0, 0.051], [0, 0.100, -0.022], 0.005, 20),
    ...[-1, 1].map(sign => block(m.accent, [sign * 0.082, 0.256, 0], [0.022, 0.027, 0.019])),
  ]);
}

function auxiliaryPistol(m) {
  return [
    profile(m.grip, [[-0.066, 0.023, 0.025, 0, -0.027], [0.049, 0.026, 0.029, 0, 0.002]]),
    block(m.metal_dark, [0, -0.068, -0.029], [0.052, 0.017, 0.062]),
    block(m.metal_dark, [0, 0.044, 0.050], [0.052, 0.029, 0.168]),
    block(m.primary, [0, 0.069, 0.051], [0.060, 0.042, 0.197]),
    rod(m.metal_dark, [0, 0.070, 0.14], [0, 0.070, 0.165], 0.016),
    rod(m.accent, [0, 0.070, 0.160], [0, 0.070, 0.168], 0.018),
    rod(m.grip, [0, 0.070, 0.166], [0, 0.070, 0.169], 0.009),
    rod(m.metal_dark, [0, 0.038, 0.086], [0, -0.008, 0.067], 0.005),
    rod(m.metal_dark, [0, -0.008, 0.067], [0, -0.010, 0.022], 0.005),
    block(m.accent, [0, 0.095, 0.128], [0.012, 0.014, 0.015]),
    ...[-1, 1].flatMap(sign => [-0.022, -0.006, 0.010].map(z =>
      rod(m.metal_dark, [sign * 0.028, 0.059, z], [sign * 0.029, 0.079, z + 0.007], 0.003))),
  ];
}

export const specialOffhandMeshes = Object.fromEntries(Object.entries({
  incienso: censer,
  medallon_sanador: medallion,
  escudo_guardian: wardShield,
  foco_concentracion: concentrationFocus,
  pistola_auxiliar: auxiliaryPistol,
}).map(([id, build]) => [id, materials => combineSurfaces(build(materials))]));
