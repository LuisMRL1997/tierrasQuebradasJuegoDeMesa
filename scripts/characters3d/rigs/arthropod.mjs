import { claw, horn, plate, spine } from "../components/natural-parts.mjs";
import { defineRig, eyes, sides } from "./creature-rig.mjs";

const joints = [
  ["root", null, [0, 0, 0]],
  ["abdomen_1", "root", [0, 0.57, -0.51]],
  ["abdomen_2", "abdomen_1", [0, 0.018, 0.27]],
  ["thorax", "abdomen_2", [0, 0.05, 0.47]],
  ["head", "thorax", [0, -0.018, 0.37]],
  ...sides.flatMap(([side, sign]) => [
    [`mandible_${side}`, "head", [sign * 0.12, -0.07, 0.16]],
    [`antenna_${side}`, "head", [sign * 0.11, 0.095, 0.11]],
    ...[0.24, 0.0, -0.24, -0.47].flatMap((z, index) => {
      const leg = `leg_${side}_${index + 1}`;
      return [
        [`${leg}a`, "thorax", [0.20 * sign, -0.10, z]],
        [`${leg}b`, `${leg}a`, [0.37 * sign, 0.10, z * 0.43]],
        [`${leg}c`, `${leg}b`, [0.22 * sign, -0.57, z * 0.27]],
      ];
    }),
  ]),
];

export const arthropodRig = defineRig("arthropod", joints, [
  ["socket_head", "head", [0, 0.12, 0.10]],
  ["socket_back", "abdomen_2", [0, 0.28, 0]],
]);
const { at, surface, tube } = arthropodRig;

function insectLeg(side, sign, index) {
  const [upper, lower, foot] = ["a", "b", "c"].map(segment => `leg_${side}_${index}${segment}`);
  return [
    tube("coat", [
      [upper, 0, 0, 0, 0.097, 0.091], [upper, 0.18 * sign, 0.06, 0, 0.073, 0.075],
      [lower, -0.05 * sign, 0, 0, 0.053, 0.056, [upper, lower, 0.52]],
      [lower, 0.082 * sign, -0.14, 0, 0.062, 0.065], [foot, 0, 0.07, 0.01, 0.029, 0.033, [lower, foot, 0.30]],
      [foot, 0.027 * sign, 0, 0.03, 0.032, 0.031],
    ]),
    claw(surface, "claw", foot, at(foot, 0.024 * sign, 0.018, 0.029), sign, 0.07),
  ];
}

export function arthropodBody() {
  return [
    tube("coat", [
      ["abdomen_1", 0, 0, -0.38, 0.095, 0.092], ["abdomen_1", 0, 0, -0.20, 0.31, 0.21],
      ["abdomen_2", 0, 0, -0.06, 0.42, 0.24], ["abdomen_2", 0, 0, 0.26, 0.34, 0.185],
      ["thorax", 0, 0, 0, 0.31, 0.21], ["thorax", 0, 0, 0.26, 0.23, 0.18],
      ["head", 0, 0.005, 0.10, 0.205, 0.15], ["head", 0, -0.015, 0.22, 0.135, 0.078],
    ], { sides: 16 }),
    ...eyes(arthropodRig, "head", 0.152, 0.035, 0.13, 0.045),
    ...sides.flatMap(([side, sign]) => {
      const mandible = `mandible_${side}`;
      const antenna = `antenna_${side}`;
      return [
        horn(surface, "ivory", mandible, at(mandible), [-sign * 0.08, -0.03, 0.34], [sign * 0.12, 0, 0.06], 0.068),
        horn(surface, "horn", antenna, at(antenna), [sign * 0.25, 0.26, 0.26], [-sign * 0.065, 0.072, 0.012], 0.035),
        ...[1, 2, 3].flatMap(index => insectLeg(side, sign, index)),
      ];
    }),
  ];
}

function shell(ridged) {
  return sides.flatMap(([, sign]) => {
    const base = [
      plate(surface, "markings", "abdomen_2", at("abdomen_2", sign * 0.183, 0.16, -0.14), [0.17, 0.16, 0.56]),
      plate(surface, "coat", "thorax", at("thorax", sign * 0.113, 0.15, 0.022), [0.15, 0.11, 0.25]),
    ];
    if (!ridged) return base;
    return [...base, ...[-0.36, -0.15, 0.06].map(z =>
      plate(surface, "horn", "abdomen_2", at("abdomen_2", sign * 0.20, 0.27, z), [0.15, 0.09, 0.085]))];
  });
}

export const arthropodParts = {
  beetle_carapace: () => shell(false),
  beetle_ridged: () => shell(true),
  beetle_spines: () => sides.flatMap(([, sign]) => [-0.48, -0.26, -0.04, 0.18].map((z, index) =>
    spine(surface, "horn", "abdomen_2", at("abdomen_2", sign * 0.27, 0.17, z),
      [sign * 0.24, 0.19 - index * 0.014, -0.12], 0.085))),
  beetle_horn: () => horn(surface, "horn", "head", at("head", 0, 0.098, 0.075),
    [0, 0.30, 0.54], [0, -0.055, 0.085], 0.114),
};

export const arthropodEffects = [
  ["thorax", at("thorax", 0, 0.21, 0), 0.40], ["abdomen_2", at("abdomen_2", 0.24, 0.18, -0.27), 0.39],
  ["abdomen_2", at("abdomen_2", -0.24, 0.18, -0.27), 0.39],
];
