// Cada pieza devuelve { articulación: superficies } en coordenadas locales de esa articulación.
import { ball, box, pair, rod, sheet, spike, tube } from "./shapes.mjs";

const merge = entries => entries.reduce((result, part) => {
  for (const [joint, surfaces] of Object.entries(part)) (result[joint] ??= []).push(...surfaces);
  return result;
}, {});

const limbs = make => merge(pair((sign, side) => make(sign, side)));

export const organicParts = {
  horns_curved: () => ({ head: pair(sign => tube("accent", [
    [sign * 0.08, 0.17, 0.02, 0.04], [sign * 0.17, 0.25, 0.01, 0.032], [sign * 0.19, 0.34, 0.06, 0.02], [sign * 0.14, 0.39, 0.13, 0.003],
  ])) }),
  horns_straight: () => ({ head: pair(sign => spike("secondary", [sign * 0.07, 0.19, 0.04], [sign * 0.17, 0.44, -0.04], 0.038)) }),
  tusks: () => ({ head: pair(sign => tube("accent", [
    [sign * 0.045, 0.045, 0.11, 0.018], [sign * 0.066, 0.055, 0.16, 0.013], [sign * 0.072, 0.11, 0.17, 0.002],
  ], 5)) }),
  maw: () => ({ head: [
    box("secondary", [0, 0.025, 0.07], [0.19, 0.08, 0.16]),
    box("primary", [0, -0.035, 0.08], [0.2, 0.05, 0.18]),
    ...[-0.07, -0.035, 0, 0.035, 0.07].flatMap(x => [
      spike("accent", [x, 0.06, 0.16], [x, 0.01, 0.17], 0.014),
      spike("accent", [x + 0.015, -0.012, 0.165], [x + 0.015, 0.035, 0.175], 0.012),
    ]),
  ] }),
  claws: () => limbs((sign, side) => ({ [`hand_${side}`]: [-0.035, 0, 0.035].map(z =>
    spike("accent", [sign * 0.025, -0.11, z + 0.015], [sign * 0.02, -0.25, z + 0.07], 0.018)) })),
  brute_hand: () => ({
    forearm_l: [ball("primary", [0.05, -0.13, 0.01], [0.092, 0.15, 0.092])],
    hand_l: [
      ball("primary", [0.02, -0.09, 0.02], [0.11, 0.12, 0.11]),
      ...[-0.06, 0, 0.06].map(x => spike("accent", [x + 0.02, -0.17, 0.07], [x + 0.03, -0.29, 0.14], 0.026)),
    ],
  }),
  hump: () => ({ chest: [
    ball("primary", [0.04, 0.09, -0.13], [0.21, 0.19, 0.17]),
    ball("secondary", [0.11, 0.17, -0.2], [0.09, 0.085, 0.08]),
  ] }),
  growths: () => ({
    chest: [ball("primary", [0.17, 0.15, -0.04], [0.12, 0.11, 0.11]), ball("glow", [0.22, 0.2, 0.02], [0.035]),
      ball("secondary", [-0.11, -0.02, 0.1], [0.075, 0.09, 0.06]), ball("secondary", [-0.08, 0.06, -0.15], [0.1])],
    head: [ball("primary", [-0.08, 0.17, 0], [0.07])],
    thigh_r: [ball("secondary", [-0.06, -0.16, 0.03], [0.075, 0.1, 0.07])],
  }),
  back_spines: () => ({
    chest: [[0.15, -0.12, 0.2], [0.05, -0.14, 0.18], [-0.06, -0.14, 0.14]].map(([y, z, length]) =>
      spike("accent", [0, y, z + 0.02], [0, y + 0.08, z - length], 0.045)),
    spine: [spike("accent", [0, 0.04, -0.1], [0, 0.09, -0.24], 0.035)],
  }),
  bone_plates: () => merge([
    { chest: [box("accent", [0, 0.07, 0.13], [0.24, 0.13, 0.04]), box("accent", [0, -0.07, 0.12], [0.18, 0.09, 0.04])] },
    limbs((sign, side) => ({
      [`shoulder_${side}`]: [ball("accent", [sign * 0.08, 0.02, 0], [0.11, 0.07, 0.11], 6)],
      [`shin_${side}`]: [box("accent", [0, -0.18, 0.07], [0.09, 0.24, 0.035])],
    })),
  ]),
  eyes_glow: () => ({ head: pair(sign => ball("glow", [sign * 0.04, 0.118, 0.122], [0.022, 0.016, 0.016], 6)) }),
  extra_eyes: () => ({
    head: [ball("glow", [0, 0.18, 0.11], [0.032]), ball("glow", [0.09, 0.15, 0.08], [0.019])],
    chest: [[0.1, 0.06, 0.14, 0.034], [-0.07, 0.11, 0.13, 0.024], [0.02, -0.06, 0.13, 0.019]].flatMap(([x, y, z, r]) =>
      [ball("secondary", [x, y, z - 0.015], [r * 1.5]), ball("glow", [x, y, z + r * 0.7], [r])]),
  }),
  tentacles: () => ({ chest: [
    ...pair(sign => tube("secondary", [
      [sign * 0.08, 0.04, -0.1, 0.055], [sign * 0.3, 0.17, -0.2, 0.042], [sign * 0.47, 0.1, -0.08, 0.028], [sign * 0.5, -0.1, 0.13, 0.008],
    ])),
    tube("primary", [[0, -0.05, -0.1, 0.05], [0.07, 0.25, -0.33, 0.036], [-0.02, 0.45, -0.22, 0.022], [0, 0.5, -0.05, 0.006]]),
  ] }),
  demon_tail: () => ({ pelvis: [
    tube("primary", [[0, 0, -0.09, 0.045], [0, -0.22, -0.3, 0.033], [0.07, -0.33, -0.5, 0.022], [0.14, -0.2, -0.64, 0.012]]),
    spike("secondary", [0.14, -0.2, -0.64], [0.19, -0.06, -0.69], 0.05),
  ] }),
  wings: () => ({ chest: merge(pair(sign => {
    const root = [sign * 0.06, 0.08, -0.14];
    const elbow = [sign * 0.42, 0.42, -0.27];
    const tips = [[sign * 0.82, 0.36, -0.3], [sign * 0.69, -0.02, -0.29], [sign * 0.4, -0.2, -0.24], [sign * 0.1, -0.13, -0.16]];
    return { chest: [
      rod("secondary", root, elbow, 0.032, 0.022), ...tips.slice(0, 3).map(tip => rod("secondary", elbow, tip, 0.018, 0.005)),
      ...tips.slice(1).map((tip, i) => sheet("primary", [root, elbow, tips[i], tip])),
    ] };
  })).chest }),
  ember_crown: () => ({ head: [-0.08, -0.03, 0.02, 0.07].map((x, i) =>
    spike("glow", [x, 0.19, -0.04], [x * 1.3, 0.3 + (i % 2) * 0.07, -0.09], 0.028)) }),
  hood: () => ({ head: [
    ball("secondary", [0, 0.13, -0.035], [0.155, 0.165, 0.14]),
    box("secondary", [0, 0.24, 0.085], [0.2, 0.04, 0.09]),
    spike("secondary", [0, 0.2, -0.11], [0, 0.27, -0.27], 0.09),
  ], chest: [ball("secondary", [0, 0.14, -0.03], [0.21, 0.07, 0.16])] }),
  mantle: () => limbs((sign, side) => ({
    [`shoulder_${side}`]: [ball("secondary", [sign * 0.09, 0.04, 0], [0.14, 0.09, 0.14], 6),
      spike("glow", [sign * 0.12, 0.1, 0], [sign * 0.19, 0.25, -0.02], 0.035)],
  })),
  skull: () => ({ head: [
    ball("primary", [0, 0.13, 0], [0.11, 0.115, 0.115]),
    box("primary", [0, 0.038, 0.055], [0.11, 0.06, 0.09]),
    ...pair(sign => ball("secondary", [sign * 0.04, 0.12, 0.092], [0.032, 0.028, 0.02], 6)),
    ...[-0.03, -0.01, 0.01, 0.03].map(x => box("accent", [x, 0.052, 0.102], [0.013, 0.024, 0.008])),
  ], neck: [rod("primary", [0, 0, 0], [0, 0.11, 0], 0.028)] }),
  ribcage: () => ({
    chest: [
      rod("primary", [0, -0.2, -0.045], [0, 0.18, -0.02], 0.026),
      rod("primary", [0, -0.07, 0.11], [0, 0.11, 0.11], 0.022),
      rod("primary", [-0.19, 0.11, 0], [0.19, 0.11, 0], 0.02),
      ...[-0.09, -0.02, 0.05].flatMap(y => pair(sign => tube("primary", [
        [0, y, -0.05, 0.017], [sign * 0.14, y - 0.01, 0, 0.017], [sign * 0.1, y - 0.03, 0.09, 0.015], [0, y - 0.02, 0.11, 0.012],
      ], 5))),
    ],
    spine: [rod("primary", [0, -0.17, -0.02], [0, 0.13, -0.035], 0.028)],
    pelvis: [ball("primary", [0, 0, 0], [0.12, 0.065, 0.07], 6)],
  }),
  bone_limbs: () => limbs((sign, side) => {
    const bone = (end, radius) => [rod("primary", [0, 0, 0], end, radius), ball("accent", [0, 0, 0], [radius * 1.6], 6)];
    return {
      [`shoulder_${side}`]: bone([sign * 0.075, -0.035, 0], 0.022),
      [`upper_arm_${side}`]: bone([sign * 0.099, -0.255, 0.009], 0.026),
      [`forearm_${side}`]: bone([sign * 0.067, -0.219, 0.023], 0.022),
      [`hand_${side}`]: [box("primary", [0, -0.045, 0.012], [0.05, 0.075, 0.05]),
        ...[-0.018, 0.018].map(z => rod("primary", [0, -0.07, z], [0, -0.13, z + 0.02], 0.009))],
      [`thigh_${side}`]: bone([sign * 0.009, -0.406, 0.017], 0.033),
      [`shin_${side}`]: bone([sign * 0.009, -0.385, -0.02], 0.028),
      [`foot_${side}`]: [box("primary", [0, -0.05, 0.05], [0.08, 0.035, 0.18])],
    };
  }),
  beast_spikes: () => ({
    chest: [spike("accent", [0, 0.2, 0.05], [0.02, 0.55, -0.1], 0.07), spike("accent", [0.13, 0.17, -0.08], [0.3, 0.42, -0.23], 0.055)],
    spine: [spike("accent", [0, 0.18, 0], [-0.03, 0.46, -0.16], 0.065)],
    pelvis: [spike("accent", [0, 0.17, 0], [0, 0.39, -0.17], 0.055)],
  }),
  beast_tumors: () => ({
    chest: [ball("secondary", [-0.23, 0.08, 0], [0.13, 0.12, 0.14]), ball("glow", [-0.34, 0.11, 0.04], [0.045])],
    pelvis: [ball("secondary", [0.2, 0.08, -0.03], [0.11]), ball("glow", [0.29, 0.12, 0], [0.033])],
  }),
  shell_tentacles: () => ({ abdomen_2: pair(sign => tube("secondary", [
    [sign * 0.14, 0.12, -0.12, 0.075], [sign * 0.36, 0.42, -0.25, 0.055], [sign * 0.44, 0.6, 0, 0.033], [sign * 0.28, 0.54, 0.25, 0.008],
  ])), thorax: [
    ball("secondary", [0, 0.2, 0.06], [0.13, 0.1, 0.13]), ball("glow", [0, 0.27, 0.14], [0.055]),
    ball("glow", [0.11, 0.24, 0.08], [0.03]),
  ] }),
  acid_sacs: () => ({ abdomen_2: [
    ball("primary", [0, 0.22, -0.18], [0.2, 0.17, 0.23]),
    ...[[0.1, 0.35, -0.14, 0.07], [-0.09, 0.34, -0.26, 0.055], [0, 0.34, -0.03, 0.045]].map(([x, y, z, r]) => ball("glow", [x, y, z], [r])),
  ] }),
  crawler_body: () => ({
    head: [ball("primary", [0, 0, 0.02], [0.12, 0.1, 0.12]),
      ...pair(sign => ball("glow", [sign * 0.055, 0.05, 0.11], [0.028])),
      ...pair(sign => tube("accent", [[sign * 0.07, -0.03, 0.09, 0.025], [sign * 0.13, -0.05, 0.19, 0.016], [sign * 0.04, -0.07, 0.25, 0.002]], 5))],
    ...Object.fromEntries([1, 2, 3, 4].map(i => [`segment_${i}`, [
      ball(i % 2 ? "secondary" : "primary", [0, 0, 0], [0.19 - i * 0.025, 0.15 - i * 0.018, 0.16]),
      spike("accent", [0, 0.1 - i * 0.012, 0], [0, 0.23 - i * 0.02, -0.07], 0.03),
      ...pair(sign => rod("secondary", [sign * 0.1, -0.03, 0], [sign * (0.29 - i * 0.02), -0.15 + i * 0.01, 0.05], 0.024, 0.008)),
    ]])),
  }),
  plant_body: () => ({
    root: [ball("secondary", [0, 0.04, 0], [0.24, 0.07, 0.24]),
      ...[0, 1, 2, 3, 4].map(i => spike("secondary", [0, 0.04, 0],
        [Math.cos(i * 1.257) * 0.43, 0.01, Math.sin(i * 1.257) * 0.43], 0.055))],
    core: [tube("primary", [[0, -0.42, 0, 0.065], [0.035, -0.17, 0.015, 0.05], [-0.02, 0.09, 0, 0.042], [0, 0.34, 0, 0.035]])],
    branch_l: [sheet("primary", [[-0.1, 0, 0], [0.1, 0.16, 0.08], [0.34, 0.13, 0], [0.14, -0.02, -0.08]]), rod("secondary", [-0.14, 0, 0], [0.2, 0.09, 0], 0.014)],
    branch_r: [sheet("primary", [[0.1, -0.09, 0], [-0.1, 0.07, 0.08], [-0.33, 0.01, 0], [-0.13, -0.12, -0.08]]), rod("secondary", [0.14, -0.09, 0], [-0.18, -0.01, 0], 0.014)],
    crown: [ball("glow", [0, 0.06, 0.03], [0.1]),
      ...[0, 1, 2, 3, 4, 5].map(i => ball("accent",
        [Math.cos(i * 1.047) * 0.15, 0.06 + Math.sin(i * 1.047) * 0.15, 0], [0.085, 0.085, 0.035], 6))],
  }),
  crystal_wall: () => ({
    root: [box("secondary", [0, 0.06, 0], [0.98, 0.12, 0.3])],
    core: [[-0.36, 0.34, 0.11, 0.05], [-0.17, 0.62, 0.13, -0.04], [0.04, 0.82, 0.15, 0.02], [0.25, 0.55, 0.13, -0.03], [0.41, 0.3, 0.09, 0.05]]
      .map(([x, height, radius, z], i) => tube(i % 2 ? "primary" : "accent",
        [[x, -0.4, z, radius], [x, -0.4 + height * 0.8, z, radius * 0.85], [x + 0.02, -0.4 + height, z, 0.004]], 5)),
    crown: [ball("glow", [0.04, -0.2, 0.17], [0.045, 0.08, 0.03], 5)],
  }),
};
