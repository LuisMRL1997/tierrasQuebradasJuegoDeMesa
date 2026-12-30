import { box, cone, cylinder, range, resource } from './parts.mjs';

const category = 'Industria';

export const industrial = {
  chimney: resource('Chimenea', category, [0.9, 6, 0.9], ([w, h, d]) => [
    cylinder([w, h, d], [0, h / 2, 0], 'brick'),
    cylinder([w + 0.14, 0.2, d + 0.14], [0, h - 0.1, 0], 'darkStone'),
    cylinder([w + 0.1, 0.3, d + 0.1], [0, 0.15, 0], 'darkStone')
  ], { occludes: true }),
  pipe: resource('Tubería', category, [2.4, 1.2, 0.2], ([w, h, d]) => [
    cylinder([0.16, w, d * 0.8], [0, h, 0], 'copper', { roll: Math.PI / 2 }),
    ...[-1, 1].flatMap(x => [
      cylinder([0.16, h, d * 0.8], [x * (w / 2 - 0.08), h / 2, 0], 'copper'),
      cylinder([0.24, 0.08, d * 1.2], [x * (w / 2 - 0.08), h * 0.5, 0], 'iron')
    ])
  ]),
  boiler: resource('Caldera', category, [1.1, 1.6, 1.1], ([w, h, d]) => [
    cylinder([w, h * 0.75, d], [0, h * 0.45, 0], 'iron'),
    cone([w, h * 0.2, d], [0, h * 0.92, 0], 'iron'),
    ...[0.25, 0.65].map(y => cylinder([w + 0.06, 0.07, d + 0.06], [0, h * y, 0], 'brass')),
    box([0.3, 0.22, 0.05], [0, h * 0.3, d / 2], 'fire')
  ], { occludes: true, light: { color: '#ff7a2a', intensity: 3, distance: 5, height: 0.6 } }),
  furnace: resource('Horno', category, [1.4, 1.3, 1], ([w, h, d]) => [
    box([w, h, d], [0, h / 2, 0], 'darkStone'),
    box([w * 0.45, h * 0.35, 0.05], [0, h * 0.3, d / 2 + 0.01], 'fire'),
    box([w * 0.55, 0.07, 0.08], [0, h * 0.52, d / 2], 'iron'),
    box([w * 0.3, 0.7, d * 0.4], [0, h + 0.35, -d * 0.2], 'brick')
  ], { occludes: true, light: { color: '#ff6a1a', intensity: 4, distance: 6, height: 0.5 } }),
  grate: resource('Reja', category, [1.6, 1.4, 0.08], ([w, h, d]) => [
    ...[0.1, h - 0.1].map(y => box([w, 0.06, d * 0.75], [0, y, 0], 'iron')),
    ...range(Math.max(3, Math.round(w * 5))).map((bar, _, all) =>
      box([0.035, h, d * 7 / 16], [bar * (w - 0.04) / (all.length - 1) - w / 2 + 0.02, h / 2, 0], 'iron'))
  ]),
  duct: resource('Conducto', category, [2, 0.4, 0.4], ([w, h, d]) => [
    box([w, h, d], [0, 2.3, 0], 'iron'),
    ...[-1, 0, 1].map(x => box([0.08, h + 0.05, d + 0.05], [x * w * 0.45, 2.3, 0], 'brass'))
  ], { solid: false, occludes: true }),
  machine: resource('Maquinaria', category, [1.6, 1.3, 1], ([w, h, d]) => [
    box([w, h * 0.55, d], [0, h * 0.28, 0], 'iron'),
    cylinder([h * 0.7, 0.14, h * 0.7], [-w * 0.2, h * 0.7, d / 2 - 0.1], 'brass', { tilt: Math.PI / 2 }),
    cylinder([h * 0.4, 0.14, h * 0.4], [w * 0.22, h * 0.68, d / 2 - 0.1], 'copper', { tilt: Math.PI / 2 }),
    cylinder([0.18, h * 0.8, 0.18], [w * 0.35, h * 0.8, -d * 0.2], 'iron'),
    box([0.14, 0.08, 0.03], [-w * 0.3, h * 0.35, d / 2 + 0.02], 'glow')
  ]),
  barrel: resource('Barril', category, [0.5, 0.7, 0.5], ([w, h, d]) => [
    cylinder([w, h, d], [0, h / 2, 0], 'wood'),
    ...[0.12, 0.88].map(y => cylinder([w + 0.03, 0.05, d + 0.03], [0, h * y, 0], 'iron'))
  ]),
  container: resource('Contenedor', category, [1.8, 0.9, 0.9], ([w, h, d]) => [
    box([w, h, d], [0, h / 2, 0], 'copper'),
    ...range(6).map(rib => box([0.06, h, d + 0.05], [rib * w / 6 - w / 2 + w / 12, h / 2, 0], 'iron'))
  ]),
  street_lantern: resource('Farol', category, [0.3, 2.2, 0.3], ([w, h]) => [
    cylinder([0.2, 0.14, 0.2], [0, 0.07, 0], 'iron'),
    cylinder([0.07, h, 0.07], [0, h / 2, 0], 'iron'),
    box([w * 0.7, 0.28, w * 0.7], [0, h + 0.08, 0], 'glow'),
    cone([w * 1.2, 0.16, w * 1.2], [0, h + 0.3, 0], 'iron')
  ], { footprint: () => [[0, 0, 0.2, 0.2]], light: { color: '#ff9a40', intensity: 5, distance: 6, height: 2.2 } }),
  brazier: resource('Brasero', category, [0.5, 0.8, 0.5], ([w, h, d]) => [
    cylinder([w, h * 0.55, d], [0, h * 0.28, 0], 'iron'),
    cone([w * 0.7, h * 0.45, d * 0.7], [0, h * 0.75, 0], 'fire')
  ], { light: { color: '#ff7020', intensity: 3.5, distance: 4.5, height: 0.9 } }),
  bridge: resource('Puente o pasarela', category, [1.2, 0.5, 3], ([w, h, d]) => [
    box([w, 0.08, d], [0, 0.05, 0], 'darkWood'),
    ...[-1, 1].flatMap(x => [
      box([0.06, 0.06, d], [x * (w / 2 - 0.03), h, 0], 'iron'),
      ...range(4).map(post => box([0.05, h, 0.05], [x * (w / 2 - 0.03), h / 2, post * d / 3 - d / 2], 'iron'))
    ])
  ], { footprint: ([w, , d]) => [-1, 1].map(x => [x * (w / 2 - 0.04), 0, 0.08, d]) })
};
