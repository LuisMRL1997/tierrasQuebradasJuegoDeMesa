// Recursos de ambientación: academia, costa, desierto, ruinas, comercio y cuevas.
import { box, cone, cylinder, legs, range, resource, rock } from './parts.mjs';

export const setting = {
  blackboard: resource('Pizarra', 'Academia', [2.6, 1.5, 0.12], ([w, h, d]) => [
    box([w, h * 0.7, d * 0.6], [0, h * 0.65, 0], 'darkStone'),
    box([w, 0.08, d], [0, h * 0.28, 0], 'darkWood'),
    ...[-1, 1].map(x => box([0.08, h, d], [x * (w / 2 - 0.04), h / 2, 0], 'darkWood'))
  ], { occludes: true }),
  school_desk: resource('Pupitre', 'Academia', [0.8, 0.45, 0.5], ([w, h, d]) => [
    box([w, 0.06, d], [0, h, 0], 'wood'),
    ...legs(w, h, d, 'iron', 0.05),
    box([w * 0.3, 0.01, d * 0.5], [-w * 0.15, h + 0.035, 0], 'paper')
  ]),
  ship_hull: resource('Casco naufragado', 'Costa', [2, 1.1, 4.4], ([w, h, d]) => [
    box([w * 0.7, 0.14, d], [0, 0.07, 0], 'darkWood'),
    ...[-1, 1].map(x => box([0.14, h * 0.75, d * 0.82], [x * w * 0.43, h * 0.36, 0], 'wood', { roll: -x * 0.3 })),
    box([w * 0.55, h * 0.7, 0.14], [0, h * 0.35, -d * 0.45], 'wood'),
    ...range(4).map(rib => box([w * 0.86, 0.09, 0.12], [0, h * 0.62, rib * d * 0.2 - d * 0.3], 'darkWood'))
  ], { occludes: true }),
  mast: resource('Mástil roto', 'Costa', [0.3, 3.2, 0.3], ([w, h, d]) => [
    cylinder([w * 0.6, h, d * 0.6], [0, h / 2, 0], 'darkWood', { roll: 0.14 }),
    box([1.3, 0.08, d * 0.27], [0.05, h * 0.7, 0], 'darkWood', { roll: 0.3 }),
    box([0.7, 0.8, d * 0.1], [0.25, h * 0.55, 0], 'paper', { roll: 0.2 })
  ], { occludes: true }),
  planks: resource('Tablones', 'Costa', [1.2, 0.08, 0.8], ([w, , d]) => range(3).map(index =>
    box([w, 0.05, d * 0.2], [index * 0.08 - 0.08, 0.03, (index - 1) * d * 0.34], 'wood', { turn: (index - 1) * 0.22 })),
  { solid: false }),
  palm: resource('Palmera', 'Desierto', [1.6, 2.6, 1.6], ([w, h, d]) => [
    cylinder([0.18, h * 0.85, 0.18], [0, h * 0.42, 0], 'wood', { roll: 0.08 }),
    ...range(5).map(leaf => box([w * 0.55, 0.05, 0.22],
      [Math.cos(leaf * 1.257) * w * 0.25, h * 0.86, Math.sin(leaf * 1.257) * d * 0.25], 'leaves', { turn: -leaf * 1.257 }))
  ], { footprint: () => [[0, 0, 0.3, 0.3]], occludes: true }),
  cactus: resource('Cactus', 'Desierto', [0.7, 1.2, 0.3], ([w, h, d]) => [
    cylinder([w * 0.31, h, d * 0.73], [0, h / 2, 0], 'leaves'),
    ...[-1, 1].flatMap(x => [
      cylinder([d * 0.37, w * 0.35, d * 0.37], [x * w * 0.24, h * (0.5 + x * 0.08), 0], 'leaves', { roll: Math.PI / 2 }),
      cylinder([w * 0.17, h * 0.3, d * 0.4], [x * w * 0.4, h * (0.63 + x * 0.08), 0], 'leaves')
    ])
  ]),
  ruin_wall: resource('Muro en ruinas', 'Ruinas', [2, 1.3, 0.35], ([w, h, d]) => [
    ...range(4).map(block => box([w / 4, h * [1, 0.7, 0.45, 0.8][block], d],
      [block * w / 4 - w * 0.375, h * [1, 0.7, 0.45, 0.8][block] / 2, 0], 'stone')),
    rock([0.35, 0.25, 0.35], [w * 0.1, 0.1, d], 'darkStone')
  ], { occludes: true, footprint: ([w, , d]) => [[0, 0, w, d]] }),
  market_stall: resource('Puesto comercial', 'Comercio', [1.8, 1.6, 1], ([w, h, d]) => [
    box([w, 0.5, d * 0.55], [0, 0.25, d * 0.2], 'wood'),
    ...[-1, 1].map(x => box([0.08, h, 0.08], [x * (w / 2 - 0.05), h / 2, -d * 0.35], 'darkWood')),
    box([w, 0.07, d], [0, h, 0], 'cloth', { tilt: 0.18 }),
    ...range(4).map(item => rock([0.18, 0.14, 0.18], [item * w * 0.22 - w * 0.33, 0.57, d * 0.2], 'brass'))
  ], { occludes: true }),
  cave_rock: resource('Pared de cueva', 'Cuevas', [2, 2, 1], ([w, h, d]) => [
    rock([w * 0.75, h, d], [-w * 0.15, h * 0.4, 0], 'darkStone'),
    rock([w * 0.6, h * 0.7, d * 0.9], [w * 0.24, h * 0.3, 0], 'rock')
  ], { occludes: true })
};
