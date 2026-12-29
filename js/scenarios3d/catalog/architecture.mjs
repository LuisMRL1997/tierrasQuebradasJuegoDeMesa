import { box, cylinder, range, resource } from './parts.mjs';

const floor = (label, material) => resource(label, 'Arquitectura', [1, 0.04, 1],
  ([w, h, d]) => [box([w, h, d], [0, h / 2, 0], material)], { solid: false });

// Ventanas repartidas por planta en las fachadas delantera y trasera.
function windows(w, h, d) {
  const floors = Math.max(1, Math.floor(h / 1.4));
  const columns = Math.max(1, Math.floor(w / 0.9));
  return range(floors).flatMap(level => range(columns).flatMap(column => [-1, 1].map(face => box(
    [0.34, 0.5, 0.04],
    [(column + 0.5) * (w / columns) - w / 2, level * 1.4 + 1.55, face * (d / 2 + 0.01)],
    (level + column) % 3 === 0 ? 'glow' : 'glass'
  )))).filter(piece => piece.at[1] + 0.3 < h);
}

export const architecture = {
  floor_wood: floor('Suelo de madera', 'darkWood'),
  floor_stone: floor('Pavimento de piedra', 'pavement'),
  wall: resource('Pared', 'Arquitectura', [2, 1.8, 0.2], ([w, h, d]) => [
    box([w, h, d], [0, h / 2, 0], 'plaster'),
    box([w, 0.12, d + 0.04], [0, 0.06, 0], 'darkWood')
  ], { occludes: true }),
  corner: resource('Esquina', 'Arquitectura', [1, 1.8, 1], ([w, h, d]) => [
    box([w, h, 0.2], [0, h / 2, -d / 2 + 0.1], 'plaster'),
    box([0.2, h, d], [-w / 2 + 0.1, h / 2, 0], 'plaster')
  ], { occludes: true, footprint: ([w, , d]) => [[0, -d / 2 + 0.1, w, 0.2], [-w / 2 + 0.1, 0, 0.2, d]] }),
  column: resource('Columna', 'Arquitectura', [0.4, 1.9, 0.4], ([w, h, d]) => [
    cylinder([w * 0.7, h, d * 0.7], [0, h / 2, 0], 'stone'),
    box([w, 0.14, d], [0, 0.07, 0], 'darkStone'),
    box([w, 0.14, d], [0, h - 0.07, 0], 'darkStone')
  ], { occludes: true }),
  door: resource('Puerta con marco', 'Arquitectura', [1, 1.5, 0.22], ([w, h, d]) => [
    box([w * 0.76, h - 0.1, d * 0.5], [0, (h - 0.1) / 2, 0], 'darkWood'),
    ...[-1, 1].map(x => box([w * 0.12, h, d], [x * w * 0.44, h / 2, 0], 'iron')),
    box([w, 0.12, d], [0, h - 0.06, 0], 'iron'),
    box([0.08, 0.08, 0.08], [w * 0.24, h * 0.48, d * 0.35], 'brass')
  ], { occludes: true }),
  window: resource('Ventana con marco', 'Arquitectura', [1, 0.9, 0.12], ([w, h, d]) => [
    box([w, h, d * 0.5], [0, h / 2 + 0.6, 0], 'glass'),
    ...[-1, 0, 1].map(x => box([0.06, h, d], [x * (w / 2 - 0.03), h / 2 + 0.6, 0], 'darkWood')),
    ...[0, 1].map(y => box([w, 0.06, d], [0, y * h + 0.6, 0], 'darkWood'))
  ], { solid: false, occludes: true }),
  stairs: resource('Escalera', 'Arquitectura', [1, 1, 1.6], ([w, h, d]) => range(5).map(step =>
    box([w, h * (step + 1) / 5, d / 5], [0, h * (step + 1) / 10, d / 2 - d * (step + 0.5) / 5], 'stone'))),
  railing: resource('Barandilla', 'Arquitectura', [2, 0.55, 0.1], ([w, h, d]) => [
    box([w, 0.06, d * 0.8], [0, h, 0], 'iron'),
    ...range(Math.max(2, Math.round(w * 3))).map((post, _, all) =>
      box([0.04, h, d * 0.4], [post * (w - 0.04) / (all.length - 1) - w / 2 + 0.02, h / 2, 0], 'iron'))
  ]),
  ceiling: resource('Techo', 'Arquitectura', [3, 0.12, 3], ([w, h, d]) => [
    box([w, h, d], [0, 2.1, 0], 'darkWood')
  ], { solid: false, occludes: true }),
  roof: resource('Cubierta a dos aguas', 'Arquitectura', [3, 1, 2], ([w, h, d]) => [-1, 1].map(side =>
    box([w, 0.1, Math.hypot(d / 2, h)], [0, h / 2, side * d / 4], 'roof', { tilt: side * Math.atan2(h, d / 2) })),
  { solid: false, occludes: true }),
  building: resource('Edificio modular', 'Arquitectura', [3, 4.2, 2.4], ([w, h, d]) => [
    box([w, h, d], [0, h / 2, 0], 'brick'),
    box([w + 0.16, 0.18, d + 0.16], [0, h + 0.09, 0], 'roof'),
    box([w + 0.06, 0.1, d + 0.06], [0, 1.3, 0], 'darkStone'),
    ...[-1, 1].map(face => box([0.6, 1.05, 0.06], [-w / 4, 0.52, face * (d / 2 + 0.02)], 'darkWood')),
    ...windows(w, h, d)
  ], { occludes: true })
};
