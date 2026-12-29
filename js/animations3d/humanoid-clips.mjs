const guard = {
  pelvis: [0, -13, 0], chest: [6, 10, 0], upper_arm_l: [-36, 0, -12],
  upper_arm_r: [-26, 0, 12], forearm_l: -85, forearm_r: -74, thigh_l: -12, thigh_r: 12,
};
const ready = (right, left, pose = {}) => ({
  upper_arm_r: right, upper_arm_l: left, forearm_r: -63, forearm_l: -66, ...pose,
});

const gait = (stride, lift, lean) => [
  [0, { root: [0, 0, 0], chest: lean, thigh_l: -stride, thigh_r: stride, upper_arm_l: stride * 0.75, upper_arm_r: -stride * 0.75, shin_l: 8, shin_r: 17 }],
  [0.25, { root: [0, lift, 0], chest: lean, shin_l: 22, shin_r: 65, forearm_l: -24, forearm_r: -32 }],
  [0.5, { root: [0, 0, 0], chest: lean, thigh_l: stride, thigh_r: -stride, upper_arm_l: -stride * 0.75, upper_arm_r: stride * 0.75, shin_l: 17, shin_r: 8 }],
  [0.75, { root: [0, lift, 0], chest: lean, shin_l: 65, shin_r: 22, forearm_l: -32, forearm_r: -24 }],
  [1, { root: [0, 0, 0], chest: lean, thigh_l: -stride, thigh_r: stride, upper_arm_l: stride * 0.75, upper_arm_r: -stride * 0.75, shin_l: 8, shin_r: 17 }],
];

const turn = sign => [
  [0, {}],
  [0.4, { rootYaw: 33 * sign, head: [0, 18 * sign, 0], thigh_l: -12, shin_r: 25 }],
  [0.72, { rootYaw: 72 * sign, thigh_r: -14, shin_l: 20 }],
  [1, { rootYaw: 90 * sign }],
];

function action(entry, preparation, execution, recovery, start = {}, end = start) {
  const cue = entry.releaseAt ?? entry.impactAt ?? 0.48;
  return [
    [0, start], [cue * 0.72, preparation], [cue, execution],
    [entry.phases?.recovery ?? Math.min(cue + 0.2, 0.95), recovery], [1, end],
  ];
}

const movement = {
  run: () => gait(49, 0.085, 15),
  walk_back: () => gait(25, 0.025, -6).map(([time], i, frames) => [time, frames[frames.length - 1 - i][1]]),
  turn_left: () => turn(1),
  turn_right: () => turn(-1),
  jump: () => [
    [0, {}], [0.22, { root: [0, -0.18, 0], chest: 24, thigh_l: -45, thigh_r: -45, shin_l: 68, shin_r: 68, upper_arm_l: 26, upper_arm_r: 26 }],
    [0.52, { root: [0, 0.49, 0], thigh_l: -32, thigh_r: -27, shin_l: 42, shin_r: 49, upper_arm_l: -45, upper_arm_r: -45 }],
    [0.8, { root: [0, -0.13, 0], chest: 19, thigh_l: -32, thigh_r: -32, shin_l: 51, shin_r: 51 }], [1, {}],
  ],
  combat_enter: () => [[0, {}], [0.54, { ...guard, root: [0, -0.05, 0], head: [0, 8, 0] }], [1, guard]],
  combat_idle: () => [[0, guard], [0.5, { ...guard, chest: [9, 8, 0], root: [0, -0.022, 0], forearm_l: -90 }], [1, guard]],
  combat_exit: () => [[0, guard], [0.46, { ...guard, chest: 2, forearm_r: -30, forearm_l: -32 }], [1, {}]],
  fall: () => [
    [0, {}], [0.27, { rootPitch: -25, root: [0, 0.06, 0], upper_arm_l: [-45, 0, -22], upper_arm_r: [-38, 0, 28], thigh_r: -32 }],
    [0.72, { rootPitch: -87, root: [0, 0.14, 0], shin_r: 21 }], [1, { rootPitch: -90, root: [0, 0.07, 0] }],
  ],
  death: () => [
    [0, {}], [0.31, { root: [0, -0.31, 0], chest: 29, thigh_l: -43, thigh_r: -45, shin_l: 70, shin_r: 76, head: 18 }],
    [0.67, { rootPitch: 76, root: [0, 0.17, 0], upper_arm_l: [-25, 0, -36], upper_arm_r: [-17, 0, 30], head: [0, -16, 0] }],
    [1, { rootPitch: 90, root: [0, 0.11, 0], upper_arm_l: [0, 0, -30], upper_arm_r: [0, 0, 34], head: [0, -22, 0] }],
  ],
};

