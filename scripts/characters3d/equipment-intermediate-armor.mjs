import { block, profile, rod } from "./equipment-shapes.mjs";
import { handShape } from "./humanoid-hands.mjs";
import { centered, limbRings, sides, tailored, torsoRings } from "./humanoid-meshes.mjs";
import { combineSurfaces, loft } from "./mesh-builder.mjs";
import { restPosition } from "./skeleton-humanoid.mjs";

const paired = make => sides.flatMap(side => make(side, side === "l" ? 1 : -1));
const shell = (material, rings, shape = tailored, sides = 14) =>
  loft(material, rings, { sides, shape, cap: [false, false] });
const outline = (x, z) => [Math.sign(x) * Math.abs(x) ** 0.57, Math.sign(z) * Math.abs(z) ** 0.66];

function plate(material, joint, rows) {
  return profile(material, rows, { sides: 10, shape: outline, joint });
}

function binding(material, row, width = 0.025) {
  const [y, x, z, w, d, joints] = row;
  return shell(material, [
    [y - width / 2, x, z, w - 0.003, d - 0.003, joints],
    [y - width * 0.35, x, z, w + 0.005, d + 0.005, joints],
    [y + width * 0.32, x, z, w + 0.005, d + 0.005, joints],
    [y + width / 2, x, z, w - 0.003, d - 0.003, joints],
  ]);
}

function buckle(m, x, y, z, joint, size = 1) {
  return [
    block(m.armor_accent, [x, y, z], [0.047 * size, 0.030 * size, 0.014], joint),
    block(m.armor_secondary, [x, y, z + 0.007], [0.030 * size, 0.016 * size, 0.008], joint),
    block(m.armor_accent, [x, y, z + 0.012], [0.007 * size, 0.021 * size, 0.004], joint),
  ];
}

function head(m) {
  const dome = centered("head", [
    [1.669, 0.124, 0.126, -0.018], [1.691, 0.131, 0.129, -0.015],
    [1.751, 0.130, 0.132, -0.016], [1.806, 0.112, 0.118, -0.017],
    [1.850, 0.080, 0.089, -0.017], [1.876, 0.046, 0.055, -0.016],
    [1.883, 0.017, 0.025, -0.013],
  ]);
  const rimLift = (x, z, ring) => [x, z, Math.max(0, z) ** 0.50 * [0.062, 0.048, 0][Math.min(2, ring)]];
  const visor = centered("head", [
    [1.729, 0.134, 0.130, -0.016], [1.741, 0.134, 0.138, -0.014],
    [1.756, 0.126, 0.134, -0.015],
  ]);
  return [
    loft(m.armor_primary, dome, { sides: 20, cap: [false, true], shape: rimLift }),
    shell(m.armor_secondary, visor, (x, z) => [x * (z < 0 ? 0.93 : 1.011), z * (z < 0 ? 0.79 : 1.02), -0.014 * Math.abs(x)], 20),
    ...paired((_, sign) => [
      plate(m.armor_primary, "head", [
        [1.604, 0.013, 0.020, sign * 0.084, 0.045], [1.628, 0.021, 0.034, sign * 0.099, 0.036],
        [1.676, 0.026, 0.048, sign * 0.109, 0.014], [1.711, 0.019, 0.048, sign * 0.113, -0.010],
      ]),
      rod(m.armor_accent, [sign * 0.121, 1.673, 0.035], [sign * 0.137, 1.673, 0.035], 0.012, { sides: 8, joint: "head" }),
      block(m.armor_accent, [sign * 0.034, 1.742, 0.124], [0.035, 0.008, 0.011], "head"),
    ]),
  ];
}

