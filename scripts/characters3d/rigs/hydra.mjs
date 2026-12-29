import { fang, spine } from "../components/natural-parts.mjs";
import { defineRig, eyes, sides } from "./creature-rig.mjs";

export const hydraChains = [
  [0, 1.05, 0.34], [0.59, 0.78, 0.22], [-0.59, 0.78, 0.22], [0.90, 0.45, 0.03], [-0.90, 0.45, 0.03],
].map(([x, height, z], index) => ({
  names: [`neck_${index + 1}a`, `neck_${index + 1}b`, `head_${index + 1}`, `jaw_${index + 1}`],
  x, height, z,
}));

const joints = [
  ["root", null, [0, 0, 0]],
  ["body_1", "root", [0, 0.33, -0.39]],
  ["body_2", "body_1", [0, 0.095, 0.41]],
  ["chest", "body_2", [0, 0.12, 0.46]],
  ["tail_1", "body_1", [0.08, -0.12, -0.49]],
  ["tail_2", "tail_1", [0.26, -0.065, -0.31]],
  ["tail_3", "tail_2", [0.42, 0.055, -0.10]],
  ...hydraChains.flatMap(({ names: [a, b, head, jaw], x, height, z }) => [
    [a, "chest", [x * 0.29, -Math.abs(x) * 0.38, 0.07]],
    [b, a, [x * 0.67, height * 0.54, z * 0.17]],
    [head, b, [x * 0.31, height * 0.46, 0.15 + z * 0.51]],
    [jaw, head, [0, -0.082, 0.064]],
  ]),
];

export const hydraRig = defineRig("hydra", joints, [
  ["socket_back", "body_2", [0, 0.23, 0]],
  ...hydraChains.map(({ names: [, , head] }, index) => [`socket_head_${index + 1}`, head, [0, 0.14, 0.08]]),
]);
const { at, surface, tube } = hydraRig;

export function hydraWaterBody() {
  return tube("coat", [
    ["tail_3", 0.35, 0.08, 0.19, 0.008, 0.012],
    ["tail_3", 0.12, 0.005, 0.018, 0.069, 0.077],
    ["tail_2", 0, 0, 0, 0.104, 0.105], ["tail_1", 0, 0, 0.028, 0.15, 0.162],
    ["body_1", 0.01, 0, -0.18, 0.25, 0.27], ["body_1", 0, 0, 0.12, 0.36, 0.29],
    ["body_2", 0, 0, 0.10, 0.39, 0.36], ["chest", 0, -0.023, 0.10, 0.34, 0.33],
    ["chest", 0, -0.06, 0.32, 0.21, 0.25], ["chest", 0, -0.09, 0.40, 0.084, 0.08],
  ], { sides: 16, faceMaterial: (row, angle) => Math.sin(angle) < -0.45 ? "markings" : "coat" });
}

export function hydraHeadBase() {
  return tube("markings", [
    ["root", 0, 0.045, 0.53, 0.20, 0.17],
    ["chest", 0, -0.32, 0.03, 0.23, 0.21],
    ["chest", 0, -0.10, 0.06, 0.22, 0.20],
    ["chest", 0, 0.03, 0.07, 0.16, 0.16],
  ]);
}

export function hydraHeadSurfaces({ names: [a, b, head, jaw], x }) {
  const size = Math.abs(x) > 0.8 ? 0.79 : 1;
  return [
    tube("coat", [
      [a, 0, -0.11, 0, 0.178, 0.18], [a, 0, 0.06, 0, 0.168, 0.17],
      [b, 0, 0, 0, 0.122 * size, 0.128 * size, [a, b, 0.52]],
      [head, 0, -0.095, -0.025, 0.101 * size, 0.111 * size, [b, head, 0.42]],
      [head, 0, 0.005, 0, 0.119 * size, 0.117 * size],
    ], { faceMaterial: (row, angle) => Math.sin(angle) < -0.35 ? "markings" : "coat" }),
    tube("coat", [
      [head, 0, 0.004, -0.094, 0.077 * size, 0.075],
      [head, 0, 0.014, 0.025, 0.147 * size, 0.126],
      [head, 0, -0.003, 0.146, 0.132 * size, 0.091],
      [head, 0, -0.02, 0.30, 0.070 * size, 0.049],
    ]),
    tube("markings", [[jaw, 0, 0, 0, 0.12 * size, 0.044], [jaw, 0, -0.03, 0.11, 0.105 * size, 0.037],
      [jaw, 0, -0.022, 0.23, 0.055 * size, 0.022]]),
    ...eyes(hydraRig, head, 0.111 * size, 0.043, 0.132, 0.032),
    spine(surface, "markings", head, at(head, 0, 0.10, 0.04), [0, 0.139, -0.17], 0.083),
    ...sides.flatMap(([, sign]) => fang(surface, "ivory", head, at(head, sign * 0.081 * size, -0.048, 0.235), 0.105)),
  ];
}

export const hydraEffects = [
  ["body_2", at("body_2", 0.24, 0.23, -0.15), 0.54], ["body_2", at("body_2", -0.24, 0.23, -0.15), 0.54],
  ["chest", at("chest", 0, 0.17, 0.17), 0.45],
];
