import { claw, fang, horn, plate, spine } from "../components/natural-parts.mjs";
import { defineRig, eyes, sides, wingJoints } from "./creature-rig.mjs";

const limbs = ["fl", "fr", "bl", "br"];
const tails = [[0.03, -0.09, -0.32], [0.11, -0.19, -0.35], [0.20, -0.18, -0.33], [0.24, -0.12, -0.25]];
const joints = [
  ["root", null, [0, 0, 0]],
  ["pelvis", "root", [0, 0.90, -0.59]],
  ["spine", "pelvis", [0, 0.05, 0.47]],
  ["chest", "spine", [0, 0.13, 0.59]],
  ["neck_1", "chest", [0, 0.15, 0.25]],
  ["neck_2", "neck_1", [0, 0.27, 0.20]],
  ["head", "neck_2", [0, 0.19, 0.20]],
  ["jaw", "head", [0, -0.13, 0.06]],
  ...limbs.flatMap(id => {
    const front = id.startsWith("f");
    const sign = id.endsWith("l") ? 1 : -1;
    return [
      [`upper_${id}`, front ? "chest" : "pelvis", [0.29 * sign, -0.11, 0]],
      [`lower_${id}`, `upper_${id}`, [0.10 * sign, -0.39, front ? -0.14 : 0.19]],
      [`paw_${id}`, `lower_${id}`, [0.015 * sign, front ? -0.52 : -0.34, front ? 0.20 : -0.18]],
    ];
  }),
  ...wingJoints({ x: 0.24, y: 0.23, z: -0.12, middle: 0.56, outer: 0.54 }),
  ...tails.map((position, i) => [`tail_${i + 1}`, i === 0 ? "pelvis" : `tail_${i}`, position]),
];

export const dragonRig = defineRig("dragon", joints, [
  ["socket_head", "head", [0, 0.15, 0]],
  ["socket_jaw", "jaw", [0, 0, 0.33]],
  ["socket_back", "spine", [0, 0.32, 0]],
  ...sides.map(([side]) => [`socket_wing_${side}`, `wing_${side}_3`, [0, 0, 0]]),
]);
const { at, surface, tube } = dragonRig;

function wing(side, sign) {
  const [a, b, c] = [1, 2, 3].map(i => `wing_${side}_${i}`);
  const membrane = tube("markings", [
    [a, 0, -0.02, -0.13, 0.025, 0.31],
    [b, -0.17 * sign, 0.013, -0.24, 0.020, 0.42, [a, b, 0.56]],
    [b, 0.12 * sign, 0.008, -0.32, 0.021, 0.39],
    [c, -0.07 * sign, 0.018, -0.25, 0.015, 0.27, [b, c, 0.67]],
    [c, 0.34 * sign, 0.036, -0.21, 0.007, 0.012],
  ], { sides: 8 });
  return [
    membrane,
    tube("coat", [
      [a, 0, 0, 0.12, 0.079, 0.092], [b, 0, 0, 0.12, 0.058, 0.071, [a, b, 0.70]],
      [c, 0, 0, 0.11, 0.042, 0.046, [b, c, 0.73]], [c, 0.34 * sign, 0.034, -0.21, 0.008, 0.008],
    ]),
    ...[[a, 0.18, -0.61], [b, 0.14, -0.72], [c, 0.08, -0.52]].map(([joint, dx, z]) =>
      horn(surface, "coat", joint, at(joint, 0, -0.002, 0.1), [sign * dx, -0.021, z], [sign * 0.04, 0.015, 0], 0.042)),
  ];
}

function leg(id) {
  const upper = `upper_${id}`;
  const lower = `lower_${id}`;
  const paw = `paw_${id}`;
  return [
    tube("coat", [
      [upper, 0, 0.16, -0.034, 0.17, 0.18], [upper, 0, -0.10, 0.015, 0.14, 0.14],
      [lower, 0, 0, 0, 0.084, 0.088, [upper, lower, 0.6]],
      [paw, 0, 0.13, 0, 0.054, 0.073, [lower, paw, 0.34]], [paw, 0, 0.039, 0, 0.091, 0.09],
    ]),
    tube("coat", [[paw, 0, 0.043, -0.071, 0.086, 0.045], [paw, 0, 0.033, 0.106, 0.116, 0.044]]),
    ...[-1, 0, 1].map(i => claw(surface, "ivory", paw, at(paw, i * 0.063, 0.049, 0.112), i, 0.086)),
  ];
}

