import { loft } from "./mesh-builder-quadruped.mjs";
import { limbs } from "./skeleton-quadruped.mjs";

const profiles = {
  canine_wolf: {
    rump: [0.25, 0.24], waist: [0.22, 0.22], chest: [0.31, 0.34], crest: 0.04,
    cheek: [0.205, 0.19], brow: [0.18, 0.17], muzzle: [0.108, 0.080, 1.46],
    chin: [0.086, 0.048], leg: 1, foot: [0.099, 0.15], eye: [0.165, 1.445, 1.13],
  },
  feline_tiger: {
    rump: [0.31, 0.27], waist: [0.265, 0.245], chest: [0.325, 0.34], crest: 0.025,
    cheek: [0.25, 0.213], brow: [0.211, 0.174], muzzle: [0.164, 0.090, 1.38],
    chin: [0.118, 0.058], leg: 1.16, foot: [0.117, 0.16], eye: [0.174, 1.46, 1.19],
  },
  ursid_bear: {
    rump: [0.33, 0.32], waist: [0.335, 0.31], chest: [0.402, 0.44], crest: 0.16,
    cheek: [0.225, 0.203], brow: [0.193, 0.143], muzzle: [0.128, 0.086, 1.39],
    chin: [0.112, 0.052], leg: 1.37, foot: [0.12, 0.174], eye: [0.170, 1.452, 1.155],
  },
  ungulate_deer: {
    rump: [0.23, 0.27], waist: [0.17, 0.20], chest: [0.218, 0.283], crest: 0,
    cheek: [0.144, 0.147], brow: [0.125, 0.138], muzzle: [0.066, 0.058, 1.40],
    chin: [0.057, 0.037], leg: 0.8, foot: [0.062, 0.091], eye: [0.12, 1.47, 1.12],
  },
};

profiles.feline_lion = {
  ...profiles.feline_tiger, rump: [0.27, 0.24], waist: [0.24, 0.23], chest: [0.37, 0.39],
  crest: 0.09, cheek: [0.244, 0.220], muzzle: [0.150, 0.105, 1.43],
};
profiles.canine_fox = {
  ...profiles.canine_wolf, rump: [0.20, 0.19], waist: [0.17, 0.17], chest: [0.24, 0.26],
  cheek: [0.166, 0.15], brow: [0.151, 0.14], muzzle: [0.070, 0.055, 1.48], leg: 0.80,
  eye: [0.132, 1.438, 1.13], foot: [0.081, 0.121],
};
profiles.feline_lynx = {
  ...profiles.feline_tiger, rump: [0.245, 0.258], chest: [0.285, 0.31], cheek: [0.266, 0.180],
  brow: [0.195, 0.155], muzzle: [0.116, 0.080, 1.30], leg: 0.98, eye: [0.159, 1.452, 1.16],
};

function torso(profile, m) {
  const { rump, waist, chest, crest, cheek } = profile;
  return loft(m.coat, [
    [0, 1.075, -0.94, rump[0] * 0.39, rump[1] * 0.58, "pelvis"],
    [0, 1.08, -0.75, ...rump, "pelvis"],
    [0, 1.10, -0.50, ...rump, ["pelvis", "spine", 0.22]],
    [0, 1.115, -0.16, ...waist, ["pelvis", "spine", 0.85]],
    [0, 1.11 + crest * 0.30, 0.17, chest[0] * 0.91, chest[1] * 0.94, ["spine", "chest", 0.55]],
    [0, 1.13 + crest * 0.43, 0.48, ...chest, "chest"],
    [0, 1.13 + crest * 0.25, 0.64, chest[0] * 0.79, chest[1] * 0.85, ["chest", "neck", 0.16]],
    [0, 1.23, 0.76, Math.max(cheek[0] * 0.86, 0.112), chest[1] * 0.61, ["chest", "neck", 0.63]],
    [0, 1.37, 0.88, cheek[0] * 0.78, cheek[1] * 0.94, ["neck", "head", 0.45]],
    [0, 1.41, 0.99, cheek[0] * 0.72, cheek[1] * 0.86, "head"],
  ], {
    sides: 20,
    faceMaterial: (row, angle) => Math.sin(angle) < (row > 4 ? -0.55 : -0.74) ? m.markings : m.coat,
  });
}

