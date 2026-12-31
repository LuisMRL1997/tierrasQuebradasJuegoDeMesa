import { defineRig, eyes, sides } from "./creature-rig.mjs";
import { clip, cycle, lift, pitch, pulse, ramp, roll, yaw } from "./creature-motion.mjs";

const limbs = ["f", "b"].flatMap(end => sides.map(([side, sign]) => ({ id: `${end}${side}`, sign, front: end === "f" })));

const joints = [
  ["root", null, [0, 0, 0]], ["pelvis", "root", [0, 0.28, -0.24]], ["chest", "pelvis", [0, 0.01, 0.36]],
  ["neck", "chest", [0, 0.02, 0.14]], ["head", "neck", [0, 0.03, 0.12]], ["jaw", "head", [0, -0.07, 0.07]],
  ...limbs.flatMap(({ id, sign, front }) => [
    [`upper_${id}`, front ? "chest" : "pelvis", [0.15 * sign, -0.07, 0]],
    [`paw_${id}`, `upper_${id}`, [0.03 * sign, -0.16, 0.02]],
  ]),
  ["tail_1", "pelvis", [0, -0.02, -0.22]], ["tail_2", "tail_1", [0, -0.08, -0.26]],
  ["tail_3", "tail_2", [0, -0.08, -0.26]], ["tail_4", "tail_3", [0, -0.03, -0.26]],
];
const sockets = [
  ["socket_head", "head", [0, 0.16, 0]], ["socket_jaw", "jaw", [0, 0, 0.16]],
  ["socket_back", "chest", [0, 0.2, -0.12]], ["socket_neck", "neck", [0, 0, 0]],
];

export const rodentRig = defineRig("rodent", joints, sockets);
const { at, tube, surface } = rodentRig;

// La rata es alargada, de hocico largo, orejas pequeñas y cola gruesa; el ratón es redondeado,
// de hocico corto, orejas grandes y cola fina.
const anatomies = {
  rat: { girth: 1, rump: 0.20, muzzle: 0.21, snout: 0.022, ear: 0.072, earSpread: 0.11, tail: 0.042, eye: 0.022, foot: 1 },
  mouse: { girth: 1.12, rump: 0.21, muzzle: 0.12, snout: 0.016, ear: 0.135, earSpread: 0.13, tail: 0.02, eye: 0.033, foot: 0.75 },
};

function body(anatomy) {
  const { girth, rump, muzzle, snout, ear, earSpread, tail, eye, foot } = anatomies[anatomy];
  const belly = (row, angle) => Math.sin(angle) < -0.55 ? "markings" : "coat";
  const torso = surface("coat", [
    [...at("pelvis", 0, 0, -0.24), 0.07, 0.07, "pelvis"],
    [...at("pelvis", 0, 0.01, -0.12), rump * 0.88, rump * 0.9, "pelvis"],
    [...at("pelvis", 0, 0.02, 0.04), rump, rump * girth * 0.92, "pelvis"],
    [...at("pelvis", 0, 0.01, 0.22), 0.17 * girth, 0.17 * girth, ["pelvis", "chest", 0.5]],
    [...at("chest"), 0.16 * girth, 0.165 * girth, "chest"],
    [...at("neck"), 0.12 * girth, 0.12 * girth, "neck"],
    [...at("head"), 0.11 * girth, 0.11, "head"],
  ], { sides: 16, faceMaterial: belly });
  const face = surface("coat", [
    [...at("head", 0, 0, -0.03), 0.11 * girth, 0.105, "head"],
    [...at("head", 0, -0.005, 0.07), 0.085 * girth, 0.085, "head"],
    [...at("head", 0, -0.03, 0.07 + muzzle * 0.6), snout * 2.4, snout * 2.1, "head"],
    [...at("head", 0, -0.038, 0.07 + muzzle), snout, snout, "head"],
  ], { sides: 12, faceMaterial: belly });
  const nose = tube("inner_ear", [
    ["head", 0, -0.038, 0.06 + muzzle, snout * 1.1, snout * 1.1],
    ["head", 0, -0.038, 0.085 + muzzle, snout * 0.7, snout * 0.7],
  ]);
  const lower = tube("markings", [
    ["jaw", 0, 0, -0.03, 0.05 * girth, 0.024], ["jaw", 0, -0.002, muzzle * 0.55, snout * 1.5, 0.012],
  ]);
  const ears = sides.flatMap(([, sign]) => [
    tube("coat", [
      ["head", sign * 0.07, 0.07, -0.02, ear * 0.35, 0.02],
      ["head", sign * earSpread, 0.07 + ear * 0.75, -0.035, ear * 0.85, 0.017],
      ["head", sign * earSpread * 1.08, 0.07 + ear * 1.55, -0.045, ear * 0.35, 0.01],
    ], { sides: 12 }),
    tube("inner_ear", [
      ["head", sign * earSpread * 0.94, 0.07 + ear * 0.45, -0.012, ear * 0.32, 0.006],
      ["head", sign * earSpread, 0.07 + ear * 0.82, -0.014, ear * 0.62, 0.006],
      ["head", sign * earSpread * 1.05, 0.07 + ear * 1.25, -0.024, ear * 0.3, 0.005],
    ], { sides: 10 }),
  ]);
  const whiskers = sides.flatMap(([, sign]) => [-0.035, 0, 0.035].map(spread => tube("glint", [
    ["head", sign * 0.03, -0.035, muzzle, 0.0025, 0.0025],
    ["head", sign * (muzzle + 0.09), -0.035 + spread, muzzle - 0.03, 0.0012, 0.0012],
  ], { sides: 4 })));
  const legs = limbs.flatMap(({ id, sign, front }) => {
    const upper = `upper_${id}`;
    const paw = `paw_${id}`;
    const haunch = front ? 0.052 : 0.092;
    return [
      tube("coat", [
        [upper, -0.03 * sign, 0.05, 0, haunch * 0.8, haunch],
        [upper, 0.01 * sign, -0.02, 0, haunch, haunch * 1.15],
        [upper, 0.025 * sign, -0.11, front ? 0 : -0.03, 0.034, 0.036, [upper, paw, 0.5]],
        [paw, 0, 0.01, 0, 0.024, 0.026],
      ]),
      tube("inner_ear", [
        [paw, 0, 0.005, -0.03, 0.026 * foot, 0.022], [paw, 0, -0.022, 0.035, 0.036 * foot, 0.018],
        [paw, 0, -0.033, 0.035 + 0.06 * foot, 0.03 * foot, 0.008],
      ], { sides: 8 }),
    ];
  });
  const tailShape = tube("inner_ear", [
    ["pelvis", 0, -0.01, -0.21, tail * 1.4, tail * 1.4],
    ...[1, 2, 3, 4].map((index, order) => [`tail_${index}`, 0, 0, 0, tail * (1 - order * 0.2), tail * (1 - order * 0.2)]),
    ["tail_4", 0, -0.005, -0.3, 0.006, 0.006],
  ], { sides: 8 });
  return [torso, face, nose, lower, tailShape, ...ears, ...whiskers, ...legs,
    ...eyes(rodentRig, "head", 0.068 * girth, 0.03, 0.055, eye)];
}