const melee = {
  melee_unarmed_jab: entry => action(entry, { ...guard, chest: [9, 20, 0] },
    ready([-91, -5, 14], [-34, 0, -12], { chest: [10, -17, 0], forearm_r: -6, shoulder_r: [0, -13, 0] }), guard, guard),
  melee_unarmed_heavy: entry => action(entry, ready([-33, 31, 54], [-45, 0, -16], { chest: [0, 44, 8], pelvis: [0, 27, 0] }),
    ready([-96, -38, 32], [-34, 0, -14], { chest: [17, -40, -9], forearm_r: -22, thigh_l: -17 }), { ...guard, chest: [5, -23, 0] }, guard),
  melee_1h_slash_h: entry => slash(entry, false, false),
  melee_1h_slash_v: entry => slash(entry, false, true),
  melee_1h_thrust: entry => action(entry, ready([-48, 24, 38], [-30, 0, -18], { chest: [3, 25, 0] }),
    ready([-93, 0, 17], [-23, 0, -24], { chest: [15, -16, 0], forearm_r: -3, thigh_l: -27, hand_r: [0, 0, -23] }), guard, guard),
  melee_2h_slash_h: entry => slash(entry, true, false),
  melee_2h_slash_v: entry => slash(entry, true, true),
  melee_2h_heavy: entry => slash(entry, true, true, 1.23),
  melee_blunt_smash: entry => action(entry, ready([-141, 8, 31], [-34, 0, -35], { chest: -21, forearm_r: -92 }),
    ready([-67, 0, 18], [-36, 0, -22], { chest: 44, forearm_r: -8, pelvis: 11, root: [0, -0.1, 0] }),
    { ...guard, chest: 21, forearm_r: -20 }, guard),
  melee_kick: entry => action(entry, { ...guard, thigh_r: -66, shin_r: 105, chest: -13, upper_arm_r: [15, 0, 39] },
    { ...guard, thigh_r: -85, shin_r: 8, foot_r: -15, chest: -24, upper_arm_l: [16, 0, -39], upper_arm_r: [19, 0, 39] },
    { ...guard, thigh_r: -39, shin_r: 54, chest: -8 }, guard),
  melee_spin_attack: entry => [
    [0, guard], [0.22, { ...guard, rootYaw: -38, chest: [0, -36, 0] }],
    [0.38, { ...guard, rootYaw: 55, upper_arm_r: [-49, 22, 69], forearm_r: -27 }],
    [entry.impactAt, { ...guard, rootYaw: 165, upper_arm_r: [-66, 5, 77], forearm_r: -10 }],
    [0.73, { ...guard, rootYaw: 272, upper_arm_r: [-67, -27, 45], forearm_r: -30 }],
    [1, { ...guard, rootYaw: 360 }],
  ],
  melee_charge: entry => [
    [0, guard], [0.26, { ...guard, chest: 35, thigh_l: -37, shin_r: 47, upper_arm_r: [15, 0, 17] }],
    [0.49, { ...guard, chest: 33, thigh_r: -45, shin_l: 52, upper_arm_l: [16, 0, -22] }],
    [entry.impactAt, { ...guard, chest: 35, thigh_l: -45, shin_r: 19, upper_arm_r: [-70, -17, 24], forearm_r: -25 }],
    [1, guard],
  ],
  defense_shield_block: entry => action(entry, { ...guard, upper_arm_l: [-35, 18, -25], forearm_l: -105 },
    { ...guard, upper_arm_l: [-57, 30, -14], forearm_l: -109, chest: [18, -26, -6], root: [0, -0.06, 0] },
    { ...guard, forearm_l: -97, chest: [7, -9, 0] }, guard),
  defense_dodge: () => [
    [0, guard], [0.25, { ...guard, root: [0, -0.14, 0], chest: 24, shin_l: 36 }],
    [0.51, { ...guard, root: [0.19, -0.25, 0], chest: [28, 0, -22], thigh_l: [-35, 0, -19], shin_l: 49, shin_r: 32 }],
    [0.8, { ...guard, root: [0.09, -0.08, 0], chest: [14, 0, -9] }], [1, guard],
  ],
  react_hit: () => [
    [0, {}], [0.22, { chest: [-25, 14, -12], head: [-28, 15, 8], upper_arm_r: [13, 0, 22], upper_arm_l: [16, 0, -20] }],
    [0.56, { chest: 13, head: 13, thigh_r: -13 }], [1, {}],
  ],
  react_stun: () => [
    [0, {}], [0.27, { pelvis: [0, 0, 7], chest: [22, -11, -14], head: [24, 17, 16], shin_r: 14 }],
    [0.63, { pelvis: [0, 0, -8], chest: [22, 13, 14], head: [12, -23, -15], shin_l: 19 }],
    [0.84, { chest: 12, head: 16 }], [1, {}],
  ],
};

