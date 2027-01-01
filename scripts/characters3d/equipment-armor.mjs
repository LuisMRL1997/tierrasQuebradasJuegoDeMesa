import { block, profile, rod } from "./equipment-shapes.mjs";
import { intermediateArmor } from "./equipment-intermediate-armor.mjs";
import { handShape } from "./humanoid-hands.mjs";
import { centered, limbRings, sides, tailored, torsoRings } from "./humanoid-meshes.mjs";
import { loft } from "./mesh-builder.mjs";
import { restPosition } from "./skeleton-humanoid.mjs";

const thickness = { ligero: 0, pesado: 2 };
const paired = make => sides.flatMap(side => make(side, side === "l" ? 1 : -1));
const openShell = (material, rows, shape = tailored) => loft(material, rows, { sides: 12, shape, cap: [false, false] });
const expand = (rows, padding) => rows.map(([y, x, z, w, d, bind]) => [y, x, z, w + padding, d + padding, bind]);

function cuff(material, row, width = 0.024) {
  const [y, x, z, w, d, bind] = row;
  return openShell(material, [
    [y - width / 2, x, z, w + 0.005, d + 0.005, bind],
    [y, x, z, w + 0.009, d + 0.009, bind],
    [y + width / 2, x, z, w + 0.005, d + 0.005, bind],
  ]);
}

function head(m, grade) {
  const lower = 1.716 - grade * 0.011;
  const bulk = grade * 0.011;
  const rim = [lower, 0, -0.012, 0.119 + bulk, 0.120 + bulk, ["head"]];
  const dome = centered("head", [
    [1.773, 0.122 + bulk, 0.120 + bulk, -0.012],
    [1.825 + bulk, 0.099 + bulk, 0.097 + bulk, -0.011],
    [1.868 + bulk, 0.058 + bulk, 0.062 + bulk, -0.009],
    [1.882 + bulk, 0.021 + bulk, 0.027 + bulk, -0.009],
  ]);
  const parts = [
    loft(m.armor_primary, [rim, ...dome], { sides: 12, cap: [false, true], shape: (x, z, i) => [x, z, i === 0 ? 0.033 * z : 0] }),
    block(m.armor_secondary, [0, lower + 0.035, 0.105 + bulk], [0.189 + bulk, 0.034, 0.049], "head"),
    block(m.armor_accent, [0, lower + 0.038, 0.128 + bulk], [0.066 + bulk, 0.015, 0.012], "head"),
  ];
  if (grade > 0) parts.push(...paired((_, sign) =>
    block(m.armor_secondary, [sign * (0.111 + bulk), 1.691, -0.012], [0.043, 0.097 + bulk, 0.103], "head")));
  return parts;
}

function shoulders(m, grade) {
  return paired((side, sign) => {
    const joint = `shoulder_${side}`;
    const [x, y] = restPosition[joint];
    const w = 0.092 + grade * 0.017;
    const d = 0.102 + grade * 0.014;
    const center = x + sign * 0.096;
    return [
      profile(m.armor_primary, [
        [y - 0.097 - grade * 0.014, w * 0.83, d * 0.85, center],
        [y - 0.062, w, d, center],
        [y + 0.006 + grade * 0.014, w * 0.87, d * 0.86, center - sign * 0.012],
        [y + 0.024 + grade * 0.018, w * 0.52, d * 0.54, center - sign * 0.016],
      ], { joint, sides: 10, cap: [false, true] }),
      block(m.armor_secondary, [center, y - 0.036, d * 0.83], [w * 1.21, 0.051, 0.038], joint),
      block(m.armor_accent, [center + sign * 0.027, y - 0.036, d * 0.99], [0.024, 0.021, 0.018], joint),
    ];
  });
}

function chest(m, grade) {
  const female = torsoRings(true);
  const padding = 0.040 + grade * 0.013;
  const rows = torsoRings().map(([y, x, z, w, d, bind], i) => [
    y, x, Math.max(z, female[i][2]), Math.max(w, female[i][3]) + padding,
    Math.max(d, female[i][4]) + padding, bind,
  ]);
  if (grade === 2) {
    rows[0][3] = 0.218;
    rows[0][4] = 0.143;
  } else {
    rows[0][0] += 0.061;
  }
  const parts = [
    openShell(m.armor_primary, rows),
    cuff(m.armor_secondary, rows[0], 0.028),
    cuff(m.armor_secondary, rows.at(-1), 0.030),
    block(m.armor_accent, [0, 1.320, 0.168 + padding], [0.112, 0.031, 0.030], "chest"),
  ];
  if (grade > 0) parts.push(...paired((_, sign) =>
    block(m.armor_secondary, [sign * 0.087, 1.280, 0.140 + padding], [0.131, 0.109, 0.057], "chest")));
  if (grade === 2) parts.push(...paired((_, sign) =>
    block(m.armor_secondary, [sign * 0.075, 1.169, 0.125 + padding], [0.145, 0.066, 0.054], "spine")));
  return parts;
}

