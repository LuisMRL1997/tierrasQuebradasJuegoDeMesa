import { block, faceForward, grip, profile, rod } from "./equipment-shapes.mjs";
import { bladeSections } from "./equipment-refined-weapons.mjs";
import { combineSurfaces, rigidSurface } from "./mesh-builder.mjs";

const weapon = parts => combineSurfaces(faceForward(parts));
const collar = (material, y, radius, height = 0.028) =>
  rod(material, [0, y, 0], [0, y + height, 0], radius);

function doubleEdge(m, rows) {
  return [
    profile(m.primary, rows, { sides: 4 }),
    ...[-1, 1].map(sign => profile(m.accent, rows.map(([y, width, depth, x = 0]) =>
      [y, width * 0.13, depth * 0.32, x + sign * width * 0.86]), { sides: 4 })),
  ];
}

function fulleredBlade(m) {
  const crossSection = [[1, 0], [0.80, 1], [0.28, 1], [0.17, 0.56], [-0.17, 0.56],
    [-0.28, 1], [-0.80, 1], [-1, 0], [-0.80, -1], [-0.28, -1], [-0.17, -0.56],
    [0.17, -0.56], [0.28, -1], [0.80, -1]];
  const rows = [[0.10, 0.065, 0.026], [0.19, 0.054, 0.023], [0.71, 0.044, 0.021], [0.86, 0.002, 0.002]]
    .map(([y, w, d]) => crossSection.map(([x, z]) => [x * w, y, z * d]));
  const parts = crossSection.map((_, side) => {
    const next = (side + 1) % crossSection.length;
    const material = [0, 6, 7, 13].includes(side) ? m.accent : [3, 10].includes(side) ? m.metal_dark : m.primary;
    const vertices = rows.flatMap(row => [...row[side], ...row[next]]);
    const indices = rows.slice(1).flatMap((_, i) => {
      const a = i * 2;
      return [a, a + 2, a + 1, a + 1, a + 2, a + 3];
    });
    return rigidSurface(material, vertices, indices, "root");
  });
  for (const end of [0, rows.length - 1]) {
    const row = rows[end];
    const indices = row.flatMap((_, i) => {
      const a = i + 1;
      const next = (a % row.length) + 1;
      return end ? [0, next, a] : [0, a, next];
    });
    parts.push(rigidSurface(m.primary, [0, row[0][1], 0, ...row.flat()], indices, "root"));
  }
  return parts;
}

function greatsword(m) {
  return weapon([
    ...grip(m, 0.027, -0.24, 0.075),
    collar(m.accent, -0.27, 0.036, 0.032),
    block(m.metal_dark, [0, 0.083, 0], [0.29, 0.038, 0.056]),
    ...[-1, 1].map(sign => rod(m.accent, [sign * 0.10, 0.085, 0], [sign * 0.15, 0.115, 0], 0.018)),
    ...fulleredBlade(m),
  ]);
}

function axe(m, doubleBit) {
  const head = doubleBit ? 0.58 : 0.32;
  const reach = doubleBit ? 0.235 : 0.168;
  const bit = bladeSections(m, [
    [head - 0.14, doubleBit ? 0.055 : 0.065, reach * 0.83, 0.006],
    [head - 0.083, doubleBit ? 0.035 : 0.080, reach, 0.014],
    [head - 0.035, 0.015, reach * 1.06, 0.024],
    [head + 0.025, 0.012, reach, 0.021],
    [head + 0.083, 0.054, reach * 0.78, 0.009],
  ]);
  const otherBit = doubleBit ? bladeSections(m, [
    [head - 0.14, -reach * 0.83, -0.055, 0.006],
    [head - 0.083, -reach, -0.035, 0.014],
    [head - 0.035, -reach * 1.06, -0.015, 0.024],
    [head + 0.025, -reach, -0.012, 0.021],
    [head + 0.083, -reach * 0.78, -0.054, 0.009],
  ].map(([y, edge, spine, depth]) => [y, spine, edge, depth])) : [];
  return weapon([
    ...grip(m, 0.026, doubleBit ? -0.32 : -0.09, 0.11),
    rod(m.grip, [0, 0.07, 0], [0, head + 0.05, 0], 0.021),
    block(m.metal_dark, [0, head - 0.01, 0], [0.125, 0.125, 0.075]),
    collar(m.accent, head - 0.088, 0.033),
    ...bit, ...otherBit,
  ]);
}

function hammer(m, maul) {
  const head = maul ? 0.59 : 0.33;
  const width = maul ? 0.34 : 0.18;
  return weapon([
    ...grip(m, maul ? 0.030 : 0.022, maul ? -0.32 : -0.09, 0.10),
    rod(m.grip, [0, 0.09, 0], [0, head, 0], maul ? 0.028 : 0.018),
    collar(m.accent, head - 0.106, maul ? 0.040 : 0.027),
    block(m.primary, [maul ? 0 : 0.035, head, 0], [width, maul ? 0.17 : 0.102, maul ? 0.15 : 0.089]),
    ...(maul ? [-1, 1].flatMap(sign => [
      block(m.metal_dark, [sign * 0.11, head, 0], [0.048, 0.181, 0.157]),
      block(m.accent, [sign * 0.167, head, 0], [0.031, 0.152, 0.137]),
    ]) : [
      block(m.accent, [0.12, head, 0], [0.033, 0.112, 0.098]),
      rod(m.metal_dark, [-0.038, head, 0], [-0.155, head - 0.045, 0], 0.033, { tip: 0.002, sides: 4 }),
    ]),
  ]);
}