function shoulders(m) {
  return paired((side, sign) => {
    const joint = `shoulder_${side}`;
    const [x, y] = restPosition[joint];
    const center = x + sign * 0.083;
    return [
      loft(m.armor_primary, [
        [y - 0.089, center, 0, 0.095, 0.095, [joint]], [y - 0.057, center, 0, 0.105, 0.105, [joint]],
        [y + 0.005, center - sign * 0.017, 0, 0.091, 0.094, [joint]],
        [y + 0.035, center - sign * 0.021, 0, 0.057, 0.065, [joint]],
      ], { sides: 14, cap: [false, true], shape: (a, b, ring) => [a, b, -sign * a * (ring === 0 ? 0.025 : 0.016)] }),
      ...[0, 1].map(layer => shell(layer ? m.armor_primary : m.armor_secondary, [
        [y - 0.121 + layer * 0.034, center + sign * 0.012, 0, 0.089, 0.091, [joint, `upper_arm_${side}`, 0.28]],
        [y - 0.089 + layer * 0.034, center + sign * 0.010, 0, 0.102, 0.109, [joint, `upper_arm_${side}`, 0.10]],
      ], (a, b) => [a, b, -sign * 0.023 * a])),
      block(m.armor_accent, [center, y - 0.029, 0.102], [0.062, 0.016, 0.016], joint),
    ];
  });
}

function chest(m) {
  const female = torsoRings(true);
  const rings = torsoRings().map(([y, x, z, w, d, joints], i) => [
    i === 0 ? y + 0.038 : y, x, Math.max(z, female[i][2]),
    Math.max(w, female[i][3]) + (i === 6 ? 0.022 : 0.036),
    Math.max(d, female[i][4]) + (i === 6 ? 0.020 : 0.037), joints,
  ]);
  return [
    shell(m.armor_secondary, rings),
    binding(m.armor_primary, rings[0], 0.031),
    binding(m.armor_primary, rings.at(-1), 0.040),
    ...paired((_, sign) => [
      plate(m.armor_primary, "chest", [
        [1.252, 0.053, 0.019, sign * 0.088, 0.146], [1.277, 0.077, 0.031, sign * 0.095, 0.159],
        [1.341, 0.080, 0.032, sign * 0.086, 0.140], [1.373, 0.064, 0.020, sign * 0.083, 0.129],
      ]),
      plate(m.armor_primary, "spine", [
        [1.122, 0.066, 0.018, sign * 0.081, 0.133], [1.147, 0.077, 0.025, sign * 0.083, 0.137],
        [1.218, 0.071, 0.025, sign * 0.087, 0.138], [1.239, 0.058, 0.020, sign * 0.084, 0.137],
      ]),
      ...buckle(m, sign * 0.121, 1.376, 0.135, "chest", 0.70),
    ]),
    block(m.armor_accent, [0, 1.299, 0.179], [0.042, 0.023, 0.015], "chest"),
  ];
}

function back(m) {
  return [
    plate(m.armor_secondary, "chest", [
      [1.118, 0.098, 0.038, 0, -0.144], [1.157, 0.138, 0.052, 0, -0.171],
      [1.344, 0.131, 0.052, 0, -0.169], [1.385, 0.090, 0.039, 0, -0.133],
    ]),
    plate(m.armor_primary, "chest", [
      [1.124, 0.073, 0.038, 0, -0.227], [1.154, 0.100, 0.061, 0, -0.238],
      [1.299, 0.102, 0.057, 0, -0.235], [1.341, 0.083, 0.048, 0, -0.236],
      [1.361, 0.068, 0.026, 0, -0.229],
    ]),
    ...paired((_, sign) => [
      rod(m.armor_secondary, [sign * 0.121, 1.156, -0.235], [sign * 0.123, 1.292, -0.233], 0.027, { joint: "chest" }),
      rod(m.armor_primary, [sign * 0.123, 1.286, -0.233], [sign * 0.123, 1.309, -0.233], 0.026, { joint: "chest" }),
      block(m.armor_accent, [sign * 0.123, 1.216, -0.260], [0.044, 0.022, 0.012], "chest"),
      plate(m.armor_secondary, "chest", [
        [1.337, 0.014, 0.009, sign * 0.124, 0.012], [1.416, 0.016, 0.056, sign * 0.108, -0.022],
        [1.432, 0.013, 0.045, sign * 0.099, -0.022],
      ]),
    ]),
    block(m.armor_accent, [0, 1.253, -0.294], [0.082, 0.023, 0.013], "chest"),
  ];
}