export const rodentBodies = { rat: () => body("rat"), mouse: () => body("mouse") };
export const rodentEffects = [
  ["pelvis", at("pelvis", 0, 0.24, 0), 0.22], ["chest", at("chest", 0, 0.24, 0), 0.22], ["tail_3", at("tail_3", 0, 0.08, 0), 0.16],
];

// Las patas giran desde la cadera y la zarpa compensa el giro para quedar apoyada.
const step = angle => limbs.flatMap(({ id, sign, front }) => {
  const swing = t => angle(t, front === (sign === 1) ? 0 : Math.PI);
  return [pitch(`upper_${id}`, swing), pitch(`paw_${id}`, t => -swing(t))];
});
const tailSway = (amount, speed = 1) => [1, 2, 3, 4].map(index => yaw(`tail_${index}`, t => cycle(t * speed, -index * 0.9) * amount));
const move = (height, forward) => ["root", t => [0, height(t), forward(t)], "translation"];

export const rodentMotion = {
  idle: clip(2.1, ...tailSway(0.13), pitch("head", t => cycle(t * 2) * 0.05), yaw("neck", t => cycle(t) * 0.14),
    pitch("jaw", t => Math.max(0, cycle(t * 6)) * 0.05)),
  walk: clip(0.62, lift(t => Math.abs(cycle(t)) * 0.02), ...step((t, phase) => cycle(t, phase) * 0.5),
    ...tailSway(0.2), pitch("head", t => cycle(t * 2) * 0.04)),
  attack: clip(0.66, move(t => 0.07 * pulse(t), t => 0.22 * pulse(t)), pitch("neck", t => -0.3 * pulse(Math.min(1, t * 1.6))),
    pitch("head", t => 0.28 * pulse(t)), pitch("jaw", t => 0.65 * pulse(t)), ...tailSway(0.25)),
  hit: clip(0.48, move(t => 0.04 * pulse(t), t => -0.14 * pulse(t)), pitch("neck", t => -0.35 * pulse(t)),
    pitch("head", t => -0.2 * pulse(t)), ...tailSway(0.3, 2)),
  death: clip(1.2, lift(t => -0.06 * ramp(t)),
    ...limbs.flatMap(({ id, sign }) => [roll(`upper_${id}`, t => sign * 1.25 * ramp(t)),
      roll(`paw_${id}`, t => -sign * 1.25 * ramp(t))]),
    pitch("neck", t => 0.12 * ramp(t)), pitch("jaw", t => 0.25 * ramp(t)), yaw("head", t => 0.3 * ramp(t)),
    ...[1, 2, 3, 4].map(index => yaw(`tail_${index}`, t => 0.25 * ramp(t)))),
};
