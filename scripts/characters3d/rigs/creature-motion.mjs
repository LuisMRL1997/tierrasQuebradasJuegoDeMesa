import { sides } from "./creature-rig.mjs";
import { hydraChains } from "./hydra.mjs";

export const cycle = (t, phase = 0) => Math.sin(2 * Math.PI * t + phase);
export const pulse = t => Math.sin(Math.PI * t) ** 2;
export const ramp = t => t * t * (3 - 2 * t);
const rotation = (axis, angle) => t => {
  const half = angle(t) / 2;
  return [...[0, 1, 2].map(i => i === axis ? Math.sin(half) : 0), Math.cos(half)];
};
export const pitch = (name, angle) => [name, rotation(0, angle)];
export const yaw = (name, angle) => [name, rotation(1, angle)];
export const roll = (name, angle) => [name, rotation(2, angle)];
const yawRoll = (name, yawAngle, rollAngle) => [name, t => {
  const [x, y] = [yawAngle(t) / 2, rollAngle(t) / 2];
  return [Math.sin(x) * Math.sin(y), Math.sin(x) * Math.cos(y),
    Math.cos(x) * Math.sin(y), Math.cos(x) * Math.cos(y)];
}];
export const lift = height => ["root", t => [0, height(t), 0], "translation"];
export const clip = (duration, ...tracks) => ({ duration, tracks });

function wings(flap, tuck) {
  return sides.flatMap(([side, sign]) => [
    roll(`wing_${side}_1`, t => sign * flap(t)),
    roll(`wing_${side}_2`, t => sign * flap(Math.max(0, t - 0.07)) * 0.36),
    yaw(`wing_${side}_3`, t => sign * tuck(t)),
  ]);
}

function flight({ dragon = false } = {}) {
  const idleWings = wings(t => -0.42 + cycle(t) * 0.033, t => 0.86 + cycle(t) * 0.05);
  const altitude = dragon ? 0.72 : 0.84;
  const legs = dragon ? ["upper_fl", "upper_fr", "upper_bl", "upper_br"] : ["leg_l_1", "leg_r_1"];
  return {
    idle: clip(2.7, ...idleWings, pitch("neck_1", t => cycle(t) * 0.043), yaw("head", t => cycle(t) * 0.085)),
    takeoff: clip(1.38, lift(t => ramp(t) * altitude),
      pitch("root", t => -0.24 * pulse(t)),
      ...wings(t => -0.42 * (1 - ramp(t)) + cycle(2 * t) * 0.69 * ramp(t), t => 0.86 * (1 - ramp(t))),
      ...legs.map(name => pitch(name, t => ramp(t) * 0.51))),
    fly: clip(dragon ? 1.18 : 0.93, lift(t => altitude + cycle(t, -0.4) * 0.09),
      ...wings(t => cycle(t) * (dragon ? 0.66 : 0.83), t => 0.10 + cycle(t, 0.8) * 0.25),
      pitch("tail_2", t => cycle(t, 0.7) * 0.12), ...legs.map(name => pitch(name, () => 0.51))),
    land: clip(1.44, lift(t => altitude * (1 - ramp(t))),
      pitch("root", t => -0.20 * pulse(t)),
      ...wings(t => cycle(2 * t) * 0.53 * (1 - ramp(t)) - 0.42 * ramp(t), t => 0.86 * ramp(t)),
      ...legs.map(name => pitch(name, t => 0.51 * (1 - ramp(t))))),
  };
}

export const avianMotion = {
  ...flight(),
  attack: clip(0.93, lift(t => 0.24 * pulse(t)), pitch("neck_1", t => 0.43 * pulse(t)),
    pitch("neck_2", t => 0.25 * pulse(t)), pitch("beak_upper", t => -0.16 * pulse(t)),
    pitch("beak_lower", t => 0.32 * pulse(t)), ...wings(t => -0.42 + 0.66 * pulse(t), t => 0.86 - 0.50 * pulse(t))),
  fall: clip(1.15, lift(t => 0.78 * (1 - ramp(t)) + 0.20 * ramp(t)), roll("root", t => -1.26 * ramp(t)),
    pitch("head", t => 0.33 * ramp(t)), ...wings(t => -0.62 * ramp(t), t => 0.82 * ramp(t))),
};

const insectLegs = sides.flatMap(([side, sign]) => [1, 2, 3, 4].map(index => ({
  name: `leg_${side}_${index}`, sign, phase: (index + (sign === 1 ? 0 : 1)) * Math.PI,
})));