function slash(entry, twoHands, vertical, weight = 1) {
  const windup = vertical
    ? ready([-135 * weight, 12, 30], twoHands ? [-136, -16, -34] : [-31, -7, -28],
      { chest: [-18, 16, 0], forearm_r: -82, forearm_l: twoHands ? -76 : -57 })
    : ready([-57, 31, 74], twoHands ? [-72, 42, -13] : [-31, 0, -25],
      { chest: [-5, 43, 6], pelvis: [0, 20, 0], forearm_r: -45 });
  const strike = vertical
    ? ready([-52, -8, 19], twoHands ? [-57, 12, -12] : [-38, 0, -26],
      { chest: 33 * weight, forearm_r: -13, forearm_l: twoHands ? -21 : -56, thigh_l: -21, shin_l: 32 })
    : ready([-82, -53, 15], twoHands ? [-75, -43, -18] : [-38, -4, -29],
      { chest: [8, -44, -8], pelvis: [0, -23, 0], forearm_r: -11, forearm_l: twoHands ? -23 : -62 });
  return action(entry, windup, strike, { ...guard, chest: vertical ? 17 : [8, -23, 0] }, guard);
}

const ranged = {
  ranged_throw: entry => action(entry, ready([-119, 37, 56], [-41, 0, -13], { chest: [-14, 47, 6], forearm_r: -97 }),
    ready([-111, -16, 12], [-14, 0, -25], { chest: [18, -28, 0], forearm_r: -9, hand_r: 26, thigh_l: -20 }),
    ready([-31, -28, 11], [-22, 0, -19], { chest: 19, forearm_r: -15 })),
  ranged_bow_shoot: entry => action(entry, ready([-66, -27, 69], [-91, -9, -14], { chest: [0, -18, 0], head: [0, 17, 0], forearm_r: -113, forearm_l: -5 }),
    ready([-67, -38, 73], [-91, -9, -14], { chest: [0, -18, 0], head: [0, 17, 0], forearm_r: -122, forearm_l: -4 }),
    ready([-48, -32, 59], [-81, -7, -14], { chest: [0, -15, 0], forearm_r: -86, forearm_l: -14 })),
  ranged_pistol_shoot: entry => firearm(entry, false, 24),
  ranged_rifle_shoot: entry => firearm(entry, true, 15),
  ranged_blowgun_shoot: entry => action(entry, ready([-63, -11, 32], [-68, 21, -27], { head: 9, forearm_r: -106, forearm_l: -92 }),
    ready([-68, -9, 31], [-71, 17, -27], { head: 13, chest: 8, forearm_r: -103, forearm_l: -91 }),
    ready([-57, -9, 29], [-64, 15, -27], { head: -2, forearm_r: -96, forearm_l: -85 })),
};