function bracers(m) {
  return paired(side => {
    const rows = limbRings("forearm", side, false, 0.023).slice(1, 5);
    const joint = `forearm_${side}`;
    return [
      shell(m.armor_secondary, rows),
      binding(m.armor_primary, rows[0]),
      binding(m.armor_primary, rows.at(-1)),
      plate(m.armor_primary, joint, rows.map(([y, x, z, w, d], index) => [
        y, w * (index === 0 || index === 3 ? 0.41 : 0.75), 0.013 + index * 0.003, x, z + d * 0.91,
      ])),
      ...buckle(m, rows[2][1], rows[2][0], rows[2][2] + rows[2][4] + 0.013, joint, 0.69),
    ];
  });
}

function gloves(m) {
  return paired((side, sign) => {
    const rows = handShape(side, false, 5).palm;
    const [y, x, z, w, d] = rows.at(-2);
    const joint = `hand_${side}`;
    return [
      loft(m.armor_secondary, rows, { sides: 12, shape: tailored, cap: [true, false] }),
      plate(m.armor_primary, joint, [
        [y - 0.046, 0.012, 0.017, x + sign * 0.018, z + 0.022],
        [y - 0.024, 0.016, 0.025, x + sign * w * 0.68, z + d * 0.46],
        [y + 0.018, 0.018, 0.034, x + sign * w * 0.75, z + d * 0.31],
        [y + 0.029, 0.013, 0.025, x + sign * w * 0.71, z + d * 0.27],
      ]),
      ...[-0.019, 0.004, 0.027].map(dz => block(m.armor_accent,
        [x + sign * 0.035, y - 0.029, z + dz], [0.020, 0.018, 0.016], joint)),
      binding(m.armor_primary, rows.at(-1), 0.023),
    ];
  });
}

function belt(m) {
  return [
    shell(m.armor_secondary, centered("pelvis", [
      [0.991, 0.222, 0.143], [1.004, 0.223, 0.154], [1.047, 0.216, 0.145], [1.060, 0.208, 0.141],
    ])),
    ...buckle(m, 0, 1.026, 0.161, "pelvis", 1.65),
    ...paired((_, sign) => [
      plate(m.armor_primary, "pelvis", [
        [0.929, 0.040, 0.025, sign * 0.152, 0.112], [0.943, 0.048, 0.031, sign * 0.153, 0.117],
        [1.009, 0.047, 0.030, sign * 0.153, 0.124], [1.023, 0.038, 0.022, sign * 0.151, 0.124],
      ]),
      block(m.armor_secondary, [sign * 0.151, 1.004, 0.145], [0.074, 0.025, 0.026], "pelvis"),
      ...buckle(m, sign * 0.152, 0.991, 0.157, "pelvis", 0.46),
    ]),
  ];
}

function thighGuard(m, thigh, shin) {
  const sides = 16;
  const rows = [...shin, ...thigh];
  const contour = [0, 0, 0, 0.025, 0.18, 0.19, 0.13];
  const surface = shell(m.armor_secondary, rows, (x, z, ring) => {
    const [px, pz] = tailored(x, z);
    const raised = Math.max(0, (z - 0.32) / 0.68);
    return [px, pz + contour[ring] * raised ** 0.42];
  }, sides);
  const plateIndices = [];
  const linerIndices = [];
  for (let i = 0; i < surface.indices.length; i += 6) {
    const band = Math.floor(i / (6 * sides));
    const sector = (i / 6) % sides;
    const forward = Math.sin((sector + 0.5) * 2 * Math.PI / sides);
    const indices = band >= shin.length + 1 && forward > 0.5 ? plateIndices : linerIndices;
    indices.push(...surface.indices.slice(i, i + 6));
  }
  return [
    { ...surface, indices: linerIndices },
    { ...surface, material: m.armor_primary, indices: plateIndices },
  ];
}

