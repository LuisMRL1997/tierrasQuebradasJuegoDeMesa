import { block, crystal, faceForward, grip, profile, rod } from "./equipment-shapes.mjs";
import { bladeSections } from "./equipment-refined-weapons.mjs";
import { combineSurfaces, rigidSurface } from "./mesh-builder.mjs";

const weapon = parts => combineSurfaces(faceForward(parts));
const collar = (material, y, radius, height = 0.026) =>
  rod(material, [0, y, 0], [0, y + height, 0], radius);

function crescent(m, center, radius, angle, sweep, width, depth) {
  const rows = Array.from({ length: 19 }, (_, i) => {
    const t = i / 18;
    const theta = angle + sweep * t;
    const thickness = depth * (1 - 0.88 * t);
    const span = 0.002 + width * (0.66 + 0.85 * t) * (1 - t);
    const point = (r, z) => [center[0] + Math.cos(theta) * r, center[1] + Math.sin(theta) * r, z];
    return [point(radius - span, 0), point(radius - span * 0.69, thickness),
      point(radius, thickness * 0.55), point(radius, -thickness * 0.55),
      point(radius - span * 0.69, -thickness)];
  });
  const parts = rows[0].map((_, side, section) => {
    const next = (side + 1) % section.length;
    const positions = rows.flatMap(row => [...row[side], ...row[next]]);
    const indices = rows.slice(1).flatMap((_, index) => {
      const a = index * 2;
      return [a, a + 2, a + 1, a + 1, a + 2, a + 3];
    });
    return rigidSurface(side === 0 || next === 0 ? m.accent : m.primary, positions, indices, "root");
  });
  for (const end of [0, rows.length - 1]) {
    const row = rows[end];
    const indices = row.slice(2).flatMap((_, i) => end ? [0, i + 2, i + 1] : [0, i + 1, i + 2]);
    parts.push(rigidSurface(m.primary, row.flat(), indices, "root"));
  }
  return parts;
}

function sickle(m) {
  return weapon([
    ...grip(m, 0.020, -0.077, 0.074),
    collar(m.metal_dark, 0.061, 0.028),
    rod(m.metal_dark, [0, 0.072, 0], [-0.040, 0.232, 0], 0.016),
    ...crescent(m, [0.103, 0.232], 0.145, Math.PI, -2.71, 0.056, 0.012),
  ]);
}

function scythe(m) {
  return weapon([
    ...grip(m, 0.023, -0.33, 0.12),
    rod(m.grip, [0, -0.44, 0], [0, 0.77, 0], 0.021),
    collar(m.metal_dark, -0.46, 0.027, 0.045),
    collar(m.metal_dark, 0.68, 0.033, 0.089),
    collar(m.accent, 0.699, 0.036, 0.019),
    rod(m.metal_dark, [0, 0.75, 0], [0.091, 0.815, 0], 0.031, { tip: 0.014 }),
    ...crescent(m, [0.144, 0.489], 0.327, 1.76, -1.92, 0.105, 0.016),
  ]);
}

function spear(m) {
  return weapon([
    ...grip(m, 0.025, -0.26, 0.11),
    rod(m.grip, [0, -0.44, 0], [0, 0.79, 0], 0.020),
    profile(m.metal_dark, [[-0.475, 0.011, 0.011], [-0.447, 0.024, 0.024], [-0.409, 0.026, 0.026]]),
    collar(m.metal_dark, 0.706, 0.026, 0.083),
    collar(m.accent, 0.733, 0.031),
    profile(m.primary, [[0.78, 0.019, 0.018], [0.841, 0.059, 0.024], [0.927, 0.042, 0.018],
      [1.068, 0.001, 0.001]], { sides: 4 }),
    ...[-1, 1].map(sign => rod(m.accent, [0, 0.805, sign * 0.020], [0, 1.055, sign * 0.003],
      0.008, { tip: 0.001 })),
  ]);
}

function wand(m) {
  return weapon([
    ...grip(m, 0.016, -0.065, 0.052),
    profile(m.primary, [[0.035, 0.020, 0.020], [0.12, 0.014, 0.014], [0.25, 0.007, 0.007]]),
    ...[0.058, 0.119, 0.193].map(y => collar(m.metal_dark, y, 0.019 - 0.038 * y, 0.010)),
    collar(m.accent, 0.241, 0.014, 0.015),
    crystal(m.accent, 0.253, 0.324, 0.021),
    ...[-1, 1].map(sign => rod(m.primary, [0, 0.246, 0], [sign * 0.017, 0.291, 0],
      0.005, { tip: 0.002 })),
  ]);
}

function demolitionBlade(m) {
  const teeth = Array.from({ length: 7 }, (_, i) => {
    const y = 0.19 + i * 0.045;
    return [[y, -0.041, 0.076, 0.024], [y + 0.025, -0.047, 0.080, 0.024],
      [y + 0.033, -0.022, 0.080, 0.025]];
  }).flat();
  return weapon([
    ...grip(m, 0.026), block(m.metal_dark, [0, 0.066, 0], [0.14, 0.036, 0.055]),
    ...bladeSections(m, [[0.072, -0.038, 0.046, 0.026], [0.153, -0.046, 0.078, 0.026],
      ...teeth, [0.518, -0.043, 0.075, 0.019], [0.575, -0.039, 0.038, 0.010],
      [0.599, -0.040, -0.025, 0.003]]),
    ...[0.145, 0.24, 0.35, 0.46].map(y =>
      rod(m.metal_dark, [0.021, y, -0.029], [0.021, y, 0.029], 0.012, { sides: 6 })),
  ]);
}

function serpentDagger(m) {
  const rows = Array.from({ length: 24 }, (_, i) => {
    const t = i / 23;
    const x = 0.033 * Math.sin(t * Math.PI * 5) * (1 - 0.50 * t);
    const width = 0.002 + 0.029 * (1 - t);
    return [0.082 + t * 0.31, x - width, x + width, 0.002 + 0.012 * (1 - t)];
  });
  return weapon([
    ...grip(m, 0.018, -0.063, 0.058), collar(m.metal_dark, -0.082, 0.026),
    ...bladeSections(m, rows),
    block(m.metal_dark, [0, 0.071, 0], [0.103, 0.028, 0.043]),
    ...[-1, 1].flatMap(sign => [
      rod(m.accent, [sign * 0.036, 0.069, 0], [sign * 0.065, 0.092, 0], 0.015, { tip: 0.010 }),
      rod(m.accent, [sign * 0.065, 0.092, 0], [sign * 0.050, 0.128, 0], 0.010, { tip: 0.001 }),
    ]),
  ]);
}

export const specialWeaponMeshes = {
  hoz: sickle,
  guadana: scythe,
  lanza: spear,
  varita_magica: wand,
  cuchilla_demolicion: demolitionBlade,
  daga_serpiente: serpentDagger,
};