function head(profile, m) {
  const { cheek, brow, muzzle: [wide, deep, tip], chin: [jawWidth, jawDepth], eye } = profile;
  const surfaces = [
    loft(m.coat, [
      [0, 1.408, 0.845, cheek[0] * 0.63, cheek[1] * 0.76, "head"],
      [0, 1.412, 0.955, ...cheek, "head"],
      [0, 1.415, 1.07, ...brow, "head"],
      [0, 1.363, 1.19, wide * 1.12, deep * 1.22, "head"],
      [0, 1.333, tip - 0.044, wide, deep * 0.80, "head"],
      [0, 1.332, tip, wide * 0.80, deep * 0.65, "head"],
    ], { sides: 16, faceMaterial: (row, angle) => row >= 2 && Math.sin(angle) < -0.15 ? m.markings : m.coat }),
    loft(m.nose, [
      [0, 1.344, tip - 0.040, wide * 0.88, deep * 0.65, "head"],
      [0, 1.340, tip + 0.014, wide * 0.69, deep * 0.54, "head"],
      [0, 1.334, tip + 0.024, wide * 0.48, deep * 0.40, "head"],
    ], { sides: 10 }),
    loft(m.markings, [
      [0, 1.28, 1.02, jawWidth * 0.8, jawDepth, "jaw"],
      [0, 1.259, 1.16, jawWidth * 1.13, jawDepth, "jaw"],
      [0, 1.255, tip - 0.028, jawWidth * 0.83, jawDepth * 0.63, "jaw"],
      [0, 1.26, tip + 0.002, jawWidth * 0.55, jawDepth * 0.43, "jaw"],
    ]),
    loft(m.mouth, [
      [0, 1.288, 1.08, jawWidth * 0.72, 0.016, "jaw"],
      [0, 1.287, tip - 0.035, jawWidth * 0.66, 0.008, "jaw"],
    ]),
  ];
  for (const side of [-1, 1]) {
    const [x, y, z] = eye;
    for (const [slot, shift, radius, height] of [[m.nose, 0, 0.054, 0.031], [m.iris, 0.013, 0.037, 0.025],
      [m.pupil, 0.024, 0.016, 0.019], [m.glint, 0.028, 0.006, 0.006]]) {
      surfaces.push(loft(slot, [
        [(x - 0.009 + shift) * side, y, z + shift, radius * 0.91, height * 0.82, "head"],
        [(x + 0.002 + shift) * side, y, z + shift + 0.007, radius, height, "head"],
      ], { sides: 8 }));
    }
  }
  return surfaces;
}

function leg(profile, m, { id, front, x, z, y, bend, base }, hoof) {
  const upper = `upper_${id}`;
  const lower = `lower_${id}`;
  const paw = `paw_${id}`;
  const body = front ? "chest" : "pelvis";
  const k = profile.leg;
  const limb = loft(m.coat, [
    [x * 0.38, y + 0.145, z - 0.035, 0.079 * k, 0.106 * k, [body, base, 0.22]],
    [x * 0.82, y - 0.055, z - (front ? 0.032 : 0), 0.127 * k, 0.158 * k, [base, upper, 0.48]],
    [x, y - 0.26, z + bend * 0.57, 0.095 * k, 0.132 * k, upper],
    [x, y - 0.47, z + bend, 0.068 * k, 0.090 * k, [upper, lower, 0.59]],
    [x, 0.35, z + bend * 0.58, 0.051 * k, 0.063 * k, lower],
    [x, 0.17, z + bend * 0.10, 0.050 * k, 0.056 * k, [lower, paw, 0.74]],
    [x, 0.109, z, 0.061 * k, 0.063 * k, paw],
  ], { sides: 12 });

  const [width, depth] = profile.foot;
  const foot = loft(hoof ? m.hoof : m.coat, [
    [x, 0.182, z, width * 0.55, depth * 0.34, paw],
    [x, 0.099, z, width * 0.88, depth * 0.68, paw],
    [x, 0.043, z, width, depth, paw],
    [x, 0.012, z, width * 0.89, depth * 0.94, paw],
  ], { sides: 12, levelRings: true });
  const toes = [-1, 1].map(side => loft(hoof ? m.nose : m.claw, [
    [x + side * width * 0.44, 0.042, z + depth * 0.59, width * 0.20, 0.029, paw],
    [x + side * width * 0.42, 0.026, z + depth * 0.98, width * 0.145, 0.014, paw],
  ], { sides: 6 }));
  return [limb, foot, ...toes];
}

