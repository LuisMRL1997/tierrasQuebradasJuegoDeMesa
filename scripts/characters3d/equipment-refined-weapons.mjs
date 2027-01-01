import { block, faceForward, profile, rod } from "./equipment-shapes.mjs";
import { combineSurfaces, rigidSurface } from "./mesh-builder.mjs";

export function bladeSections(m, rows) {
  const sections = rows.map(([y, spine, edge, depth]) => {
    const bevel = edge - (edge - spine) * 0.19;
    const shoulder = spine + (edge - spine) * 0.12;
    return [[edge, y, 0], [bevel, y, depth], [shoulder, y, depth], [spine, y, depth * 0.56],
      [spine, y, -depth * 0.56], [shoulder, y, -depth], [bevel, y, -depth]];
  });
  const parts = sections[0].map((_, side, section) => {
    const next = (side + 1) % section.length;
    const positions = sections.flatMap(points => [...points[side], ...points[next]]);
    const indices = sections.slice(1).flatMap((_, i) => {
      const v = i * 2;
      return [v, v + 2, v + 1, v + 1, v + 2, v + 3];
    });
    return rigidSurface(side === 0 || next === 0 ? m.accent : m.primary, positions, indices, "root");
  });
  for (const end of [0, sections.length - 1]) {
    const section = sections[end];
    const indices = section.slice(2).flatMap((_, i) => end === 0 ? [0, i + 1, i + 2] : [0, i + 2, i + 1]);
    parts.push(rigidSurface(m.primary, section.flat(), indices, "root"));
  }
  return parts;
}

function bolts(material, centers, thickness, radius) {
  return centers.map(([x, y]) => rod(material, [x, y, -thickness], [x, y, thickness], radius, { sides: 6 }));
}

function wrap(m, start, end, bands, size) {
  const rounded = (x, z) => [Math.sign(x) * Math.abs(x) ** 0.73, Math.sign(z) * Math.abs(z) ** 0.81];
  const contour = t => size * (0.91 + 0.14 * Math.sin(t * Math.PI) + 0.04 * Math.sin(3 * t * Math.PI));
  const rows = Array.from({ length: 7 }, (_, i) => {
    const radius = contour(i / 6);
    return [start + (end - start) * i / 6, radius, radius * 0.90, -0.003 * Math.sin(i / 6 * Math.PI)];
  });
  return [
    profile(m.grip, rows, { sides: 10, shape: rounded }),
    ...Array.from({ length: bands }, (_, i) => {
      const t = (i + 1) / (bands + 1);
      const y = start + (end - start) * t;
      const radius = contour(t) + 0.0015;
      return profile(m.metal_dark, [[y - 0.002, radius, radius * 0.90], [y, radius, radius * 0.90]],
        { sides: 10, shape: (a, b) => [...rounded(a, b), 0.006 * a] });
    }),
  ];
}

export function machete(m) {
  const teeth = Array.from({ length: 5 }, (_, index) => {
    const y = 0.220 + index * 0.035;
    const edge = 0.077 + index * 0.002;
    return [[y, -0.034, edge, 0.011], [y + 0.013, -0.022, edge + 0.001, 0.011],
      [y + 0.019, -0.033, edge + 0.001, 0.011]];
  }).flat();
  return combineSurfaces(faceForward([
    ...wrap(m, -0.074, 0.064, 7, 0.026),
    block(m.metal_dark, [-0.004, -0.080, 0], [0.060, 0.026, 0.045]),
    block(m.metal_dark, [0.003, 0.067, 0], [0.118, 0.025, 0.048]),
    rod(m.primary, [0.055, 0.066, 0], [0.083, 0.023, 0], 0.009, { sides: 6 }),
    rod(m.primary, [0.083, 0.023, 0], [0.075, -0.048, 0], 0.009, { sides: 6 }),
    rod(m.primary, [0.075, -0.048, 0], [0.023, -0.080, 0], 0.009, { sides: 6 }),
    ...bladeSections(m, [
      [0.087, -0.034, 0.043, 0.014], [0.145, -0.038, 0.059, 0.014],
      [0.196, -0.032, 0.075, 0.011], ...teeth, [0.421, -0.041, 0.090, 0.010],
      [0.479, -0.044, 0.067, 0.009], [0.517, -0.047, 0.023, 0.007], [0.538, -0.046, -0.034, 0.002],
    ]),
    block(m.metal_dark, [0.008, 0.115, 0], [0.092, 0.078, 0.041]),
    ...bolts(m.accent, [[-0.018, 0.124], [0.034, 0.103]], 0.024, 0.009),
  ]));
}