function back(m, grade) {
  const width = 0.22 + grade * 0.041;
  const length = 0.25 + grade * 0.052;
  return [
    block(m.armor_secondary, [0, 1.224, -0.166], [width * 0.86, length, 0.136], "chest"),
    block(m.armor_primary, [0, 1.224, -0.256], [width, length * 0.97, 0.119 + grade * 0.036], "chest"),
    ...paired((_, sign) => {
      const x = sign * width * 0.41;
      return [
        rod(m.armor_secondary, [x, 1.224 - length * 0.43, -0.285], [x, 1.224 + length * 0.41, -0.286],
          0.025 + grade * 0.006, { joint: "chest" }),
        block(m.armor_accent, [x, 1.277, -0.302 - grade * 0.018], [0.023, 0.057, 0.035], "chest"),
      ];
    }),
  ];
}

function bracers(m, grade) {
  return paired(side => {
    const rows = limbRings("forearm", side, false, 0.023 + grade * 0.008).slice(1, 5);
    const [y, x, z, w, d] = rows[2];
    const joint = `forearm_${side}`;
    return [
      openShell(m.armor_primary, rows),
      cuff(m.armor_secondary, rows.at(-1)),
      block(m.armor_accent, [x, y, z + d], [w * 0.66, 0.041 + grade * 0.026, 0.017], joint),
    ];
  });
}

function gloves(m, grade) {
  return paired((side, sign) => {
    const rows = grade === 0 ? limbRings("hand", side, false, 0.014).slice(2, 4)
      : handShape(side, false, 8).palm;
    const [y, x, z, w, d] = rows.at(-2);
    const joint = `hand_${side}`;
    return [
      loft(m.armor_secondary, rows, { sides: 10, shape: tailored, cap: [grade > 0, false] }),
      block(m.armor_primary, [x + sign * w * 0.79, y, z], [0.030, 0.061, d * 1.71], joint),
      block(m.armor_accent, [x + sign * (w + 0.010), y - 0.012, z], [0.014, 0.018, d * 1.29], joint),
    ];
  });
}

function belt(m, grade) {
  const w = 0.219 + grade * 0.010;
  const d = 0.153 + grade * 0.010;
  return [
    openShell(m.armor_secondary, centered("pelvis", [
      [1.012 - grade * 0.008, w, d], [1.032, w + 0.003, d + 0.003], [1.067, w - 0.008, d - 0.001],
    ])),
    block(m.armor_primary, [0, 1.039, d + 0.019], [0.116 + grade * 0.016, 0.067, 0.042], "pelvis"),
    block(m.armor_accent, [0, 1.038, d + 0.040], [0.064, 0.024, 0.012], "pelvis"),
    ...paired((_, sign) =>
      block(m.armor_primary, [sign * (w * 0.83), 0.996, 0.085], [0.074, 0.115, 0.069], "pelvis")),
  ];
}

function legs(m, grade) {
  return paired(side => {
    const rows = expand([
      ...limbRings("shin", side).slice(2, 4), ...limbRings("thigh", side).slice(0, 5),
    ], 0.025 + grade * 0.008);
    const joint = `shin_${side}`;
    const [x, y, z] = restPosition[joint];
    return [
      openShell(m.armor_primary, rows),
      cuff(m.armor_secondary, rows.at(-1)),
      block(m.armor_secondary, [x, y - 0.037, z + 0.082 + grade * 0.008],
        [0.121 + grade * 0.011, 0.149, 0.049], joint),
      block(m.armor_accent, [x, y - 0.018, z + 0.112 + grade * 0.008], [0.047, 0.029, 0.016], joint),
    ];
  });
}

function boots(m, grade) {
  return paired(side => {
    const foot = limbRings("foot", side, false, 0.024 + grade * 0.007);
    const shaft = limbRings("shin", side, false, 0.032 + grade * 0.007).slice(1, 3);
    const rows = [...foot.slice(0, 4), ...shaft];
    rows[0][0] -= 0.015;
    const [y, x, z, w, d] = foot[1];
    const joint = `foot_${side}`;
    return [
      loft(m.armor_primary, rows, { sides: 12, shape: tailored, cap: [true, false] }),
      loft(m.armor_secondary, expand(foot.slice(0, 2), 0.005), { sides: 12, shape: tailored }),
      block(m.armor_accent, [x, y + 0.022, z + d * 0.88], [w * 1.12, 0.022 + grade * 0.004, 0.043], joint),
    ];
  });
}

function accessory(m, grade) {
  const d = 0.087 + grade * 0.007;
  const x = -0.109;
  const y = 1.394;
  const z = 0.192 + grade * 0.011;
  return [
    block(m.armor_secondary, [x, y, z - 0.034], [0.066, 0.077, 0.094], "chest"),
    block(m.armor_primary, [x, y, z], [d, 0.071 + grade * 0.017, 0.062], "chest"),
    rod(m.armor_accent, [x, y, z + 0.028], [x, y, z + 0.041], 0.024, { joint: "chest", sides: 6 }),
    rod(m.armor_secondary, [x - 0.029, y + 0.018, z], [x - 0.033, y + 0.059 + grade * 0.009, z],
      0.007, { joint: "chest", tip: 0.003 }),
  ];
}

const meshBySlot = {
  armorHead: head,
  armorShoulders: shoulders,
  armorChest: chest,
  armorBack: back,
  armorBracers: bracers,
  armorGloves: gloves,
  armorBelt: belt,
  armorLegs: legs,
  armorBoots: boots,
  armorAccessory: accessory,
};

export const armorMesh = (slot, tier, materials) => tier === "intermedio"
  ? intermediateArmor(slot, materials)
  : meshBySlot[slot](materials, thickness[tier]);
