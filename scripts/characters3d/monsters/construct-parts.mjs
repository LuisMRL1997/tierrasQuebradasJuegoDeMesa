import { ball, box, pair, rod, spike, tube } from "./shapes.mjs";

const limbs = make => Object.assign({}, ...pair((sign, side) => make(sign, side)));

function gun(origin, length) {
  const [x, y, z] = origin;
  return [
    box("primary", [x, y, z], [0.17, 0.13, 0.2]),
    ...pair(sign => rod("secondary", [x + sign * 0.045, y, z + 0.08], [x + sign * 0.045, y, z + length], 0.027)),
    box("accent", [x, y + 0.085, z - 0.01], [0.09, 0.05, 0.12]),
    ball("glow", [x, y + 0.085, z + 0.06], [0.025], 6),
  ];
}

export const constructParts = {
  robot_head: () => ({ head: [
    box("primary", [0, 0.12, 0], [0.19, 0.17, 0.18]),
    box("secondary", [0, 0.135, 0.095], [0.16, 0.06, 0.02]),
    ...pair(sign => ball("glow", [sign * 0.04, 0.135, 0.108], [0.022], 6)),
    rod("accent", [0.07, 0.2, -0.02], [0.11, 0.34, -0.03], 0.009),
    ball("glow", [0.11, 0.35, -0.03], [0.018], 6),
  ], neck: [rod("secondary", [0, 0, 0], [0, 0.12, 0], 0.045)] }),
  robot_torso: () => ({
    chest: [
      box("primary", [0, 0.02, 0], [0.36, 0.27, 0.22]),
      box("accent", [0, 0.13, 0.01], [0.39, 0.035, 0.24]),
      ball("glow", [0, 0, 0.12], [0.065, 0.065, 0.03]),
      box("secondary", [0, 0.02, -0.14], [0.22, 0.2, 0.08]),
    ],
    spine: [rod("secondary", [0, -0.1, 0], [0, 0.15, 0], 0.085)],
    pelvis: [box("primary", [0, 0, 0], [0.27, 0.12, 0.17])],
  }),
  robot_limbs: () => limbs((sign, side) => {
    const segment = (end, radius, material = "primary") => [
      rod(material, [0, 0, 0], end, radius, radius * 0.82), ball("secondary", [0, 0, 0], [radius * 1.12], 6),
    ];
    return {
      [`shoulder_${side}`]: segment([sign * 0.075, -0.035, 0], 0.055, "secondary"),
      [`upper_arm_${side}`]: segment([sign * 0.099, -0.255, 0.009], 0.052),
      [`forearm_${side}`]: segment([sign * 0.067, -0.219, 0.023], 0.058),
      [`hand_${side}`]: [box("secondary", [0, -0.055, 0.01], [0.08, 0.09, 0.09])],
      [`thigh_${side}`]: segment([sign * 0.009, -0.406, 0.017], 0.072),
      [`shin_${side}`]: segment([sign * 0.009, -0.385, -0.02], 0.064),
      [`foot_${side}`]: [box("secondary", [0, -0.055, 0.055], [0.14, 0.075, 0.23])],
    };
  }),
  robot_armor: () => limbs((sign, side) => ({
    [`shoulder_${side}`]: [box("primary", [sign * 0.11, 0.05, 0], [0.17, 0.1, 0.22]), box("accent", [sign * 0.11, 0.11, 0], [0.13, 0.025, 0.17])],
    [`forearm_${side}`]: [box("accent", [sign * 0.035, -0.12, 0.015], [0.13, 0.14, 0.14])],
    [`shin_${side}`]: [box("accent", [0, -0.19, 0.075], [0.11, 0.25, 0.05])],
  })),
  arm_cannon: () => ({ forearm_l: [
    rod("secondary", [0.03, -0.04, 0], [0.1, -0.33, 0.05], 0.09),
    rod("accent", [0.085, -0.27, 0.04], [0.115, -0.39, 0.06], 0.105),
    ball("glow", [0.116, -0.395, 0.061], [0.055, 0.025, 0.055]),
  ] }),
  repair_tool: () => ({ forearm_l: [
    rod("accent", [0.05, -0.18, 0.04], [0.09, -0.34, 0.12], 0.028),
    ...pair(sign => tube("secondary", [
      [0.09, -0.34, 0.12, 0.018], [0.09 + sign * 0.06, -0.39, 0.16, 0.014], [0.09 + sign * 0.025, -0.45, 0.19, 0.004],
    ], 5)),
    ball("glow", [0.092, -0.38, 0.14], [0.024], 6),
  ] }),
  exosuit_frame: () => ({
    chest: [
      box("primary", [0, 0.01, 0.135], [0.27, 0.2, 0.05]),
      ball("glow", [0, 0.02, 0.17], [0.045, 0.045, 0.022]),
      box("secondary", [0, 0.02, -0.17], [0.3, 0.3, 0.13]),
      ...pair(sign => rod("accent", [sign * 0.11, -0.05, -0.2], [sign * 0.15, 0.27, -0.21], 0.035)),
    ],
    pelvis: [box("secondary", [0, 0.06, 0], [0.33, 0.07, 0.24])],
    ...limbs((sign, side) => ({
      [`shoulder_${side}`]: [ball("primary", [sign * 0.1, 0.05, 0], [0.11, 0.07, 0.12], 6)],
      [`upper_arm_${side}`]: [rod("secondary", [sign * 0.07, -0.02, 0], [sign * 0.16, -0.25, 0.01], 0.022)],
      [`forearm_${side}`]: [rod("primary", [sign * 0.02, -0.07, 0.008], [sign * 0.065, -0.21, 0.022], 0.072)],
      [`thigh_${side}`]: [rod("secondary", [sign * 0.095, 0.02, -0.01], [sign * 0.1, -0.4, 0.01], 0.028)],
      [`shin_${side}`]: [rod("primary", [0, -0.12, 0], [0, -0.38, -0.02], 0.082, 0.09)],
    })),
  }),
  shoulder_turret: () => ({ shoulder_r: [
    rod("secondary", [-0.06, 0.04, -0.03], [-0.11, 0.23, -0.05], 0.028),
    ...gun([-0.11, 0.26, -0.04], 0.27),
  ] }),
  companion_drone: () => ({ chest: [
    ball("primary", [0.43, 0.4, -0.1], [0.1, 0.085, 0.11]),
    ball("glow", [0.43, 0.4, 0.005], [0.038], 6),
    ...pair(sign => box("accent", [0.43 + sign * 0.14, 0.47, -0.1], [0.13, 0.018, 0.055])),
    ...pair(sign => rod("secondary", [0.43 + sign * 0.04, 0.34, -0.08], [0.43 + sign * 0.07, 0.24, 0], 0.014, 0.006)),
  ] }),
  turret_tripod: () => ({
    root: [0, 1, 2].flatMap(i => {
      const [x, z] = [Math.sin(i * 2.094) * 0.38, Math.cos(i * 2.094) * 0.38];
      return [rod("secondary", [0, 0.42, 0], [x, 0.04, z], 0.04, 0.03), box("accent", [x, 0.025, z], [0.13, 0.05, 0.13])];
    }),
    mount: [rod("primary", [0, -0.05, 0], [0, 0.08, 0], 0.11), ball("glow", [0, 0, 0.11], [0.032], 6)],
  }),
  turret_gun: () => ({
    yaw: [ball("secondary", [0, 0.02, 0], [0.13, 0.09, 0.13]),
      ...pair(sign => box("primary", [sign * 0.14, 0.12, 0.04], [0.045, 0.2, 0.16]))],
    barrel: [...gun([0, 0, 0], 0.5), box("accent", [0, -0.02, -0.16], [0.13, 0.15, 0.12])],
  }),
  drone_hull: () => ({
    hull: [ball("primary", [0, 0, 0], [0.23, 0.18, 0.22]), box("accent", [0, 0.02, 0], [0.47, 0.035, 0.12]),
      ball("glow", [0, -0.18, 0], [0.08, 0.05, 0.08]), box("secondary", [0, 0.02, -0.21], [0.2, 0.15, 0.09])],
    head: [ball("secondary", [0, 0, 0.04], [0.12, 0.09, 0.09]), ball("glow", [0, 0, 0.125], [0.055, 0.055, 0.025]),
      rod("accent", [0.06, 0.07, 0], [0.09, 0.2, -0.03], 0.008), ball("glow", [0.09, 0.21, -0.03], [0.018], 6)],
  }),
  drone_rotors: () => limbs((sign, side) => ({ [`rotor_${side}`]: [
    rod("secondary", [-sign * 0.16, -0.08, 0], [0, 0, 0], 0.022),
    rod("accent", [0, -0.02, 0], [0, 0.045, 0], 0.035),
    box("primary", [0, 0.055, 0], [0.34, 0.012, 0.05]), box("primary", [0, 0.055, 0], [0.05, 0.012, 0.34]),
  ] })),
  drone_tools: () => limbs((sign, side) => ({ [`arm_${side}`]: [
    tube("secondary", [[0, 0, 0, 0.035], [sign * 0.1, -0.14, 0.06, 0.026], [sign * 0.04, -0.27, 0.19, 0.02]]),
    ...(sign > 0 ? pair(claw => spike("accent", [0.04, -0.27, 0.19], [0.04 + claw * 0.055, -0.31, 0.32], 0.022))
      : [rod("accent", [-0.04, -0.27, 0.19], [-0.04, -0.3, 0.29], 0.035), ball("glow", [-0.04, -0.31, 0.31], [0.034], 6)]),
  ] })),
};