function cleaverEye(m) {
  const center = [0.058, 0.325];
  const corners = [[0.098, 0.29], [0.098, 0.37], [-0.058, 0.37], [-0.058, 0.29]];
  const angles = corners.map(([x, y]) => Math.atan2(y - center[1], x - center[0]));
  angles.push(...Array.from({ length: 16 }, (_, index) => -Math.PI + index * Math.PI / 8));
  angles.sort((a, b) => a - b);
  const rows = angles.map(angle => {
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const distance = Math.min((dx >= 0 ? 0.04 : -0.116) / dx, (dy >= 0 ? 0.045 : -0.035) / dy);
    const point = (radius, z) => [center[0] + dx * radius, center[1] + dy * radius, z];
    return [point(distance, 0.012), point(0.014, 0.012), point(0.014, -0.012), point(distance, -0.012)];
  });
  return rows[0].map((_, side) => {
    const next = (side + 1) % 4;
    const positions = rows.flatMap(row => [...row[side], ...row[next]]);
    const indices = rows.flatMap((_, index) => {
      const a = index * 2, b = ((index + 1) % rows.length) * 2;
      return [a, b, a + 1, a + 1, b, b + 1];
    });
    return rigidSurface(side === 1 ? m.accent : m.primary, positions, indices, "root");
  });
}

function butcher(m) {
  return weapon([
    ...grip(m), collar(m.metal_dark, 0.055, 0.030),
    ...bladeSections(m, [[0.075, -0.058, 0.017, 0.013], [0.14, -0.058, 0.083, 0.015],
      [0.29, -0.058, 0.099, 0.012]]),
    ...cleaverEye(m),
    rod(m.accent, [0.098, 0.29, 0], [0.098, 0.37, 0], 0.004),
  ]);
}

function executioner(m) {
  return weapon([
    ...grip(m, 0.030, -0.23, 0.075), collar(m.accent, -0.26, 0.041),
    block(m.metal_dark, [0.02, 0.085, 0], [0.24, 0.053, 0.067]),
    ...bladeSections(m, [[0.10, -0.058, 0.046, 0.030], [0.20, -0.069, 0.097, 0.027],
      [0.62, -0.071, 0.142, 0.025], [0.76, -0.066, 0.148, 0.017], [0.78, -0.057, 0.045, 0.008]]),
    ...[-1, 1].map(sign => rod(m.metal_dark, [-0.034, 0.18, sign * 0.026],
      [-0.039, 0.71, sign * 0.021], 0.013, { tip: 0.005 })),
  ]);
}

function dagger(m) {
  return weapon([
    ...grip(m, 0.018, -0.053, 0.053), collar(m.accent, -0.071, 0.025),
    block(m.metal_dark, [0, 0.062, 0], [0.105, 0.024, 0.037]),
    ...doubleEdge(m, [[0.067, 0.035, 0.013], [0.098, 0.030, 0.016],
      [0.225, 0.019, 0.011], [0.331, 0.001, 0.001]]),
  ]);
}

function katana(m) {
  return weapon([
    profile(m.grip, [[-0.22, 0.022, 0.018], [0.07, 0.024, 0.019]], { sides: 8 }),
    ...Array.from({ length: 10 }, (_, i) => {
      const y = -0.196 + i * 0.026;
      return profile(m.accent, [[y, 0.023, 0.020], [y + 0.006, 0.024, 0.021]],
        { shape: (x, z) => [x, z, 0.008 * x * (i % 2 ? 1 : -1)] });
    }),
    collar(m.metal_dark, -0.236, 0.026),
    profile(m.metal_dark, [[0.071, 0.065, 0.046], [0.090, 0.065, 0.046]], { sides: 16 }),
    ...bladeSections(m, [[0.090, -0.034, 0.031, 0.016], [0.25, -0.033, 0.030, 0.014],
      [0.46, -0.016, 0.044, 0.012], [0.68, 0.011, 0.067, 0.011], [0.81, 0.049, 0.082, 0.007],
      [0.85, 0.077, 0.082, 0.002]]),
  ]);
}

export const meleeWeaponMeshes = {
  espadon: greatsword,
  hacha_mano: m => axe(m, false),
  hacha_guerra: m => axe(m, true),
  martillo_mano: m => hammer(m, false),
  martillo_guerra: m => hammer(m, true),
  cuchillo_carnicero: butcher,
  cuchilla_verdugo: executioner,
  daga: dagger,
  katana,
};
