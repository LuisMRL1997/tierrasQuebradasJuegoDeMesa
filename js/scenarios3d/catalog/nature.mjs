import { box, cone, cylinder, range, resource, rock, variant } from './parts.mjs';

const category = 'Naturaleza';
const ground = (label, material, height = 0.05) => resource(label, category, [1, height, 1],
  ([w, h, d]) => [box([w, h, d], [0, h / 2, 0], material)], { solid: false });
const tuft = (count, spread, build) => range(count).map(index => {
  const angle = index * 2.4;
  const radius = spread * Math.sqrt((index + 0.5) / count);
  return build(Math.cos(angle) * radius, Math.sin(angle) * radius, index);
});

const trunk = (diameter, height, material = 'darkWood') =>
  cylinder([diameter, height, diameter], [0, height / 2, 0], material);

const TREES = {
  pino: (w, h) => [
    trunk(0.26, h * 0.4),
    cone([w, h * 0.45, w], [0, h * 0.55, 0], 'leaves'),
    cone([w * 0.75, h * 0.4, w * 0.75], [0, h * 0.8, 0], 'leaves')
  ],
  frondoso: (w, h, d) => [
    trunk(0.3, h * 0.55),
    rock([w, h * 0.45, d], [0, h * 0.72, 0], 'leaves'),
    ...[-1, 1].map(side => rock([w * 0.6, h * 0.3, d * 0.6], [side * w * 0.3, h * 0.6, side * d * 0.2], 'leaves'))
  ],
  cipres: (w, h, d) => [
    trunk(0.18, h * 0.2),
    cone([w * 0.5, h * 0.9, d * 0.5], [0, h * 0.58, 0], 'leaves')
  ],
  joven: (w, h, d) => [
    trunk(0.1, h * 0.45),
    rock([w * 0.55, h * 0.28, d * 0.55], [0, h * 0.55, 0], 'leaves')
  ]
};

// Rama que nace en el tronco a la altura «at» y sube hacia fuera en la dirección «turn».
const branch = (w, d, at, length, turn) => cylinder([0.07, length, 0.07],
  [Math.cos(turn) * w * 0.22, at + length * 0.3, -Math.sin(turn) * d * 0.22], 'deadWood', { turn, roll: -0.9 });

const DEAD_TREES = {
  ramificado: (w, h, d) => [
    trunk(0.24, h * 0.75, 'deadWood'),
    ...range(5).map(index => branch(w, d, h * (0.4 + index * 0.08), h * 0.34, index * 2.4)),
    cylinder([0.08, h * 0.3, 0.08], [0, h * 0.85, 0], 'deadWood', { roll: 0.15 })
  ],
  partido: (w, h, d) => [
    trunk(0.3, h * 0.5, 'deadWood'),
    cone([0.3, h * 0.14, 0.3], [0, h * 0.57, 0], 'deadWood'),
    branch(w, d, h * 0.22, h * 0.3, 0.4),
    cylinder([0.18, d, 0.18], [w * 0.25, 0.09, 0], 'deadWood', { tilt: Math.PI / 2 }),
    rock([0.2, 0.12, 0.2], [0, 0.05, d * 0.4], 'deadWood')
  ],
  tocon: (w, h, d) => [
    trunk(0.36, h * 0.18, 'deadWood'),
    ...range(4).map(index => rock([w * 0.22, h * 0.05, d * 0.22],
      [Math.cos(index * 1.57) * w * 0.2, 0.02, Math.sin(index * 1.57) * d * 0.2], 'deadWood'))
  ]
};

const PETALS = {
  rosa: ['flower'], rojo: ['petalRed'], amarillo: ['petalYellow'], azul: ['petalBlue'], blanco: ['petalWhite'],
  violeta: ['petalViolet'], mixto: ['petalRed', 'petalYellow', 'petalBlue', 'petalWhite', 'petalViolet']
};

export const nature = {
  tree: resource('Árbol', category, [1.4, 2.6, 1.4], ([w, h, d], { shape }) => TREES[shape](w, h, d), {
    occludes: true, footprint: () => [[0, 0, 0.3, 0.3]],
    variants: { shape: variant('Forma', { pino: 'Pino', frondoso: 'Frondoso', cipres: 'Ciprés', joven: 'Joven' }) }
  }),
  arbol_muerto: resource('Árbol muerto', category, [1.2, 2.2, 1.2], ([w, h, d], { shape }) => DEAD_TREES[shape](w, h, d), {
    occludes: true, footprint: () => [[0, 0, 0.3, 0.3]],
    variants: { shape: variant('Forma', { ramificado: 'Ramificado', partido: 'Partido', tocon: 'Tocón' }) }
  }),
  bush: resource('Arbusto', category, [0.8, 0.5, 0.8], ([w, h, d]) => tuft(4, w * 0.25, (x, z) =>
    rock([w * 0.55, h, d * 0.55], [x, h * 0.4, z * d / w], 'leaves'))),
  grass_tuft: resource('Hierba', category, [0.8, 0.2, 0.8], ([w, h]) => tuft(12, w / 2, (x, z) =>
    cone([0.07, h, 0.07], [x, h / 2, z], 'grass')), { solid: false }),
  boulder: resource('Roca', category, [0.9, 0.7, 0.8], ([w, h, d]) => [
    rock([w, h, d], [0, h * 0.4, 0], 'rock'),
    rock([w * 0.45, h * 0.45, d * 0.45], [w * 0.35, h * 0.18, d * 0.28], 'rock')
  ]),
  flowers: resource('Flores', category, [0.7, 0.22, 0.7], ([w, h], { color }) => tuft(8, w / 2, (x, z, index) => [
    cylinder([0.02, h, 0.02], [x, h / 2, z], 'grass'),
    rock([0.09, 0.07, 0.09], [x, h, z], PETALS[color][index % PETALS[color].length])
  ]).flat(), {
    solid: false,
    variants: { color: variant('Color', {
      rosa: 'Rosa', rojo: 'Rojo', amarillo: 'Amarillo', azul: 'Azul', blanco: 'Blanco', violeta: 'Violeta', mixto: 'Mixto'
    }) }
  }),
  flor_marchita: resource('Flores marchitas', category, [0.7, 0.18, 0.7], ([w, h], { state }) => tuft(8, w / 2, (x, z, index) => {
    const lean = 0.7 + (index % 3) * 0.2;
    const tip = [x + Math.sin(lean) * h * 0.5, Math.cos(lean) * h, z];
    return [
      cylinder([0.018, h, 0.018], [x + Math.sin(lean) * h * 0.25, Math.cos(lean) * h * 0.5, z], 'deadWood', { roll: -lean }),
      rock([0.08, 0.04, 0.08], state === 'muertas' ? [tip[0], 0.02, z + 0.04] : tip, 'wilted')
    ];
  }).flat(), { solid: false, variants: { state: variant('Estado', { marchitas: 'Marchitas', muertas: 'Muertas' }) } }),
  dirt_patch: ground('Tierra', 'dirt'),
  sand_patch: ground('Arena', 'sand'),
  water_pool: resource('Agua', category, [2, 0.06, 2], ([w, h, d]) => [box([w, h, d], [0, h / 2, 0], 'water')])
};
