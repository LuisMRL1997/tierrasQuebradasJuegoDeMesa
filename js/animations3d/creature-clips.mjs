const anatomyPoses = {
  quadruped: { body: "chest", neck: "neck", head: "head" },
  avian: { body: "chest", neck: "neck_1", head: "head" },
  arthropod: { body: "thorax", neck: "antenna_l", head: "head" },
  hydra: { body: "body_2", neck: "neck_1a", head: "head_1" },
  dragon: { body: "chest", neck: "neck_1", head: "head" },
  rodent: { body: "chest", neck: "neck", head: "head" },
  serpent: { body: "front_2", neck: "front_4", head: "head" },
  cobra: { body: "front_2", neck: "front_3", head: "head" },
  crocodile: { body: "chest", neck: "neck", head: "head" },
};

function stun({ body, neck, head }) {
  return [
    [0, {}],
    [0.25, { [body]: [10, 0, -9], [neck]: [-13, 10, 3], [head]: [11, 19, 14] }],
    [0.61, { [body]: [9, 0, 12], [neck]: [-7, -11, -5], [head]: [17, -23, -18] }],
    [0.85, { [body]: 9, [neck]: -11, [head]: 15 }],
    [1, {}],
  ];
}

const evasiveLimbs = {
  quadruped: { upper_fl: -28, upper_bl: -22, lower_fr: 25, tail_1: [0, -32, 0] },
  avian: { wing_l_1: [0, 0, 36], wing_r_1: [0, 0, -25], leg_l_1: -24, leg_r_1: 21 },
  arthropod: { leg_l_1a: [0, -19, 14], leg_r_1a: [0, 32, -13], leg_l_3b: [0, 0, -18], leg_r_3b: [0, 0, 23] },
  hydra: { tail_1: [0, -38, 0], tail_2: [0, -24, 0], neck_2a: [0, -18, -11], neck_3a: [0, -18, 11] },
  dragon: { upper_fl: -31, upper_bl: -18, lower_fr: 23, tail_1: [0, -29, 0], wing_l_1: [0, 0, 21] },
  rodent: { tail_1: [0, -31, 0], tail_2: [0, -22, 0] },
  serpent: { back_1: [0, -24, 0], back_3: [0, 31, 0], front_1: [0, 22, 0] },
  cobra: { back_1: [0, -24, 0], back_3: [0, 31, 0] },
  crocodile: { tail_1: [0, -33, 0], tail_2: [0, -20, 0] },
};

function dodge({ body, head }, limbs) {
  return [
    [0, {}],
    [0.24, { root: [0, -0.09, 0], [body]: 10, [head]: -10 }],
    [0.54, { root: [0.23, -0.09, 0], [body]: [7, 0, -19], [head]: [-12, 14, 11], ...limbs }],
    [0.81, { root: [0.13, -0.04, 0], [body]: [8, 0, -9] }],
    [1, {}],
  ];
}

function birdWalk() {
  const stride = (left, right, step) => ({
    root: [0, step ? 0.04 : 0, 0], neck_1: step ? 3 : -8, head: step ? -4 : 8,
    leg_l_1: left, leg_r_1: right, leg_l_2: left < 0 ? 24 : 3, leg_r_2: right < 0 ? 24 : 3,
    tail_1: [0, 0, step ? 6 : -5],
  });
  return [[0, stride(-25, 24, false)], [0.25, stride(-10, 8, true)], [0.5, stride(24, -25, false)],
    [0.75, stride(8, -10, true)], [1, stride(-25, 24, false)]];
}

