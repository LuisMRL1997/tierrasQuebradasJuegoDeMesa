import { block, crystal, faceForward, grip, profile, rod } from "./equipment-shapes.mjs";

function blade(m, rows, guard) {
  return [
    ...grip(m),
    block(m.metal_dark, [0, 0.069, 0], [guard, 0.031, 0.046]),
    profile(m.primary, rows, { sides: 4 }),
    profile(m.accent, rows.map(([y, width, , x = 0]) => [
      y, Math.max(width * 0.12, 0.001), 0.004, x + width * 0.88,
    ]), { sides: 4 }),
  ];
}

function machete(m) {
  return faceForward(blade(m, [
    [0.073, 0.031, 0.012], [0.151, 0.047, 0.010, 0.014],
    [0.413, 0.064, 0.009, 0.024], [0.501, 0.043, 0.007, 0.009], [0.535, 0.003, 0.003, -0.021],
  ], 0.114));
}

function tacticalKnife(m) {
  return faceForward(blade(m, [
    [0.072, 0.022, 0.009], [0.109, 0.028, 0.009], [0.231, 0.025, 0.006, -0.007],
    [0.290, 0.002, 0.002, -0.014],
  ], 0.070));
}

function vibrationBlade(m) {
  return faceForward([
    ...blade(m, [
      [0.079, 0.033, 0.013], [0.135, 0.050, 0.011],
      [0.389, 0.040, 0.008, -0.014], [0.467, 0.003, 0.002, -0.043],
    ], 0.119),
    block(m.metal_dark, [-0.014, 0.107, 0], [0.085, 0.079, 0.05]),
    ...[-0.025, 0.025].map(z => rod(m.accent, [-0.022, 0.106, z], [-0.038, 0.303, z * 0.32], 0.007, { tip: 0.003 })),
  ]);
}

function staff(m) {
  return faceForward([
    rod(m.metal_dark, [0, -0.52, 0], [0, 0.63, 0], 0.020),
    ...grip(m, 0.025, -0.20, 0.08),
    profile(m.primary, [[-0.55, 0.019, 0.019], [-0.52, 0.035, 0.035], [-0.43, 0.027, 0.027]]),
    profile(m.primary, [[0.46, 0.027, 0.027], [0.57, 0.052, 0.052], [0.64, 0.039, 0.039]]),
    crystal(m.accent, 0.59, 0.81, 0.043),
    ...[-1, 1].flatMap(sign => [
      rod(m.metal_dark, [sign * 0.029, 0.57, 0], [sign * 0.063, 0.70, 0], 0.014),
      rod(m.primary, [sign * 0.063, 0.70, 0], [sign * 0.027, 0.78, 0], 0.014, { tip: 0.005 }),
    ]),
  ]);
}

function axe(m) {
  return faceForward([
    rod(m.metal_dark, [0, -0.23, 0], [0, 0.64, 0], 0.024),
    ...grip(m, 0.029, -0.21, 0.09),
    block(m.primary, [-0.034, 0.537, 0], [0.165, 0.177, 0.093]),
    profile(m.primary, [
      [0.403, 0.058, 0.020, 0.146], [0.438, 0.101, 0.029, 0.118],
      [0.603, 0.123, 0.034, 0.123], [0.654, 0.079, 0.018, 0.155],
    ], { sides: 4 }),
    profile(m.accent, [
      [0.401, 0.009, 0.009, 0.205], [0.444, 0.013, 0.013, 0.222],
      [0.595, 0.013, 0.013, 0.249], [0.655, 0.008, 0.006, 0.232],
    ], { sides: 4 }),
    block(m.metal_dark, [-0.111, 0.547, 0], [0.053, 0.091, 0.073]),
  ]);
}

function steelClub(m) {
  return faceForward([
    ...grip(m, 0.025, -0.082, 0.089),
    profile(m.primary, [[0.074, 0.023, 0.026], [0.179, 0.035, 0.033],
      [0.362, 0.050, 0.046], [0.446, 0.046, 0.044], [0.467, 0.029, 0.029]], { sides: 6 }),
    ...[0.211, 0.308, 0.408].map((y, i) => {
      const r = 0.042 + i * 0.006;
      return rod(i === 2 ? m.accent : m.metal_dark, [0, y, 0], [0, y + 0.017, 0], r, { sides: 6 });
    }),
  ]);
}

function pike(m) {
  return faceForward([
    rod(m.metal_dark, [0, -0.52, 0], [0, 0.71, 0], 0.021),
    ...grip(m, 0.025, -0.20, 0.09),
    ...[-0.5, 0.55, 0.63].map(y => rod(m.primary, [0, y, 0], [0, y + 0.047, 0], 0.031)),
    block(m.metal_dark, [0, 0.679, 0], [0.162, 0.035, 0.064]),
    profile(m.primary, [[0.67, 0.023, 0.028], [0.738, 0.063, 0.020], [1.039, 0.002, 0.002]], { sides: 4 }),
    profile(m.accent, [[0.70, 0.007, 0.010, 0, 0.025], [0.913, 0.004, 0.003, 0, 0.010]], { sides: 4 }),
  ]);
}

