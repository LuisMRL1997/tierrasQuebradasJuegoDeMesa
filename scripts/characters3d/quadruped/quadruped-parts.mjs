import { elementalSurfaces } from "../components/elemental-effects.mjs";
import { spine } from "../components/natural-parts.mjs";
import { loft } from "./mesh-builder-quadruped.mjs";

const earProfiles = {
  pointed: [[0.124, 1.510, 0.975, 0.080, 0.057], [0.153, 1.638, 0.946, 0.058, 0.037], [0.174, 1.746, 0.920, 0.008, 0.009]],
  rounded: [[0.143, 1.514, 0.975, 0.071, 0.053], [0.183, 1.613, 0.946, 0.071, 0.038], [0.197, 1.674, 0.940, 0.032, 0.024]],
  long_deer: [[0.093, 1.513, 0.948, 0.045, 0.037], [0.218, 1.625, 0.898, 0.073, 0.038], [0.346, 1.711, 0.850, 0.054, 0.027], [0.430, 1.728, 0.823, 0.008, 0.008]],
  equine: [[0.070, 1.745, 0.975, 0.050, 0.040], [0.092, 1.865, 0.955, 0.040, 0.027], [0.105, 1.955, 0.945, 0.005, 0.006]],
  tufted: [[0.143, 1.509, 0.970, 0.074, 0.048], [0.195, 1.638, 0.944, 0.055, 0.035], [0.239, 1.730, 0.922, 0.011, 0.011], [0.260, 1.795, 0.910, 0.004, 0.005]],
};

function ears(id, m) {
  return [-1, 1].flatMap(side => loft(m.coat, earProfiles[id].map(([x, ...rest]) => [side * x, ...rest, "head"]), {
    sides: 10,
    faceMaterial: (row, angle) => id === "tufted" && row === 2 ? m.nose :
      Math.sin(angle) < -0.32 ? m.inner_ear : m.coat,
  }));
}

const tailProfiles = {
  bushy: [[0, 1.16, -0.80, 0.085, 0.089, "tail_1"], [0, 1.105, -0.998, 0.093, 0.105, "tail_1"],
    [0, 0.98, -1.185, 0.116, 0.132, ["tail_1", "tail_2", 0.72]], [0, 0.824, -1.421, 0.10, 0.116, ["tail_2", "tail_3", 0.52]],
    [0, 0.735, -1.54, 0.065, 0.077, "tail_3"], [0, 0.738, -1.633, 0.008, 0.012, "tail_3"]],
  long_feline: [[0, 1.16, -0.80, 0.078, 0.082, "tail_1"], [0, 1.125, -1.01, 0.065, 0.065, "tail_1"],
    [0.01, 1.01, -1.22, 0.05, 0.052, ["tail_1", "tail_2", 0.79]], [0.025, 0.86, -1.46, 0.043, 0.048, ["tail_2", "tail_3", 0.71]],
    [0.076, 0.81, -1.67, 0.039, 0.043, "tail_3"], [0.15, 0.85, -1.81, 0.038, 0.040, "tail_3"],
    [0.18, 0.92, -1.87, 0.012, 0.015, "tail_3"]],
  horse_tail: [[0, 1.19, -0.90, 0.055, 0.060, "tail_1"], [0, 1.17, -1.06, 0.10, 0.11, "tail_1"],
    [0, 0.99, -1.19, 0.115, 0.13, ["tail_1", "tail_2", 0.7]], [0, 0.80, -1.25, 0.105, 0.115, ["tail_2", "tail_3", 0.5]],
    [0, 0.66, -1.29, 0.065, 0.07, "tail_3"], [0, 0.58, -1.30, 0.008, 0.01, "tail_3"]],
  short_stub: [[0, 1.18, -0.84, 0.10, 0.092, "tail_1"], [0, 1.177, -0.978, 0.087, 0.078, "tail_1"],
    [0, 1.15, -1.07, 0.032, 0.034, "tail_1"]],
  spiked: [[0, 1.16, -0.80, 0.087, 0.081, "tail_1"], [0, 1.122, -1.011, 0.078, 0.08, "tail_1"],
    [0, 1.0, -1.22, 0.065, 0.068, ["tail_1", "tail_2", 0.72]], [0, 0.848, -1.458, 0.050, 0.058, ["tail_2", "tail_3", 0.62]],
    [0, 0.795, -1.57, 0.035, 0.040, "tail_3"], [0, 0.82, -1.72, 0.009, 0.011, "tail_3"]],
};

