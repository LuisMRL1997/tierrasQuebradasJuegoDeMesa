import { loft } from "./mesh-builder.mjs";
import { restPosition } from "./skeleton-humanoid.mjs";

export const sides = ["l", "r"];
export const centered = (joint, rows) => rows.map(([y, width, depth, z = 0, binding = [joint]]) => [
  y, 0, z, width, depth, binding,
]);

const rounded = (value, exponent = 0.79) => Math.sign(value) * Math.abs(value) ** exponent;
export const tailored = (x, z) => [rounded(x), rounded(z)];

export function torsoRings(female = false) {
  return centered("chest", [
    [1.015, female ? 0.181 : 0.175, 0.107, 0, ["pelvis", "spine", 0.17]],
    [1.083, female ? 0.151 : 0.164, 0.101, 0, ["pelvis", "spine", 0.65]],
    [1.185, female ? 0.147 : 0.181, 0.102, 0, ["spine", "chest", 0.2]],
    [1.285, female ? 0.184 : 0.214, female ? 0.123 : 0.113, female ? 0.022 : 0.006, ["spine", "chest", 0.85]],
    [1.352, female ? 0.192 : 0.22, 0.099, 0, ["chest"]],
    [1.409, female ? 0.185 : 0.209, 0.085, 0, ["chest"]],
    [1.455, 0.071, 0.067, 0, ["chest", "neck", 0.18]],
  ]);
}

export function pelvisRings(female = false) {
  return centered("pelvis", [
    [0.822, female ? 0.181 : 0.168, 0.088, 0.008],
    [0.873, female ? 0.212 : 0.192, female ? 0.115 : 0.107, -0.002],
    [0.965, female ? 0.203 : 0.188, 0.113, -0.005],
    [1.044, female ? 0.169 : 0.171, 0.104, 0, ["pelvis", "spine", 0.34]],
  ]);
}

const limbProfiles = {
  upper_arm: [
    ["forearm", -0.031, 0.042, 0.043, "upper_arm", 0.22],
    ["forearm", 0, 0.047, 0.045, "upper_arm", 0.5],
    ["forearm", 0.075, 0.057, 0.061, "upper_arm", 0.89],
    ["upper_arm", -0.074, 0.066, 0.066, "shoulder", 0.14, 0.028],
    ["upper_arm", -0.015, 0.061, 0.065, "shoulder", 0.37, 0.007],
    ["upper_arm", 0.042, 0.037, 0.046, "shoulder", 0.67, -0.028],
  ],
  forearm: [
    ["hand", -0.021, 0.029, 0.031, "forearm", 0.25],
    ["hand", 0.023, 0.032, 0.033, "forearm", 0.72],
    ["hand", 0.097, 0.041, 0.042, "forearm", 1, -0.027],
    ["forearm", -0.064, 0.047, 0.048, "hand", 0.04, 0.022],
    ["forearm", -0.031, 0.042, 0.043, "upper_arm", 0.22],
    ["forearm", 0, 0.047, 0.045, "upper_arm", 0.5],
  ],
  hand: [
    ["hand", -0.139, 0.019, 0.022, "hand", 0, 0.015, 0.022],
    ["hand", -0.111, 0.026, 0.026, "hand", 0, 0.016, 0.015],
    ["hand", -0.067, 0.033, 0.031, "hand", 0, 0.013, 0.008],
    ["hand", -0.021, 0.029, 0.031, "forearm", 0.25],
    ["hand", 0.023, 0.032, 0.033, "forearm", 0.72],
  ],
  thigh: [
    ["shin", -0.048, 0.060, 0.065, "thigh", 0.23],
    ["shin", 0, 0.062, 0.069, "thigh", 0.5],
    ["shin", 0.099, 0.076, 0.083, "thigh", 0.9],
    ["thigh", -0.133, 0.098, 0.096, "pelvis", 0.03],
    ["thigh", -0.032, 0.108, 0.103, "pelvis", 0.28],
    ["thigh", 0.023, 0.091, 0.096, "pelvis", 0.55],
  ],
  shin: [
    ["foot", -0.026, 0.039, 0.043, "shin", 0.22],
    ["foot", 0.034, 0.041, 0.046, "shin", 0.83],
    ["foot", 0.121, 0.052, 0.056, "shin", 1],
    ["shin", -0.136, 0.066, 0.070, "thigh", 0, 0, -0.021],
    ["shin", -0.048, 0.060, 0.065, "thigh", 0.23],
    ["shin", 0, 0.062, 0.069, "thigh", 0.5],
  ],
  foot: [
    ["foot", -0.084, 0.052, 0.105, "foot", 0, 0.003, 0.048],
    ["foot", -0.066, 0.061, 0.119, "foot", 0, 0.004, 0.048],
    ["foot", -0.036, 0.058, 0.113, "foot", 0, 0.002, 0.045],
    ["foot", -0.026, 0.039, 0.043, "shin", 0.22],
    ["foot", 0.034, 0.041, 0.046, "shin", 0.83],
  ],
};