// El caballo comparte rig y clips: solo cambia la malla, con el cuello y la cabeza más altos.
export const equineHeadOffset = Object.freeze([0, 0.22, -0.02]);
profiles.equine_horse = {
  rump: [0.29, 0.31], waist: [0.25, 0.27], chest: [0.29, 0.36], crest: 0.03,
  cheek: [0.150, 0.165], brow: [0.128, 0.140], muzzle: [0.086, 0.098, 1.56],
  chin: [0.068, 0.045], leg: 1.05, foot: [0.092, 0.118], eye: [0.130, 1.47, 1.11],
};

function equineTorso({ rump, waist, chest }, m) {
  return loft(m.coat, [
    [0, 1.09, -0.95, rump[0] * 0.45, rump[1] * 0.6, "pelvis"],
    [0, 1.12, -0.77, ...rump, "pelvis"],
    [0, 1.12, -0.50, ...rump, ["pelvis", "spine", 0.22]],
    [0, 1.09, -0.16, ...waist, ["pelvis", "spine", 0.85]],
    [0, 1.10, 0.20, chest[0] * 0.94, chest[1] * 0.92, ["spine", "chest", 0.55]],
    [0, 1.15, 0.50, ...chest, "chest"],
    [0, 1.24, 0.68, 0.205, 0.29, ["chest", "neck", 0.3]],
    [0, 1.42, 0.82, 0.130, 0.215, ["chest", "neck", 0.8]],
    [0, 1.57, 0.91, 0.108, 0.170, ["neck", "head", 0.45]],
    [0, 1.64, 0.98, 0.100, 0.130, "head"],
  ], { sides: 20, faceMaterial: (row, angle) => Math.sin(angle) < -0.8 ? m.markings : m.coat });
}

// Sube la cabeza hasta el cuello equino e inclina el hocico hacia el suelo alrededor de la nuca.
function equineSkull(surface) {
  const pivot = [0, 1.45, 1.02];
  const [cos, sin] = [Math.cos(0.5), Math.sin(0.5)];
  const turn = ([x, y, z]) => [x, y * cos - z * sin, y * sin + z * cos];
  const vectors = values => values.flatMap((_, index) => index % 3 ? [] : [values.slice(index, index + 3)]);
  return {
    ...surface,
    positions: vectors(surface.positions).flatMap(point => turn(point.map((value, axis) => value - pivot[axis]))
      .map((value, axis) => value + pivot[axis] + equineHeadOffset[axis])),
    normals: vectors(surface.normals).flatMap(turn),
  };
}

export function bodySurfaces(id, materials) {
  const profile = profiles[id];
  const horse = id === "equine_horse";
  const skull = head(profile, materials);
  return [
    ...(horse ? [equineTorso(profile, materials), ...skull.flat().map(equineSkull)]
      : [torso(profile, materials), ...skull]),
    ...limbs.flatMap(limb => leg(profile, materials, limb, horse || id === "ungulate_deer")),
  ];
}