function tail(id, m) {
  const profile = id === "lion_tuft" ? tailProfiles.long_feline.map((ring, index) => {
    if (index !== 5) return ring;
    return [ring[0], ring[1], ring[2], 0.086, 0.092, ring[5]];
  }) : tailProfiles[id];
  const surfaces = [loft(m.coat, profile, {
    faceMaterial: (row, angle) => id === "horse_tail" ? m.markings : (id === "bushy" && row > 2 && Math.sin(angle) > 0) ||
      (id === "lion_tuft" && row >= 4) ? m.markings : m.coat,
  })];
  if (id === "spiked") {
    surfaces.push(...[[1.175, -1.01, "tail_1"], [1.071, -1.23, "tail_2"], [0.915, -1.46, "tail_3"]]
      .map(([y, z, bone]) => loft(m.horn, [
        [0, y, z, 0.045, 0.048, bone],
        [0, y + 0.15, z - 0.063, 0.005, 0.005, bone],
      ], { sides: 6 })));
  }
  return surfaces;
}

function antlers(id, m) {
  const royal = id === "royal_branching";
  const main = [[0.091, 1.53, 1.018, 0.041], [0.124, 1.735, 1.0, 0.034], [0.238, 1.931, 0.923, 0.027],
    [0.314, 2.11, 0.811, 0.019], [0.353, 2.25, 0.729, 0.004]];
  const branches = [
    [[0.121, 1.723, 0.999, 0.030], [0.159, 1.829, 1.131, 0.018], [0.197, 1.952, 1.187, 0.004]],
    [[0.228, 1.913, 0.931, 0.025], [0.332, 1.997, 0.999, 0.015], [0.403, 2.132, 1.042, 0.004]],
    [[0.299, 2.074, 0.832, 0.020], [0.405, 2.17, 0.828, 0.013], [0.455, 2.278, 0.853, 0.004]],
  ];
  if (royal) branches.push(
    [[0.247, 1.95, 0.908, 0.022], [0.217, 2.067, 0.771, 0.015], [0.242, 2.200, 0.684, 0.004]],
    [[0.382, 2.14, 0.829, 0.016], [0.493, 2.214, 0.744, 0.004]],
  );
  return [-1, 1].flatMap(side => [main, ...branches].map(profile => loft(m.antler, profile.map(([x, y, z, radius]) =>
    [side * x * (royal ? 1.18 : 1), y, z, radius, radius * 0.85, "head"]), { sides: 7 })));
}

function fangs(id, m) {
  const saber = id === "saber_fangs";
  return [-1, 1].flatMap(side => loft(m.ivory, [
    [side * (saber ? 0.121 : 0.084), 1.331, 1.292, saber ? 0.040 : 0.026, 0.035, "head"],
    [side * (saber ? 0.127 : 0.090), saber ? 1.207 : 1.258, 1.31, saber ? 0.026 : 0.013, 0.022, "head"],
    [side * (saber ? 0.118 : 0.089), saber ? 1.096 : 1.218, 1.276, 0.004, 0.005, "head"],
  ], { sides: 8 }));
}

function horns(id, m) {
  const ram = id === "ram_horns";
  const profile = ram ?
    [[0.115, 1.54, 0.927, 0.091], [0.247, 1.637, 0.889, 0.074], [0.31, 1.491, 0.797, 0.058],
      [0.345, 1.332, 0.846, 0.046], [0.367, 1.303, 0.995, 0.031], [0.361, 1.403, 1.063, 0.005]] :
    [[0.110, 1.544, 0.963, 0.069], [0.189, 1.685, 0.899, 0.051], [0.265, 1.827, 0.790, 0.033],
      [0.334, 1.901, 0.663, 0.006]];
  return [-1, 1].flatMap(side => loft(m.horn, profile.map(([x, y, z, width]) =>
    [x * side, y, z, width, width * 0.86, "head"]), { sides: 10 }));
}

function band(m, z, y, width, depth, bone) {
  return loft(m.leather, [
    [0, y, z - 0.046, width, depth, bone],
    [0, y + 0.018, z + 0.046, width * 0.90, depth * 0.96, bone],
  ], { sides: 24, faceMaterial: (row, angle) => Math.sin(angle) < -0.92 ? m.metal : m.leather });
}