export function limbRings(part, side, female = false, padding = 0) {
  const sign = side === "l" ? 1 : -1;
  const arm = ["upper_arm", "forearm", "hand"].includes(part);
  const scale = female && arm ? 0.88 : 1;
  return limbProfiles[part].map(([joint, offset, width, depth, joint2, share, dx = 0, dz = 0]) => {
    const [x, y, z] = restPosition[`${joint}_${side}`];
    return [y + offset, x + sign * dx, z + dz, width * scale + padding, depth * scale + padding,
      [`${joint}_${side}`, joint2 === "pelvis" ? joint2 : `${joint2}_${side}`, share]];
  });
}

export function headRings(female) {
  return centered("head", [
    [1.547, female ? 0.043 : 0.047, 0.046, 0.022, ["head", "neck", 0.12]],
    [1.572, female ? 0.059 : 0.074, 0.068, 0.013],
    [1.615, female ? 0.080 : 0.088, 0.081, 0.009],
    [1.662, female ? 0.091 : 0.098, 0.087, 0.003],
    [1.715, female ? 0.095 : 0.099, 0.092, -0.003],
    [1.77, 0.088, 0.085, -0.009],
    [1.816, 0.064, 0.060, -0.009],
    [1.832, 0.029, 0.032, -0.013],
  ]);
}

export function bodyMeshes(female, material) {
  const head = [loft(material.skin, headRings(female), { sides: 12, shape: tailored })];
  head.push(loft(material.skin, [
    [1.625, 0, 0.092, 0.017, 0.020, ["head"]],
    [1.640, 0, 0.104, 0.020, 0.026, ["head"]],
    [1.650, 0, 0.110, 0.016, 0.026, ["head"]],
    [1.684, 0, 0.093, 0.010, 0.015, ["head"]],
    [1.700, 0, 0.086, 0.008, 0.010, ["head"]],
  ], { sides: 8 }));
  head.push(loft(material.lip, centered("head", [
    [1.596, 0.018, 0.005, 0.087],
    [1.600, 0.031, 0.007, 0.087],
    [1.604, 0.025, 0.005, 0.088],
  ]), { sides: 8 }));
  const eyes = [];
  for (const sign of [1, -1]) {
    const x = sign * 0.042;
    head.push(loft(material.skin, [
      [1.617, sign * 0.082, 0.001, 0.011, 0.017, ["head"]],
      [1.653, sign * 0.098, 0.001, 0.015, 0.021, ["head"]],
      [1.681, sign * 0.098, -0.002, 0.010, 0.014, ["head"]],
    ], { sides: 8 }));
    head.push(loft(material.lip, [
      [1.691, x, 0.086, 0.017, 0.007, ["head"]],
      [1.696, x, 0.087, 0.023, 0.010, ["head"]],
      [1.701, x - sign * 0.005, 0.088, 0.018, 0.008, ["head"]],
    ], { sides: 8 }));
    eyes.push(loft(material.sclera, [
      [1.668, x, 0.085, 0.013, 0.009, ["head"]],
      [1.676, x, 0.086, 0.020, 0.013, ["head"]],
      [1.683, x, 0.087, 0.013, 0.009, ["head"]],
    ], { sides: 8 }));
    eyes.push(loft(material.iris, [
      [1.668, x, 0.098, 0.005, 0.002, ["head"]],
      [1.676, x, 0.099, 0.009, 0.004, ["head"]],
      [1.684, x, 0.098, 0.005, 0.002, ["head"]],
    ], { sides: 8 }));
    eyes.push(loft(material.pupil, [
      [1.672, x, 0.102, 0.003, 0.001, ["head"]],
      [1.676, x, 0.103, 0.0035, 0.002, ["head"]],
      [1.680, x, 0.102, 0.003, 0.001, ["head"]],
    ], { sides: 8 }));
  }
  const body = {
    body_head: head,
    body_eyes: eyes,
    body_neck: [loft(material.skin, centered("neck", [
      [1.421, 0.069, 0.059, -0.007, ["chest", "neck", 0.25]],
      [1.478, 0.054, 0.050, -0.009, ["chest", "neck", 0.71]],
      [1.535, 0.054, 0.049, -0.004, ["neck", "head", 0.41]],
      [1.579, 0.050, 0.047, 0, ["head", "neck", 0.2]],
    ]))],
    body_torso: [loft(material.skin, torsoRings(female), { sides: 12, shape: tailored })],
    body_pelvis: [loft(material.skin, pelvisRings(female), { sides: 12, shape: tailored })],
  };
  for (const side of sides) {
    for (const part of Object.keys(limbProfiles)) {
      body[`body_${part}_${side}`] = [loft(material.skin, limbRings(part, side, female), { sides: 10, shape: tailored })];
    }
  }
  return body;
}