function arthropodRun() {
  return [0, 0.25, 0.5, 0.75, 1].map(time => {
    const step = Math.cos(time * Math.PI * 2);
    const lift = Math.sin(time * Math.PI * 2);
    const pose = { root: [0, 0.05 * Math.abs(lift), 0], thorax: [5, 0, 5 * step], head: -6 };
    for (const [side, sign] of [["l", 1], ["r", -1]]) {
      for (const leg of [1, 2, 3, 4]) {
        const phase = sign * (leg % 2 ? 1 : -1);
        pose[`leg_${side}_${leg}a`] = [0, 24 * step * phase * sign, 19 * Math.max(0, lift * phase) * sign];
        pose[`leg_${side}_${leg}b`] = [0, 0, -25 * Math.max(0, lift * phase) * sign];
      }
    }
    return [time, pose];
  });
}

function hydraRun() {
  return [0, 0.25, 0.5, 0.75, 1].map(time => {
    const angle = 2 * Math.PI * time;
    return [time, {
      body_2: [0, 16 * Math.cos(angle), 0], chest: [10, -18 * Math.cos(angle), 0],
      tail_1: [0, 26 * Math.cos(angle + 0.8), 0], tail_2: [0, 33 * Math.cos(angle + 1.65), 0],
      tail_3: [0, 29 * Math.cos(angle + 2.3), 0], neck_1a: [0, 12 * Math.sin(angle), 0],
    }];
  });
}

const definitions = {
  avian_walk: birdWalk,
  avian_hit: () => [
    [0, {}],
    [0.24, { chest: -23, neck_2: -27, head: 22, beak_lower: 20, wing_l_1: [0, 0, 22], wing_r_1: [0, 0, -28] }],
    [0.62, { chest: 12, neck_1: 19, head: -22, beak_lower: 7 }], [1, {}],
  ],
  avian_death: () => [
    [0, {}], [0.28, { root: [0, -0.1, 0], neck_1: 31, wing_l_1: [0, 0, 29], wing_r_1: [0, 0, -35] }],
    [0.71, { root: [0, -0.44, 0], rootRoll: 73, neck_1: 38, wing_l_1: [0, 0, 32], wing_r_1: [0, 0, -61], leg_r_1: 32 }],
    [1, { root: [0, -0.48, 0], rootRoll: 86, neck_1: 46, wing_l_1: [0, 0, 12], wing_r_1: [0, 0, -57], leg_r_1: 38 }],
  ],
  arthropod_run: arthropodRun,
  hydra_run: hydraRun,
  hydra_attack_breath: entry => [
    [0, {}], [0.31, { body_2: -11, neck_1a: -29, neck_1b: -18, head_1: 17, jaw_1: 23, neck_2a: [0, 19, -11], neck_3a: [0, -19, 11] }],
    [entry.releaseAt, { body_2: 11, neck_1a: 40, neck_1b: 14, head_1: -24, jaw_1: 51, tail_1: [0, 13, 0] }],
    [0.77, { body_2: 7, neck_1a: 23, neck_1b: 16, head_1: -15, jaw_1: 37 }], [1, {}],
  ],
  dragon_roar: entry => [
    [0, {}], [0.27, { root: [0, -0.08, 0], chest: -11, neck_1: -18, jaw: 20, wing_l_1: [0, 0, 20], wing_r_1: [0, 0, -20] }],
    [entry.releaseAt, { chest: -21, neck_1: -33, neck_2: -13, head: -8, jaw: 58, wing_l_1: [0, 0, 49], wing_r_1: [0, 0, -49], tail_2: 13 }],
    [0.72, { chest: -13, neck_1: -22, head: 3, jaw: 44, wing_l_1: [0, 0, 33], wing_r_1: [0, 0, -33] }], [1, {}],
  ],
};

export function creatureFrames(entry) {
  if (Object.hasOwn(definitions, entry.id)) return definitions[entry.id](entry);
  const { anatomy, id } = entry;
  if (!Object.hasOwn(anatomyPoses, anatomy)) return null;
  const pose = anatomyPoses[anatomy];
  if (id === `${anatomy}_stun`) return stun(pose);
  if (id === `${anatomy}_dodge`) return dodge(pose, evasiveLimbs[anatomy]);
  return null;
}