function accessory(id, m) {
  if (id === "leather_collar") return band(m, 0.805, 1.274, 0.186, 0.259, "neck");
  if (id === "runic_harness") {
    return [
      band(m, 0.755, 1.230, 0.232, 0.302, "neck"),
      band(m, 0.281, 1.138, 0.315, 0.366, "chest"),
      ...loft(m.rune, [[0, 1.50, 0.26, 0.131, 0.115, "chest"], [0, 1.55, 0.26, 0.071, 0.066, "chest"]], { sides: 6, flat: true }),
    ];
  }
  return loft(m.cloth, [
    [0, 1.38, -0.653, 0.20, 0.076, "pelvis"],
    [0, 1.35, -0.49, 0.29, 0.121, ["pelvis", "spine", 0.43]],
    [0, 1.35, -0.159, 0.285, 0.119, "spine"],
    [0, 1.419, 0.207, 0.328, 0.117, ["spine", "chest", 0.68]],
    [0, 1.433, 0.289, 0.269, 0.06, "chest"],
  ], { sides: 12, faceMaterial: (row, angle) => row === 0 || row === 3 || Math.abs(Math.cos(angle)) > 0.89 ? m.trim : m.cloth });
}

function elemental(id, m) {
  if (id !== "ice_crystals") {
    return elementalSurfaces(loft, id, [
      ["chest", [0, 1.42, 0.45], 0.55], ["spine", [-0.17, 1.31, 0.11], 0.47],
      ["spine", [0.17, 1.31, 0.11], 0.47], ["pelvis", [0, 1.28, -0.48], 0.49],
      ["tail_1", [0, 1.18, -0.95], 0.28],
    ]);
  }
  const crystals = [
    [0, 1.33, 0.46, 0.40, 0.107, 0.0, "chest"], [0, 1.32, 0.14, 0.43, 0.105, 0.0, "spine"],
    [0, 1.23, -0.16, 0.38, 0.09, 0.0, "spine"], [0, 1.25, -0.47, 0.28, 0.09, 0.0, "pelvis"],
    [0, 1.27, -0.72, 0.23, 0.071, 0.0, "pelvis"], [0, 1.14, -1.00, 0.20, 0.063, 0.0, "tail_1"],
    [0, 1.05, -1.23, 0.15, 0.048, 0.0, "tail_2"],
    ...[-1, 1].flatMap(side => [
      [side * 0.16, 1.33, 0.34, 0.27, 0.080, side * 0.16, "chest"],
      [side * 0.20, 1.22, 0.15, 0.25, 0.073, side * 0.15, "spine"],
      [side * 0.14, 1.28, -0.40, 0.22, 0.062, side * 0.09, "pelvis"],
    ]),
  ];
  return crystals.flatMap(([x, y, z, height, width, shear, bone], index) => loft(m.ice, [
    [x, y, z, width * 0.74, width * 0.64, bone],
    [x + shear * 0.45, y + height * 0.45, z - height * 0.12, width, width * 0.69, bone],
    [x + shear, y + height, z - height * 0.49, 0.004, 0.005, bone],
  ], { sides: 5, flat: true, faceMaterial: (row, angle) => (angle > 3.1) === (index % 3 === 0) ? m.ice_edge : m.ice }));
}

function horseMane(m) {
  const top = [[0, 1.86, 1.02, "head"], [0, 1.82, 0.91, ["neck", "head", 0.5]], [0, 1.70, 0.78, ["chest", "neck", 0.8]],
    [0, 1.57, 0.66, ["chest", "neck", 0.4]], [0, 1.50, 0.52, "chest"]];
  const ridge = loft(m.markings, top.map(([x, y, z, bone], index) =>
    [x, y, z, 0.035, index === 0 || index === 4 ? 0.05 : 0.09, bone]), { sides: 8 });
  const forelock = spine(loft, m.markings, "head", [0, 1.84, 1.06], [0, -0.12, 0.13], 0.055);
  return [ridge, forelock];
}

function crest(id, m) {
  if (id === "horse_mane") return horseMane(m);
  const collar = loft(m.markings, [
    [0, 1.29, 0.45, 0.26, 0.30, "chest"],
    [0, 1.34, 0.65, 0.41, 0.46, ["chest", "neck", 0.58]],
    [0, 1.36, 0.83, 0.39, 0.43, "neck"],
    [0, 1.44, 0.99, 0.26, 0.26, ["neck", "head", 0.69]],
  ], { sides: 15 });
  const locks = [-1, 1].flatMap(side => [
    spine(loft, m.markings, "neck", [side * 0.26, 1.58, 0.73], [side * 0.17, -0.10, -0.29], 0.13),
    spine(loft, m.markings, "neck", [side * 0.27, 1.30, 0.73], [side * 0.14, -0.32, -0.23], 0.15),
    spine(loft, m.markings, "chest", [side * 0.13, 1.01, 0.71], [side * 0.04, -0.26, -0.12], 0.13),
  ]);
  return [collar, ...locks];
}

export const partFactories = { ears, tail, antlers, fangs, horns, accessory, elemental, crest };