function pistol(m) {
  return [
    ...grip(m, 0.026, -0.060, 0.060),
    block(m.primary, [0, 0.074, 0.073], [0.081, 0.061, 0.233]),
    block(m.metal_dark, [0, 0.065, 0.182], [0.057, 0.044, 0.086]),
    rod(m.accent, [0, 0.065, 0.219], [0, 0.065, 0.229], 0.019),
    block(m.metal_dark, [0, 0.035, 0.075], [0.025, 0.042, 0.112]),
    ...[0.005, 0.033, 0.061].map(z => block(m.metal_dark, [0, 0.083, z], [0.083, 0.034, 0.008])),
    ...[-0.025, 0.169].map(z => block(m.accent, [0, 0.109, z], [0.023, 0.016, 0.026])),
  ];
}

function springCarbine(m) {
  return [
    ...grip(m, 0.028, -0.072, 0.062),
    block(m.primary, [0, 0.077, 0.090], [0.082, 0.084, 0.278]),
    rod(m.primary, [0, 0.081, -0.018], [0, 0.060, -0.256], 0.024),
    block(m.metal_dark, [0, 0.047, -0.267], [0.053, 0.106, 0.030]),
    block(m.grip, [0, 0.049, 0.280], [0.074, 0.078, 0.185]),
    rod(m.metal_dark, [0, 0.077, 0.185], [0, 0.077, 0.522], 0.019),
    rod(m.primary, [0, 0.077, 0.482], [0, 0.077, 0.560], 0.031),
    block(m.accent, [0, 0.111, 0.521], [0.025, 0.018, 0.033]),
    block(m.metal_dark, [0, 0.132, 0.018], [0.039, 0.041, 0.073]),
    ...[0.083, 0.114, 0.145, 0.176].flatMap(z => [-0.041, 0.041].map(x =>
      rod(m.accent, [x, 0.073, z], [x, 0.073, z + 0.009], 0.017))),
  ];
}

function channelingFocus(m) {
  return faceForward([
    ...grip(m, 0.023, -0.06, 0.08),
    profile(m.primary, [[0.053, 0.035, 0.035], [0.106, 0.062, 0.056], [0.155, 0.044, 0.042]], { sides: 6 }),
    crystal(m.accent, 0.116, 0.292, 0.048),
    ...Array.from({ length: 3 }, (_, index) => {
      const a = index * 2 * Math.PI / 3;
      return rod(m.metal_dark, [0.048 * Math.cos(a), 0.118, 0.048 * Math.sin(a)],
        [0.058 * Math.cos(a), 0.235, 0.058 * Math.sin(a)], 0.012, { tip: 0.007 });
    }),
  ]);
}

function compoundBow(m) {
  return [
    ...grip(m, 0.024, -0.073, 0.073),
    ...[-1, 1].flatMap(sign => {
      const cam = sign * 0.51;
      return [
        rod(m.primary, [0, sign * 0.047, 0], [0, sign * 0.230, 0.113], 0.032),
        ...[-0.027, 0.027].flatMap(x => [
          rod(m.primary, [0, sign * 0.214, 0.109], [x, sign * 0.389, 0.091], 0.020),
          rod(m.metal_dark, [x, sign * 0.389, 0.091], [x, cam, -0.017], 0.018, { tip: 0.013 }),
        ]),
        rod(m.accent, [-0.043, cam, -0.017], [0.043, cam, -0.017], 0.048, { sides: 12 }),
        rod(m.metal_dark, [-0.047, cam, -0.017], [0.047, cam, -0.017], 0.020),
      ];
    }),
    rod(m.grip, [0, -0.514, -0.062], [0, 0.514, -0.062], 0.003, { sides: 5 }),
    rod(m.metal_dark, [0, 0.084, 0.041], [0.090, 0.108, 0.098], 0.008),
    block(m.accent, [0.090, 0.124, 0.098], [0.021, 0.046, 0.021]),
  ];
}

function amplifier(m) {
  return faceForward([
    ...grip(m, 0.028, -0.18, 0.095),
    profile(m.primary, [[-0.23, 0.028, 0.028], [-0.19, 0.049, 0.046], [-0.15, 0.033, 0.033]]),
    block(m.metal_dark, [0, 0.17, 0], [0.136, 0.168, 0.098]),
    crystal(m.accent, 0.239, 0.520, 0.046),
    ...[-1, 1].flatMap(sign => [
      rod(m.primary, [sign * 0.039, 0.190, 0], [sign * 0.105, 0.293, 0], 0.026),
      rod(m.primary, [sign * 0.105, 0.293, 0], [sign * 0.084, 0.480, 0], 0.026, { tip: 0.017 }),
      rod(m.accent, [sign * 0.083, 0.447, 0], [sign * 0.049, 0.535, 0], 0.017, { tip: 0.008 }),
    ]),
  ]);
}

export const weaponMeshes = {
  machete_industrial: machete,
  baston_conductor: staff,
  hacha_demolicion: axe,
  pistola: pistol,
  foco_canalizacion: channelingFocus,
  cuchillo_tactico: tacticalKnife,
  porra_acero: steelClub,
  pica_industrial: pike,
  arco_compuesto: compoundBow,
  cuchilla_vibratoria: vibrationBlade,
  carabina_resortes: springCarbine,
  amplificador_campo: amplifier,
};
