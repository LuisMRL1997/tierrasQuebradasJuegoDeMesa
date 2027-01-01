// Rasgos de pueblos humanoides y ropa deteriorada; usan los campos de la paleta.
import { ball, box, pair, rod, sheet, spike, tube } from "./shapes.mjs";

const ears = (length, lift, radius) => () => ({ head: pair(sign => [
  spike("primary", [sign * 0.095, 0.11, 0], [sign * (0.095 + length), 0.11 + lift, -0.04], radius),
  spike("secondary", [sign * 0.105, 0.11, radius * 0.45], [sign * (0.09 + length * 0.7), 0.11 + lift * 0.7, -0.018], radius * 0.5),
]).flat() });

function fairyWing(sign) {
  const root = [sign * 0.04, 0.05, -0.15];
  const upper = [[sign * 0.34, 0.54, -0.3], [sign * 0.62, 0.52, -0.33], [sign * 0.55, 0.2, -0.29], [sign * 0.24, 0.07, -0.2]];
  const lower = [[sign * 0.3, 0.0, -0.22], [sign * 0.42, -0.24, -0.27], [sign * 0.25, -0.37, -0.25], [sign * 0.08, -0.17, -0.19]];
  return [upper, lower].flatMap(outline => [
    sheet("glow", [root, ...outline]),
    ...outline.map((point, index) => rod("accent", index ? outline[index - 1] : root, point, 0.007, 0.004, 4)),
    rod("accent", root, outline[1], 0.008, 0.003, 4),
  ]);
}

// Retal cosido con dos puntadas sobre la cara delantera (z) de una prenda.
const patch = (material, [x, y, z], w, h) => [
  box(material, [x, y, z], [w, h, 0.016]),
  ...[-1, 1].map(side => box("secondary", [x + side * w / 2, y, z + 0.008], [0.008, h * 0.7, 0.006])),
];

const tatter = (x, y, z, width, drop) => sheet("primary", [[x - width, y, z], [x + width, y, z], [x + width * 0.2, y - drop, z * 1.08]]);

export const folkParts = {
  pointed_ears: ears(0.1, 0.09, 0.034),
  goblin_ears: ears(0.23, 0.07, 0.055),
  goblin_nose: () => ({ head: [spike("primary", [0, 0.105, 0.09], [0, 0.072, 0.22], 0.032)] }),
  fairy_wings: () => ({ chest: pair(fairyWing).flat() }),
  rat_head: () => ({ head: [
    ball("primary", [0, 0.125, -0.005], [0.125, 0.14, 0.13], 10),
    tube("primary", [[0, 0.11, 0.06, 0.095], [0, 0.085, 0.17, 0.056], [0, 0.072, 0.27, 0.022]], 8),
    ball("accent", [0, 0.076, 0.28], [0.024, 0.02, 0.018]),
    ...[-0.014, 0.014].map(x => box("accent", [x, 0.035, 0.22], [0.02, 0.046, 0.012])),
    ...pair(sign => [
      ball("primary", [sign * 0.13, 0.27, -0.02], [0.075, 0.085, 0.022], 10),
      ball("accent", [sign * 0.13, 0.27, 0.002], [0.05, 0.06, 0.008], 10),
      ball("secondary", [sign * 0.068, 0.145, 0.118], [0.022, 0.022, 0.016]),
      ...[-0.03, 0, 0.03].map(y => rod("secondary", [sign * 0.035, 0.082, 0.21], [sign * 0.19, 0.082 + y, 0.19], 0.002, 0.001, 3)),
    ]).flat(),
  ] }),
  rat_tail: () => ({ pelvis: [tube("accent", [
    [0, 0, -0.09, 0.04], [0, -0.3, -0.29, 0.03], [0, -0.62, -0.36, 0.022], [0.05, -0.78, -0.5, 0.015], [0.17, -0.8, -0.68, 0.004],
  ], 7)] }),
  patches: () => ({
    chest: [...patch("accent", [0.065, -0.005, 0.15], 0.085, 0.085), ...patch("primary", [-0.07, -0.13, 0.14], 0.07, 0.06)],
    thigh_l: patch("primary", [0.01, -0.25, 0.092], 0.08, 0.095),
    shin_r: patch("accent", [-0.005, -0.09, 0.083], 0.07, 0.08),
  }),
  rags: () => ({
    pelvis: [-0.13, -0.045, 0.045, 0.13].flatMap((x, index) => [
      tatter(x, 0.06, 0.135, 0.042, 0.14 + (index % 2) * 0.08), tatter(x, 0.06, -0.14, 0.042, 0.2 - (index % 2) * 0.07),
    ]),
    ...Object.fromEntries(pair((sign, side) => [`forearm_${side}`, [0.055, -0.055].map(z =>
      tatter(sign * 0.045, -0.13, z, 0.03, 0.11))])),
  }),
  wool_cap: () => ({ head: [
    ball("primary", [0, 0.215, -0.012], [0.128, 0.085, 0.132], 10),
    tube("accent", [[0, 0.185, -0.012, 0.132], [0, 0.215, -0.012, 0.13]], 12),
  ] }),
};
