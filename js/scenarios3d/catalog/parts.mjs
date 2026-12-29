// Primitivas declarativas. Posición del centro de cada pieza respecto a la base del recurso.
const part = (shape, size, at, material, extra) => ({ shape, size, at, material, ...extra });

export const box = (size, at, material, extra) => part('box', size, at, material, extra);
// size de cilindro y cono: [diámetro, altura, diámetro].
export const cylinder = (size, at, material, extra) => part('cylinder', size, at, material, extra);
export const cone = (size, at, material, extra) => part('cone', size, at, material, extra);
export const rock = (size, at, material, extra) => part('rock', size, at, material, extra);

export function resource(label, category, size, parts, options = {}) {
  const { solid = true, occludes = false, footprint, light } = options;
  return Object.freeze({
    label, category, size: Object.freeze(size), parts, solid, occludes,
    ...(footprint && { footprint }), ...(light && { light })
  });
}

export const range = count => Array.from({ length: count }, (_, index) => index);
// Cuatro patas bajo un tablero.
export const legs = (w, h, d, material, side = 0.07) => [-1, 1].flatMap(x => [-1, 1].map(z =>
  box([side, h, side], [x * (w / 2 - side), h / 2, z * (d / 2 - side)], material)));
