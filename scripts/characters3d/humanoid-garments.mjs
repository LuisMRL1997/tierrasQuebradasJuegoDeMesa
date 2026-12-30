import { centered, limbRings, pelvisRings, sides, tailored, torsoRings } from "./humanoid-meshes.mjs";
import { loft } from "./mesh-builder.mjs";

const section = (rings, start, stop) => rings.slice(start, stop);
const pair = make => sides.flatMap(make);
const tailoredLoft = (material, rows, sides = 12) => loft(material, rows, { sides, shape: tailored });

function paddedTorso(padding) {
  const female = torsoRings(true);
  return torsoRings().map(([y, x, z, w, d, bind], index) => [
    y, x, Math.max(z, female[index][2]), Math.max(w, female[index][3]) + padding,
    Math.max(d, female[index][4]) + padding, bind,
  ]);
}

function sleevelessShirt(torso, m) {
  const shoulder = torso.at(-2);
  shoulder[0] = 1.427;
  shoulder[3] = 0.177;
  shoulder[4] = 0.104;
  const collar = torso.at(-1);
  collar[0] = 1.475;
  collar[3] = 0.078;
  collar[4] = 0.070;
  const trim = [[1.463, 0, 0, 0.103, 0.081, collar[5]],
    [1.477, 0, 0, 0.079, 0.072, collar[5]]];
  return [
    loft(m.cloth, torso, { sides: 20, shape: tailored, cap: [true, false] }),
    loft(m.trim, trim, { sides: 20, shape: tailored, cap: [false, false] }),
  ];
}

function shirt(id, m) {
  const torso = paddedTorso(0.022);
  torso.at(-1)[3] = 0.070;
  torso.at(-1)[4] = 0.065;
  if (id === "sleeveless") return sleevelessShirt(torso, m);
  if (id === "tunic") {
    torso.unshift(...centered("pelvis", [
      [0.792, 0.230, 0.149, -0.002, ["pelvis", "spine", 0.10]],
      [0.917, 0.213, 0.136, 0, ["pelvis", "spine", 0.15]],
    ]));
  }
  const parts = [
    tailoredLoft(m.cloth, torso),
    tailoredLoft(m.trim, torso.slice(-2).map(([y, x, z, w, d, bind]) => [
      y + 0.004, x, z + 0.002, w + 0.002, d + 0.002, bind,
    ])),
  ];
  if (id !== "sleeveless") {
    parts.push(...pair(side => {
      const sleeves = limbRings("upper_arm", side, false, 0.022);
      sleeves.at(-1)[0] += 0.016;
      const rows = id === "long_sleeve"
        ? [...limbRings("forearm", side, false, 0.010).slice(1, -1), ...sleeves.slice(1)]
        : sleeves.slice(id === "short_sleeve" ? 2 : 1);
      const cuff = rows.slice(0, 2).map(([y, x, z, w, d, bind], index, [first]) => [
        index ? Math.min(y, first[0] + 0.022) : y - 0.006, x, z, w + 0.005, d + 0.005, bind,
      ]);
      return [tailoredLoft(m.cloth, rows, 10), tailoredLoft(m.trim, cuff, 10)];
    }));
  }
  if (id === "tunic") {
    parts.push(tailoredLoft(m.trim, torso.slice(0, 2).map(([y, x, z, w, d, bind], index) => [
      index ? 0.817 : y - 0.002, x, z, w + 0.003, d + 0.003, bind,
    ])));
    for (const [y, z] of [[1.272, 0.162], [1.318, 0.157], [1.365, 0.126]]) {
      parts.push(loft(m.metal, centered("chest", [
        [y - 0.009, 0.009, 0.008, z],
        [y, 0.013, 0.012, z],
        [y + 0.009, 0.009, 0.008, z],
      ]), { sides: 6 }));
    }
  }
  return parts;
}

function pants(id, m) {
  return [
    tailoredLoft(m.cloth, pelvisRings(true).map(([y, x, z, w, d, bind]) => [y, x, z, w + 0.016, d + 0.013, bind])),
    ...pair(side => {
      const thigh = limbRings("thigh", side, false, 0.012);
      const rows = id === "long"
        ? [...limbRings("shin", side, false, 0.009).slice(1, -1), ...thigh.slice(1)]
        : thigh.slice(2);
      return [tailoredLoft(m.cloth, rows, 10)];
    }),
  ];
}

function footwear(id, m) {
  return pair(side => {
    const foot = limbRings("foot", side, false, 0.011);
    foot[0][0] -= 0.012;
    const shaft = limbRings("shin", side, false, 0.022);
    const rows = [...foot.slice(0, 4), ...shaft.slice(1, id === "boots_high" ? 5 : id === "shoes" ? 2 : 3)];
    const top = rows.at(-1);
    return [
      tailoredLoft(m.leather, rows, 10),
      tailoredLoft(m.sole, foot.slice(0, 2).map(([y, x, z, w, d, bind]) => [y, x, z, w + 0.004, d + 0.004, bind]), 10),
      tailoredLoft(m.trim, [
        [top[0] - 0.016, ...top.slice(1)],
        [top[0] + 0.006, top[1], top[2], top[3] + 0.004, top[4] + 0.004, top[5]],
      ], 10),
    ];
  });
}

function gloves(id, m) {
  return pair(side => {
    const hand = limbRings("hand", side, false, 0.007);
    const rows = section(hand, id === "gloves_full" ? 0 : 2);
    const top = rows.at(-1);
    return [
      tailoredLoft(m.leather, rows, 10),
      tailoredLoft(m.trim, [[top[0] - 0.016, ...top.slice(1)], [top[0] + 0.005, ...top.slice(1)]], 10),
    ];
  });
}

function belt(m) {
  const lower = ["pelvis", "spine", 0.24];
  const upper = ["pelvis", "spine", 0.31];
  return [
    tailoredLoft(m.leather, centered("pelvis", [
      [1.005, 0.210, 0.143, 0.004, lower],
      [1.020, 0.212, 0.147, 0.004, lower],
      [1.055, 0.201, 0.144, 0.003, upper],
      [1.061, 0.198, 0.143, 0.003, upper],
    ])),
    tailoredLoft(m.metal, centered("pelvis", [
      [1.005, 0.034, 0.011, 0.145, lower],
      [1.013, 0.048, 0.014, 0.156, lower],
      [1.050, 0.044, 0.014, 0.157, upper],
      [1.061, 0.033, 0.011, 0.145, upper],
    ]), 8),
  ];
}

function cloak(m) {
  const rows = centered("chest", [
    [0.615, 0.252, 0.027, -0.203, ["pelvis", "spine", 0.16]],
    [0.816, 0.238, 0.035, -0.202, ["pelvis", "spine", 0.26]],
    [1.051, 0.215, 0.044, -0.170, ["spine", "chest", 0.18]],
    [1.261, 0.208, 0.053, -0.110, ["spine", "chest", 0.82]],
    [1.380, 0.225, 0.064, -0.068],
    [1.439, 0.143, 0.060, -0.034],
    [1.452, 0.063, 0.061, -0.023],
  ]);
  return [
    loft(m.cloth, rows, {
      sides: 16,
      shape: (x, z, ring, angle) => [x, z + Math.sin(angle * 5) * (ring < 4 ? 0.18 : 0.02)],
    }),
    tailoredLoft(m.trim, rows.slice(-2), 10),
  ];
}

export const garmentMeshes = {
  shirt,
  pants,
  boots: footwear,
  gloves,
  belt: (_, material) => belt(material),
  cape: (_, material) => cloak(material),
};