export function dragonBody() {
  return [
    tube("coat", [
      ["tail_4", 0.29, 0.019, -0.19, 0.010, 0.011], ["tail_4", 0, 0, 0, 0.057, 0.056],
      ["tail_3", 0, 0, 0, 0.083, 0.091], ["tail_2", 0, 0, 0, 0.115, 0.121], ["tail_1", 0, 0, 0, 0.17, 0.17],
      ["pelvis", 0, 0, -0.15, 0.30, 0.28], ["pelvis", 0, 0, 0.08, 0.35, 0.32],
      ["spine", 0, 0, 0, 0.30, 0.28], ["chest", 0, 0, 0, 0.35, 0.36],
      ["neck_1", 0, 0, 0, 0.243, 0.246], ["neck_2", 0, 0, 0, 0.153, 0.159],
      ["head", 0, 0, -0.043, 0.14, 0.144],
    ], { sides: 16, faceMaterial: (row, angle) => Math.sin(angle) < -0.45 ? "markings" : "coat" }),
    tube("coat", [
      ["head", 0, 0.00, -0.15, 0.12, 0.13], ["head", 0, 0.013, 0.01, 0.21, 0.17],
      ["head", 0, -0.018, 0.20, 0.15, 0.12], ["head", 0, -0.041, 0.38, 0.114, 0.071],
    ]),
    tube("markings", [
      ["jaw", 0, 0.02, 0, 0.16, 0.060], ["jaw", 0, -0.007, 0.18, 0.13, 0.061], ["jaw", 0, 0.003, 0.33, 0.105, 0.042],
    ]),
    ...eyes(dragonRig, "head", 0.174, 0.051, 0.114, 0.041),
    ...sides.flatMap(([, sign]) => fang(surface, "ivory", "head", at("head", sign * 0.105, -0.087, 0.29), 0.109)),
    ...limbs.flatMap(leg),
    ...sides.flatMap(([side, sign]) => wing(side, sign)),
  ];
}

export const dragonParts = {
  dragon_crest: () => [-0.069, 0.069].flatMap(x => spine(surface, "markings", "head",
    at("head", x, 0.13, 0.035), [x * 0.52, 0.21, -0.22], 0.075)),
  dragon_plates: () => sides.flatMap(([, sign]) => [["pelvis", 0.24, 0.26], ["spine", 0.23, 0.25], ["chest", 0.26, 0.27]]
    .map(([joint, x, y]) => plate(surface, "markings", joint, at(joint, x * sign, y, 0), [0.123, 0.082, 0.25]))),
  dragon_horns: () => sides.map(([, sign]) => horn(surface, "ivory", "head", at("head", sign * 0.13, 0.12, -0.077),
    [sign * 0.21, 0.26, -0.30], [sign * 0.039, 0.008, -0.047], 0.088)),
  dragon_spines: () => [["neck_2", 0.13], ["neck_1", 0.24], ["chest", 0.33], ["spine", 0.27], ["pelvis", 0.31],
    ["tail_1", 0.14], ["tail_2", 0.11], ["tail_3", 0.08]].map(([joint, y]) =>
    spine(surface, "horn", joint, at(joint, 0, y, -0.025), [0, 0.13 + y * 0.27, -0.15], 0.038 + y * 0.16)),
};

export const dragonEffects = [
  ["wing_l_2", at("wing_l_2", 0.09, 0.095, 0.05), 0.60], ["wing_r_2", at("wing_r_2", -0.09, 0.095, 0.05), 0.60],
  ["chest", at("chest", 0, 0.37, 0.05), 0.51], ["spine", at("spine", 0, 0.29, -0.15), 0.52],
  ["tail_2", at("tail_2", 0, 0.11, -0.11), 0.34],
];