function legs(m) {
  return paired(side => {
    const thigh = limbRings("thigh", side, false, 0.018).slice(0, 5);
    const shin = limbRings("shin", side, false, 0.026).slice(2, 5);
    const kneeJoint = `shin_${side}`;
    const [x, y, z] = restPosition[kneeJoint];
    return [
      ...thighGuard(m, thigh, shin.slice(0, 2)),
      binding(m.armor_primary, thigh.at(-1), 0.032),
      loft(m.armor_primary, [
        [y - 0.070, x, z + 0.093, 0.047, 0.020, [kneeJoint]],
        [y - 0.030, x, z + 0.104, 0.068, 0.030, [kneeJoint, `thigh_${side}`, 0.2]],
        [y + 0.027, x, z + 0.092, 0.055, 0.030, [kneeJoint, `thigh_${side}`, 0.44]],
        [y + 0.045, x, z + 0.086, 0.033, 0.017, [kneeJoint, `thigh_${side}`, 0.49]],
      ], { sides: 12, shape: outline }),
      plate(m.armor_primary, kneeJoint, shin.slice(0, 2).map(([py, px, pz, w, d]) =>
        [py - 0.015, w * 0.63, 0.022, px, pz + d * 0.89])),
      block(m.armor_accent, [x, y - 0.017, z + 0.133], [0.033, 0.020, 0.012], kneeJoint),
    ];
  });
}

function boots(m) {
  return paired(side => {
    const joint = `foot_${side}`;
    const foot = limbRings("foot", side, false, 0.018);
    const shaft = limbRings("shin", side, false, 0.023).slice(1, 3);
    const [y, x, z, w, d] = foot[0];
    return [
      loft(m.armor_secondary, [...foot.slice(0, 4), ...shaft], { sides: 14, shape: tailored, cap: [true, false] }),
      plate(m.armor_primary, joint, [
        [y + 0.005, w * 0.89, 0.045, x, z + d * 0.56], [y + 0.021, w * 0.92, 0.054, x, z + d * 0.55],
        [y + 0.042, w * 0.74, 0.059, x, z + d * 0.45],
      ]),
      plate(m.armor_primary, joint, [[y - 0.010, w, d, x, z], [y + 0.009, w * 1.05, d * 1.04, x, z]]),
      ...[-0.080, -0.045, 0.046, 0.080].map(offset =>
        block(m.armor_secondary, [x, y - 0.008, z + offset], [w * 2.12, 0.012, 0.018], joint)),
      ...buckle(m, x, y + 0.103, 0.056, joint, 0.61),
      binding(m.armor_primary, shaft.at(-1), 0.029),
    ];
  });
}

function accessory(m) {
  return [
    plate(m.armor_secondary, "chest", [
      [1.242, 0.019, 0.010, -0.107, 0.166], [1.359, 0.024, 0.014, -0.115, 0.139],
      [1.413, 0.020, 0.031, -0.112, 0.079], [1.435, 0.013, 0.026, -0.107, 0.066],
    ]),
    plate(m.armor_primary, "chest", [
      [1.312, 0.030, 0.017, -0.119, 0.187], [1.328, 0.039, 0.029, -0.119, 0.189],
      [1.389, 0.034, 0.024, -0.117, 0.170], [1.405, 0.028, 0.017, -0.117, 0.166],
    ]),
    rod(m.armor_accent, [-0.134, 1.359, 0.198], [-0.134, 1.359, 0.217], 0.014, { sides: 8, joint: "chest" }),
    rod(m.armor_secondary, [-0.143, 1.391, 0.176], [-0.148, 1.445, 0.163], 0.006, { tip: 0.003, joint: "chest" }),
    ...buckle(m, -0.107, 1.285, 0.182, "chest", 0.67),
  ];
}

const bySlot = {
  armorHead: head, armorShoulders: shoulders, armorChest: chest, armorBack: back, armorBracers: bracers,
  armorGloves: gloves, armorBelt: belt, armorLegs: legs, armorBoots: boots, armorAccessory: accessory,
};

export function intermediateArmor(slot, materials) {
  return combineSurfaces(bySlot[slot](materials));
}
