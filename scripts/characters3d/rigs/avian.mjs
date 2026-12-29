import { claw, horn } from "../components/natural-parts.mjs";
import { defineRig, eyes, sides, wingJoints } from "./creature-rig.mjs";

const joints = [
  ["root", null, [0, 0, 0]],
  ["pelvis", "root", [0, 0.75, -0.23]],
  ["spine", "pelvis", [0, 0.10, 0.22]],
  ["chest", "spine", [0, 0.14, 0.24]],
  ["neck_1", "chest", [0, 0.20, 0.13]],
  ["neck_2", "neck_1", [0, 0.18, 0.12]],
  ["head", "neck_2", [0, 0.16, 0.07]],
  ["beak_upper", "head", [0, -0.016, 0.14]],
  ["beak_lower", "head", [0, -0.071, 0.12]],
  ...wingJoints({ x: 0.16, y: 0.09, z: -0.03, middle: 0.39, outer: 0.38 }),
  ...sides.flatMap(([side, sign]) => [
    [`leg_${side}_1`, "pelvis", [0.115 * sign, -0.09, 0.08]],
    [`leg_${side}_2`, `leg_${side}_1`, [0.020 * sign, -0.34, -0.08]],
    [`foot_${side}`, `leg_${side}_2`, [0.01 * sign, -0.26, 0.12]],
  ]),
  ["tail_1", "pelvis", [0, -0.01, -0.16]],
  ["tail_2", "tail_1", [0, -0.045, -0.24]],
];

export const avianRig = defineRig("avian", joints, [
  ["socket_head", "head", [0, 0.16, 0]],
  ["socket_beak", "beak_upper", [0, 0, 0.10]],
  ["socket_back", "chest", [0, 0.16, 0]],
  ["socket_tail", "tail_2", [0, 0, 0]],
  ...sides.map(([side]) => [`socket_wing_${side}`, `wing_${side}_3`, [0, 0, 0]]),
]);
const { at, surface, tube } = avianRig;

function wing(side, sign) {
  const names = [1, 2, 3].map(i => `wing_${side}_${i}`);
  const [inner, middle, outer] = names;
  const leading = tube("coat", [
    [inner, 0, 0, 0, 0.12, 0.22],
    [middle, -0.06 * sign, 0, 0, 0.09, 0.21, [inner, middle, 0.52]],
    [outer, -0.15 * sign, 0, 0, 0.048, 0.14, [middle, outer, 0.35]],
    [outer, 0.12 * sign, 0, -0.08, 0.014, 0.055],
  ]);
  return [leading, ...Array.from({ length: 12 }, (_, index) => {
    const name = names[Math.min(2, Math.floor(index / 4))];
    const x = (index % 4) * 0.082 * sign;
    const spread = (0.10 + index * 0.016) * sign;
    return tube(index % 3 === 0 ? "markings" : "coat", [
      [name, x - 0.05 * sign, -0.025, 0.04, 0.061, 0.025],
      [name, x + spread * 0.56, -0.030, -0.24, 0.068, 0.024],
      [name, x + spread, -0.037, -0.40 - index * 0.013, 0.012, 0.009],
    ]);
  })];
}

function leg(side) {
  const upper = `leg_${side}_1`;
  const lower = `leg_${side}_2`;
  const foot = `foot_${side}`;
  return [
    tube("coat", [[upper, 0, 0.14, 0, 0.095, 0.105], [upper, 0, -0.19, -0.04, 0.067, 0.067], [lower, 0, 0.08, 0.02, 0.040, 0.040]]),
    tube("horn", [[lower, 0, 0.08, 0.02, 0.032, 0.030], [lower, 0, -0.10, 0.023, 0.032, 0.031], [foot, 0, 0, 0, 0.037, 0.038]]),
    tube("horn", [[foot, 0, 0, -0.05, 0.037, 0.035], [foot, 0, -0.009, 0.11, 0.052, 0.025]]),
  ];
}

export function avianBody() {
  return [
    tube("coat", [
      ["pelvis", 0, 0, -0.18, 0.092, 0.10], ["pelvis", 0, 0, -0.04, 0.19, 0.18],
      ["spine", 0, 0, 0, 0.235, 0.24], ["chest", 0, 0, 0.08, 0.23, 0.235],
      ["neck_1", 0, 0, 0.01, 0.122, 0.133], ["neck_2", 0, 0, 0, 0.091, 0.092],
    ], { sides: 14, faceMaterial: (row, angle) => Math.sin(angle) < -0.37 ? "markings" : "coat" }),
    tube("coat", [
      ["head", 0, -0.04, -0.13, 0.088, 0.10], ["head", 0, 0, -0.05, 0.153, 0.145],
      ["head", 0, -0.003, 0.075, 0.135, 0.13], ["head", 0, -0.027, 0.15, 0.071, 0.066],
    ], { faceMaterial: (row, angle) => Math.sin(angle) < -0.12 ? "markings" : "coat" }),
    ...eyes(avianRig, "head", 0.101, 0.027, 0.096, 0.042),
    ...sides.flatMap(([side, sign]) => [...wing(side, sign), ...leg(side)]),
  ];
}

export const avianParts = {
  falcon_hook: () => beak(0.25),
  falcon_short: () => beak(0.15),
  falcon_crest: () => [-1, 0, 1].flatMap(index => tube("markings", [
    ["head", index * 0.045, 0.115, -0.055, 0.041, 0.018],
    ["head", index * 0.070, 0.184, -0.17, 0.035, 0.015],
    ["head", index * 0.085, 0.19 - Math.abs(index) * 0.04, -0.30, 0.004, 0.004],
  ])),
  falcon_fan: () => [-3, -2, -1, 0, 1, 2, 3].flatMap(index => tube(index % 2 ? "coat" : "markings", [
    ["tail_1", index * 0.016, 0, 0.06, 0.048, 0.021],
    ["tail_2", index * 0.04, 0, 0.07, 0.061, 0.020, ["tail_1", "tail_2", 0.6]],
    ["tail_2", index * 0.10, -0.028, -0.45 + Math.abs(index) * 0.047, 0.023, 0.012],
  ])),
  falcon_talons: () => sides.flatMap(([side]) => [-1, 0, 1].flatMap(toe => {
    const foot = `foot_${side}`;
    return claw(surface, "claw", foot, at(foot, toe * 0.037, 0.008, 0.074), toe, 0.092);
  })),
};

function beak(length) {
  return [
    horn(surface, "ivory", "beak_upper", at("beak_upper"), [0, -0.080, length], [0, 0.026, 0.034], 0.071),
    horn(surface, "horn", "beak_lower", at("beak_lower"), [0, -0.020, length * 0.75], [0, -0.020, 0.01], 0.057),
  ];
}

export const avianEffects = [
  ["wing_l_2", at("wing_l_2", 0.10, 0.01, -0.19), 0.48], ["wing_r_2", at("wing_r_2", -0.10, 0.01, -0.19), 0.48],
  ["tail_2", at("tail_2", 0, 0.05, -0.18), 0.43],
];