function firearm(entry, long, recoil) {
  const support = long ? [-71, 24, -26] : [-40, 18, -22];
  const aim = ready([-83, -9, 14], support, { forearm_r: long ? -41 : -8, forearm_l: long ? -78 : -86, chest: 6 });
  const release = entry.releaseAt;
  return [
    [0, {}], [release * 0.73, aim], [release, aim],
    [release + 0.045, { ...aim, chest: -6, upper_arm_r: [-83 - recoil, -9, 14], hand_r: -recoil * 0.35 }],
    [entry.phases.recovery, aim], [1, {}],
  ];
}

const magic = {
  cast_one_hand: [[-62, 19, 44], [-19, 0, -17], [-99, -5, 20], [-21, 0, -28], -12, 13, -13],
  cast_two_hands: [[-62, -28, 24], [-62, 28, -24], [-100, -9, 26], [-100, 9, -26], -14, 15, -11],
  cast_channel: [[-65, -14, 31], [-65, 14, -31], [-76, -18, 33], [-76, 18, -33], -58, 6, -3],
  cast_staff: [[-106, 14, 43], [-29, 0, -26], [-58, -9, 20], [-41, 0, -30], -35, 21, -15],
  cast_focus: [[-72, -23, 18], [-48, 17, -13], [-88, -6, 19], [-57, 12, -13], -55, 9, 11],
  cast_device: [[-47, -13, 22], [-48, 26, -15], [-84, -9, 16], [-59, 21, -22], -21, 12, 8],
  cast_summon: [[-151, 0, 36], [-151, 0, -36], [-49, 0, 27], [-49, 0, -27], -9, 39, 37],
  cast_self_buff: [[-49, -28, 18], [-44, 26, -19], [-39, -36, 15], [-43, 29, -16], -105, -9, 20],
  cast_ally_ward: [[-25, 0, 23], [-53, -10, -33], [-27, 0, 20], [-96, 8, -19], -19, 14, -5],
  cast_heal: [[-55, -17, 23], [-62, 17, -23], [-69, -9, 22], [-56, 12, -20], -56, 16, 23],
  cast_war_cry: [[-28, -19, 26], [-28, 19, -26], [9, 0, 59], [9, 0, -59], -30, -26, -36],
  cast_nova: [[-39, -29, 16], [-39, 29, -16], [-57, 0, 80], [-57, 0, -80], -7, -19, -19],
  cast_transform: [[-70, -25, 26], [-70, 25, -26], [-122, 13, 54], [-122, -13, -54], -45, -29, -24],
};

function gesture(entry, [handR, handL, releaseR, releaseL, reach, chest, head]) {
  const gather = ready(handR, handL, { chest: chest > 20 ? -12 : 7, head: 12 });
  const release = ready(releaseR, releaseL, { chest, head, forearm_r: reach, forearm_l: reach,
    hand_l: [0, 0, -18], hand_r: [0, 0, 18] });
  if (entry.loop) {
    return [[0, gather], [entry.releaseAt, release], [0.7, { ...release, chest: chest + 4, hand_r: -13 }], [1, gather]];
  }
  return action(entry, gather, release, { ...release, chest: chest * 0.62, head: head * 0.68 });
}

const arcane = {
  spine: -4, chest: -4, thigh_l: -9, thigh_r: -7, shin_l: 15, shin_r: 12,
  foot_l: -15, foot_r: -15, upper_arm_l: [-7, 0, -27], upper_arm_r: [-7, 0, 27],
  forearm_l: -18, forearm_r: -18,
};
const tech = {
  pelvis: 10, spine: 20, chest: 11, head: -19, thigh_l: -28, thigh_r: -42,
  shin_l: 53, shin_r: 66, foot_l: -19, foot_r: -24, upper_arm_l: [17, 0, -41],
  upper_arm_r: [14, 0, 40], forearm_l: -39, forearm_r: -38,
};
const suspended = {
  pelvis: [0, -8, -12], chest: [-13, 4, 12], head: [14, -17, 18], thigh_l: -24,
  thigh_r: 18, shin_l: 32, shin_r: 47, upper_arm_l: [-24, 0, -58],
  upper_arm_r: [27, 0, 61], forearm_l: -64, forearm_r: -33,
};

