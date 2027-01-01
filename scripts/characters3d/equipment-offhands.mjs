import { block, crystal, faceForward, grip, profile, rod } from "./equipment-shapes.mjs";
import { specialOffhandMeshes } from "./equipment-special-offhands.mjs";

function shield(m) {
  return [
    profile(m.metal_dark, [
      [-0.30, 0.113, 0.025, 0.090, 0.106], [-0.26, 0.176, 0.040, 0.090, 0.104],
      [0.214, 0.173, 0.040, 0.085, 0.092], [0.289, 0.121, 0.021, 0.085, 0.084],
    ], { sides: 8 }),
    profile(m.primary, [
      [-0.274, 0.115, 0.024, 0.090, 0.132], [-0.236, 0.159, 0.034, 0.090, 0.134],
      [0.190, 0.156, 0.038, 0.085, 0.119], [0.265, 0.127, 0.027, 0.085, 0.110],
    ], { sides: 8 }),
    block(m.accent, [0.085, 0.168, 0.149], [0.141, 0.047, 0.032]),
    rod(m.metal_dark, [0.090, -0.225, 0.153], [0.085, 0.113, 0.155], 0.016, { tip: 0.023 }),
    ...[-0.082, 0.066].map(y => rod(m.grip, [-0.058, y, 0.035], [0.127, y, 0.111], 0.022)),
  ];
}

function knife(m) {
  return faceForward([
    ...grip(m, 0.021, -0.058, 0.060),
    block(m.metal_dark, [0, 0.063, 0], [0.071, 0.025, 0.042]),
    profile(m.primary, [[0.066, 0.025, 0.009], [0.096, 0.029, 0.009],
      [0.209, 0.022, 0.007, 0.005], [0.254, 0.002, 0.002, 0.013]], { sides: 4 }),
    profile(m.accent, [[0.074, 0.005, 0.004, -0.022], [0.201, 0.004, 0.004, -0.015],
      [0.244, 0.002, 0.002, 0.007]], { sides: 4 }),
  ]);
}

function portableFocus(m) {
  return faceForward([
    ...grip(m, 0.021, -0.055, 0.077),
    profile(m.primary, [[0.06, 0.026, 0.026], [0.081, 0.060, 0.056], [0.114, 0.051, 0.049]], { sides: 6 }),
    crystal(m.accent, 0.09, 0.215, 0.039),
    ...[-1, 1].map(sign =>
      rod(m.metal_dark, [sign * 0.043, 0.100, 0], [sign * 0.039, 0.173, 0], 0.013, { tip: 0.006 })),
  ]);
}

function manual(m) {
  return [
    block(m.grip, [0, 0, 0.060], [0.079, 0.045, 0.137]),
    block(m.metal_dark, [-0.078, 0.042, 0.092], [0.029, 0.071, 0.214]),
    block(m.primary, [0, 0.069, 0.093], [0.178, 0.022, 0.218]),
    block(m.primary, [0, 0.012, 0.093], [0.178, 0.022, 0.218]),
    block(m.accent, [0.009, 0.041, 0.094], [0.141, 0.036, 0.190]),
    rod(m.accent, [0.012, 0.079, 0.093], [0.012, 0.090, 0.093], 0.042, { sides: 6 }),
    ...[-0.060, 0.060].map(x => block(m.metal_dark, [x, 0.077, 0.152], [0.030, 0.017, 0.065])),
  ];
}

function reserveCell(m) {
  const x = 0.102;
  return [
    block(m.grip, [0.064, 0.016, 0.022], [0.151, 0.059, 0.043]),
    profile(m.primary, [[-0.132, 0.024, 0.024, x], [-0.104, 0.054, 0.045, x],
      [0.082, 0.053, 0.045, x], [0.105, 0.033, 0.032, x]], { sides: 8 }),
    ...[-0.10, 0.067].map(y => rod(m.metal_dark, [x, y, 0], [x, y + 0.030, 0], 0.055)),
    ...[-0.022, 0.022].map(offset => rod(m.accent, [x + offset, -0.063, 0.041],
      [x + offset, 0.059, 0.041], 0.008)),
    block(m.accent, [x, 0.111, 0], [0.041, 0.031, 0.032]),
  ];
}

export const offhandMeshes = {
  ...specialOffhandMeshes,
  escudo_antidisturbios: shield,
  cuchillo_auxiliar: knife,
  foco_portatil: portableFocus,
  manual_sellos: manual,
  reserva_canalizacion: reserveCell,
};