export const arthropodMotion = {
  idle: clip(2.2, yaw("antenna_l", t => cycle(t) * 0.16), yaw("antenna_r", t => cycle(t, 0.6) * 0.16),
    pitch("head", t => cycle(t, 0.4) * 0.05)),
  walk: clip(0.86, ...insectLegs.flatMap(({ name, sign, phase }) => [
    yawRoll(`${name}a`, t => sign * cycle(t, phase) * 0.27,
      t => sign * Math.max(0, cycle(t, phase + Math.PI / 2)) * 0.18),
    roll(`${name}b`, t => -sign * Math.max(0, cycle(t, phase + Math.PI / 2)) * 0.29),
  ])),
  attack: clip(0.78, pitch("thorax", t => -0.16 * pulse(t)), pitch("head", t => 0.25 * pulse(t)),
    ...sides.map(([side, sign]) => yaw(`mandible_${side}`, t => sign * 0.59 * pulse(Math.min(1, t * 1.5))))),
  hit: clip(0.50, roll("thorax", t => 0.25 * pulse(t)), pitch("head", t => -0.32 * pulse(t))),
  death: clip(1.24, lift(t => 0.86 * ramp(t)), roll("root", t => 2.90 * ramp(t)),
    ...insectLegs.map(({ name, sign }) => roll(`${name}b`, t => -sign * 0.72 * ramp(t)))),
};

const neckIdle = hydraChains.map(({ names: [joint] }, index) => yaw(joint, t => 0.10 * cycle(t, index * 0.74)));
const headAttacks = Object.fromEntries(hydraChains.slice(0, 3).map(({ names: [a, b, head, jaw] }, index) => [
  `attack_head_${index + 1}`, clip(1.02,
    pitch(a, t => 0.49 * pulse(t)), pitch(b, t => 0.42 * pulse(t)),
    pitch(head, t => -0.34 * pulse(t)), pitch(jaw, t => 0.67 * pulse(Math.min(1, t * 1.33)))),
]));

export const hydraMotion = {
  idle: clip(3.1, yaw("tail_3", t => cycle(t) * 0.15), ...neckIdle),
  walk: clip(1.44, yaw("body_1", t => cycle(t) * 0.17), yaw("body_2", t => cycle(t, -0.7) * 0.28),
    yaw("chest", t => cycle(t, -1.15) * 0.18),
    ...[1, 2, 3].map(i => yaw(`tail_${i}`, t => cycle(t, i * 0.8) * 0.25)), ...neckIdle),
  ...headAttacks,
  hit: clip(0.52, pitch("chest", t => -0.20 * pulse(t)),
    ...hydraChains.map(({ names: [joint] }, index) => roll(joint, t => (index % 2 ? 0.28 : -0.28) * pulse(t)))),
  death: clip(1.85, lift(t => 0.26 * ramp(t)), roll("root", t => 1.32 * ramp(t)),
    ...hydraChains.flatMap(({ names: [a, b, , jaw] }, index) => [
      pitch(a, t => (0.87 + index * 0.15) * ramp(t)), pitch(b, t => 0.28 * ramp(t)), pitch(jaw, t => 0.32 * ramp(t)),
    ])),
};

export const dragonMotion = {
  ...flight({ dragon: true }),
  walk: clip(1.19, ...["fl", "fr", "bl", "br"].flatMap((id, index) => {
    const phase = (index === 0 || index === 3) ? 0 : Math.PI;
    return [
      pitch(`upper_${id}`, t => cycle(t, phase) * 0.31),
      pitch(`lower_${id}`, t => Math.max(0, cycle(t, phase + 0.55)) * 0.49),
    ];
  }), yaw("tail_2", t => cycle(t) * 0.18), ...wings(t => -0.42 + cycle(t) * 0.055, () => 0.86)),
  attack_bite: clip(0.90, pitch("neck_1", t => 0.40 * pulse(t)), pitch("neck_2", t => 0.25 * pulse(t)),
    pitch("jaw", t => 0.68 * pulse(Math.min(1, t * 1.42))), ...wings(() => -0.42, () => 0.86)),
  attack_breath: clip(1.56, pitch("neck_1", t => -0.20 * pulse(t)), pitch("neck_2", t => 0.25 * pulse(t)),
    pitch("head", t => 0.09 * cycle(t * 2) * pulse(t)), pitch("jaw", t => 0.64 * pulse(t)),
    ...wings(t => -0.42 + 0.75 * pulse(t), t => 0.86 - 0.40 * pulse(t))),
  hit: clip(0.55, yaw("neck_2", t => 0.31 * pulse(t)), roll("chest", t => 0.16 * pulse(t)),
    ...wings(t => -0.42 + 0.44 * pulse(t), () => 0.86)),
  death: clip(1.50, lift(t => 0.62 * ramp(t)), roll("root", t => 1.29 * ramp(t)), pitch("neck_1", t => 0.27 * ramp(t)),
    ...wings(t => -0.42 - 0.22 * ramp(t), t => 0.86 + 0.45 * ramp(t))),
};
