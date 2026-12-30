import { box, cone, cylinder, legs, range, resource } from './parts.mjs';

const table = (w, h, d, material) => [box([w, 0.07, d], [0, h, 0], material), ...legs(w, h, d, material)];
const shelfBooks = (w, level, y) => range(Math.floor(w / 0.11)).map(book => box(
  [0.07, 0.2 + ((book + level) % 3) * 0.03, 0.18],
  [book * 0.11 - w / 2 + 0.09, y + 0.11 + ((book + level) % 3) * 0.015, 0.02],
  ['cloth', 'leaves', 'paper', 'copper'][(book * 3 + level) % 4]));

export const interior = {
  table: resource('Mesa', 'Interiores', [1.2, 0.5, 0.8], ([w, h, d]) => table(w, h, d, 'wood')),
  chair: resource('Silla', 'Interiores', [0.42, 0.85, 0.42], ([w, h, d]) => [
    box([w, 0.06, d], [0, 0.34, 0], 'darkWood'),
    ...legs(w, 0.34, d, 'darkWood', 0.05),
    box([w, h - 0.36, 0.06], [0, 0.36 + (h - 0.36) / 2, -d / 2 + 0.03], 'cloth')
  ]),
  desk: resource('Escritorio', 'Interiores', [1.7, 0.55, 0.8], ([w, h, d]) => [
    box([w, 0.08, d], [0, h, 0], 'darkWood'),
    ...[-1, 1].map(x => box([0.42, h - 0.04, d - 0.1], [x * (w / 2 - 0.26), h / 2, 0], 'wood')),
    box([0.3, 0.01, 0.22], [-0.2, h + 0.045, 0.08], 'paper'),
    box([0.22, 0.01, 0.3], [0.18, h + 0.046, 0], 'paper', { turn: 0.3 })
  ]),
  bookshelf: resource('Estantería', 'Interiores', [1.2, 1.6, 0.34], ([w, h, d]) => [
    ...[-1, 1].map(x => box([0.07, h, d], [x * (w / 2 - 0.035), h / 2, 0], 'darkWood')),
    box([w, h, 0.04], [0, h / 2, -d / 2 + 0.02], 'darkWood'),
    ...range(4).flatMap(level => [
      box([w, 0.05, d], [0, level * h / 4 + 0.03, 0], 'darkWood'),
      ...shelfBooks(w - 0.14, level, level * h / 4 + 0.05)
    ])
  ], { occludes: true }),
  wardrobe: resource('Armario', 'Interiores', [1, 1.5, 0.5], ([w, h, d]) => [
    box([w, h, d], [0, h / 2, 0], 'wood'),
    box([0.02, h - 0.2, 0.02], [0, h / 2, d / 2 + 0.01], 'darkWood'),
    ...[-1, 1].map(x => box([0.05, 0.16, 0.04], [x * 0.09, h / 2, d / 2 + 0.02], 'brass'))
  ], { occludes: true }),
  bed: resource('Cama', 'Interiores', [0.9, 0.55, 1.7], ([w, h, d]) => [
    box([w, 0.24, d], [0, 0.18, 0], 'darkWood'),
    box([w - 0.08, 0.12, d - 0.08], [0, 0.36, 0], 'paper'),
    box([w - 0.06, 0.13, d * 0.6], [0, 0.37, d * 0.18], 'cloth'),
    box([w, h, 0.08], [0, h / 2, -d / 2], 'darkWood')
  ]),
  chest: resource('Cofre', 'Interiores', [0.7, 0.45, 0.45], ([w, h, d]) => [
    box([w, h * 0.7, d], [0, h * 0.35, 0], 'wood'),
    box([w + 0.02, h * 0.3, d + 0.02], [0, h * 0.85, 0], 'darkWood'),
    ...[-1, 1].map(x => box([0.06, h + 0.02, d + 0.04], [x * w * 0.32, h / 2, 0], 'iron')),
    box([0.1, 0.12, 0.04], [0, h * 0.68, d / 2 + 0.03], 'brass')
  ]),
  crate: resource('Caja', 'Interiores', [0.55, 0.55, 0.55], ([w, h, d]) => [
    box([w, h, d], [0, h / 2, 0], 'wood'),
    ...[0.04, h - 0.04].map(y => box([w + 0.03, 0.06, d + 0.03], [0, y, 0], 'darkWood'))
  ]),
  books: resource('Libros y documentos', 'Interiores', [0.4, 0.2, 0.3], () => [
    box([0.28, 0.05, 0.2], [0, 0.025, 0], 'cloth'),
    box([0.24, 0.04, 0.18], [0.01, 0.07, 0], 'leaves', { turn: 0.25 }),
    box([0.2, 0.01, 0.26], [0.14, 0.006, 0.04], 'paper', { turn: -0.4 })
  ], { solid: false }),
  lamp: resource('Lámpara', 'Interiores', [0.3, 1.3, 0.3], ([w, h, d]) => [
    cylinder([w, 0.05, d], [0, 0.025, 0], 'iron'),
    cylinder([0.05, h, 0.05], [0, h / 2, 0], 'brass'),
    cone([w, 0.24, d], [0, h, 0], 'glow')
  ], { light: { color: '#ffa04a', intensity: 2.4, distance: 4.5, height: 1.2 } }),
  candelabrum: resource('Candelabro', 'Interiores', [0.34, 0.42, 0.12], ([w, h]) => [
    cylinder([0.14, 0.03, 0.14], [0, 0.015, 0], 'brass'),
    cylinder([0.03, h * 0.6, 0.03], [0, h * 0.3, 0], 'brass'),
    box([w, 0.025, 0.025], [0, h * 0.55, 0], 'brass'),
    ...[-1, 0, 1].flatMap(x => [
      cylinder([0.035, 0.12, 0.035], [x * (w / 2 - 0.03), h * 0.7, 0], 'paper'),
      cone([0.035, 0.07, 0.035], [x * (w / 2 - 0.03), h * 0.9, 0], 'fire')
    ])
  ], { solid: false, light: { color: '#ffb060', intensity: 1.2, distance: 3, height: 0.5 } }),
  rug: resource('Alfombra', 'Interiores', [2.4, 0.02, 1.6], ([w, , d]) => [
    box([w, 0.02, d], [0, 0.05, 0], 'cloth'),
    box([w - 0.3, 0.022, d - 0.3], [0, 0.052, 0], 'copper')
  ], { solid: false })
};