export function axe(m) {
  return combineSurfaces(faceForward([
    profile(m.metal_dark, [
      [-0.250, 0.027, 0.021, -0.008], [-0.201, 0.026, 0.022, -0.006], [-0.090, 0.024, 0.020],
      [0.043, 0.025, 0.021], [0.180, 0.020, 0.021, -0.007], [0.342, 0.024, 0.021, -0.018],
      [0.514, 0.033, 0.025, -0.012], [0.647, 0.030, 0.023],
    ]),
    ...wrap(m, -0.22, 0.112, 8, 0.028),
    block(m.primary, [-0.008, -0.243, 0], [0.071, 0.032, 0.052]),
    block(m.metal_dark, [-0.004, 0.543, 0], [0.144, 0.168, 0.078]),
    ...bladeSections(m, [
      [0.399, 0.116, 0.201, 0.012], [0.424, 0.105, 0.228, 0.019],
      [0.469, 0.035, 0.249, 0.028], [0.548, 0.026, 0.265, 0.031],
      [0.614, 0.024, 0.253, 0.030], [0.661, 0.045, 0.222, 0.018],
    ]),
    ...bladeSections(m, [
      [0.467, -0.188, -0.173, 0.004], [0.490, -0.179, -0.124, 0.011], [0.515, -0.162, -0.048, 0.025],
      [0.556, -0.128, -0.045, 0.032], [0.594, -0.075, -0.040, 0.029],
    ]),
    ...[-1, 1].map(sign => block(m.metal_dark, [0.079, 0.558, sign * 0.027], [0.112, 0.131, 0.032])),
    ...bolts(m.accent, [[0.002, 0.595], [0.001, 0.496], [0.098, 0.559]], 0.045, 0.014),
  ]));
}

export function pistol(m) {
  const chamfer = (x, z) => [Math.sign(x) * Math.abs(x) ** 0.42, Math.sign(z) * Math.abs(z) ** 0.43];
  return combineSurfaces([
    profile(m.grip, [
      [-0.071, 0.026, 0.034, 0, -0.036], [-0.055, 0.030, 0.035, 0, -0.031],
      [-0.002, 0.028, 0.034, 0, -0.016], [0.040, 0.031, 0.035, 0, 0.003],
      [0.060, 0.028, 0.032, 0, 0.008],
    ], { sides: 12, shape: chamfer }),
    block(m.metal_dark, [0, -0.074, -0.037], [0.063, 0.016, 0.078]),
    ...[-1, 1].map(sign => profile(m.metal_dark, [
      [-0.059, 0.006, 0.027, sign * 0.026, -0.032], [-0.014, 0.007, 0.027, sign * 0.026, -0.020],
      [0.025, 0.006, 0.021, sign * 0.028, -0.003],
    ], { shape: chamfer })),
    block(m.metal_dark, [0, 0.050, 0.072], [0.065, 0.042, 0.234]),
    block(m.primary, [0, 0.088, 0.068], [0.079, 0.061, 0.250]),
    block(m.primary, [0, 0.103, 0.165], [0.066, 0.037, 0.059]),
    rod(m.metal_dark, [0, 0.079, 0.181], [0, 0.079, 0.230], 0.022, { sides: 12 }),
    rod(m.accent, [0, 0.079, 0.225], [0, 0.079, 0.233], 0.020, { sides: 12 }),
    rod(m.grip, [0, 0.079, 0.232], [0, 0.079, 0.235], 0.012, { sides: 12 }),
    rod(m.metal_dark, [0, 0.035, 0.130], [0, -0.017, 0.106], 0.008),
    rod(m.metal_dark, [0, -0.017, 0.106], [0, -0.021, 0.054], 0.008),
    rod(m.metal_dark, [0, -0.021, 0.054], [0, 0.005, 0.023], 0.008),
    rod(m.accent, [0, 0.036, 0.082], [0, 0.007, 0.071], 0.006),
    ...Array.from({ length: 5 }, (_, i) => i * 0.012 - 0.036).flatMap(z =>
      [-1, 1].map(sign => rod(m.metal_dark, [sign * 0.037, 0.074, z], [sign * 0.037, 0.104, z + 0.009], 0.003, { sides: 5 }))),
    ...[-1, 1].map(sign => block(m.accent, [sign * 0.018, 0.121, -0.038], [0.013, 0.016, 0.022])),
    block(m.accent, [0, 0.125, 0.175], [0.013, 0.015, 0.020]),
    ...[0.131, 0.150, 0.169].map(z => block(m.metal_dark, [0, 0.024, z], [0.062, 0.014, 0.011])),
  ]);
}