function flight(entry, height) {
  const hovering = (fraction, pose = arcane) => ({ ...pose, root: [0, fraction * height, 0] });
  switch (entry.id) {
    case "flight_liftoff":
      return [[0, {}], [0.22, { ...arcane, root: [0, -0.08, 0], shin_l: 35, shin_r: 35 }],
        [0.76, hovering(1.06)], [1, hovering(1)]];
    case "flight_land":
      return [[0, hovering(1)], [0.45, hovering(0.36)], [0.76, { root: [0, -0.09, 0], thigh_l: -23, thigh_r: -23, shin_l: 39, shin_r: 39, chest: 12 }], [1, {}]];
    case "flight_ascend":
    case "flight_descend": {
      const rising = entry.id === "flight_ascend";
      return [[0, hovering(rising ? 0.5 : 1)], [0.52, hovering(0.75, { ...arcane, chest: rising ? -10 : 9 })],
        [1, hovering(rising ? 1 : 0.5)]];
    }
    case "flight_cast":
      return action(entry, hovering(0.97, { ...arcane, upper_arm_r: [-53, 0, 39], forearm_r: -79 }),
        hovering(1.05, { ...arcane, upper_arm_r: [-94, 0, 24], forearm_r: -16, chest: 9 }),
        hovering(1.03, { ...arcane, upper_arm_r: [-58, 0, 29] }), hovering(1));
    case "flight_telekinesis_suspended":
      return [[0, hovering(1, { ...suspended, rootRoll: 23 })],
        [0.28, hovering(1.08, { ...suspended, rootRoll: 9, upper_arm_r: [-42, 0, 73], shin_l: 54 })],
        [0.67, hovering(0.93, { ...suspended, rootRoll: -16, upper_arm_l: [23, 0, -55], thigh_r: -28 })],
        [1, hovering(1, { ...suspended, rootRoll: 23 })]];
    case "flight_jetpack_hover":
      return [[0, hovering(1, tech)], [0.42, hovering(1.11, { ...tech, spine: 27, thigh_l: -42, thigh_r: -28 })],
        [0.77, hovering(0.98, { ...tech, spine: 17 })], [1, hovering(1, tech)]];
    case "flight_jetpack_dash":
      return [[0, hovering(1, tech)], [0.24, hovering(0.83, { ...tech, chest: 21, shin_r: 79 })],
        [0.57, hovering(1.12, { ...tech, rootPitch: 27, chest: 26, shin_l: 39, shin_r: 44 })], [1, hovering(1, tech)]];
    case "flight_glide": {
      const glide = { ...arcane, chest: 13, thigh_r: -23, upper_arm_l: [8, 0, -39], upper_arm_r: [7, 0, 39] };
      return [[0, hovering(1, glide)], [0.5, hovering(1.04, { ...glide, spine: [0, 0, -4], shin_r: 31 })], [1, hovering(1, glide)]];
    }
    case "flight_hover_arcane":
      return [[0, hovering(1)], [0.5, hovering(1.07, { ...arcane, upper_arm_l: [-5, 0, -32], upper_arm_r: [-7, 0, 32] })], [1, hovering(1)]];
    default:
      return null;
  }
}

export function humanoidFrames(entry, visualHeight) {
  if (entry.category === "flight" && entry.id.startsWith("flight_") && entry.supportsVisualHeight) {
    return flight(entry, visualHeight);
  }
  for (const group of [movement, melee, ranged]) {
    if (Object.hasOwn(group, entry.id)) return group[entry.id](entry);
  }
  return Object.hasOwn(magic, entry.id) ? gesture(entry, magic[entry.id]) : null;
}
