// Vehículos estáticos con el frente hacia +z. Son decorado: no se conducen ni se montan.
import { box, cylinder, range, resource, rock, variant } from './parts.mjs';

const category = 'Vehículos';
const condition = variant('Conservación', { cuidado: 'Cuidado', oxidado: 'Oxidado' });
const body = state => (state === 'oxidado' ? 'rust' : 'paint');

// Rueda con el eje a lo ancho; el diámetro puede estirarse distinto en alto y en fondo.
const wheel = (x, z, height, depth, width, material = 'rubber') => [
  cylinder([height, width, depth], [x, height / 2, z], material, { roll: Math.PI / 2 }),
  cylinder([height * 0.4, width + 0.02, depth * 0.4], [x, height / 2, z], 'iron', { roll: Math.PI / 2 })
];

const axle = (w, z, height, depth, width, material) =>
  [-1, 1].flatMap(x => wheel(x * (w / 2 - width / 2), z, height, depth, width, material));

const lamps = (w, y, d) => [-1, 1].flatMap(x => [
  box([w * 0.16, 0.08, 0.04], [x * w * 0.3, y, d / 2], 'glow'),
  box([w * 0.14, 0.06, 0.04], [x * w * 0.3, y, -d / 2], 'petalRed')
]);

const COATS = { castano: 'coatBay', negro: 'coatBlack', blanco: 'coatWhite', gris: 'coatGrey' };

// Caballo estático de tiro, centrado en «x, z» y con «length» de grupa a hocico.
function draughtHorse(x, z, h, length, coat) {
  const at = (dx, y, dz) => [x + dx, y * h, z + dz * length];
  return [
    box([0.3, h * 0.24, length * 0.6], at(0, 0.5, -0.1), coat),
    box([0.16, h * 0.3, length * 0.18], at(0, 0.68, 0.22), coat, { tilt: 0.55 }),
    box([0.18, h * 0.15, length * 0.28], at(0, 0.78, 0.36), coat, { tilt: 0.45 }),
    box([0.05, h * 0.3, length * 0.1], at(0, 0.76, 0.17), 'mane', { tilt: 0.55 }),
    box([0.07, h * 0.3, length * 0.07], at(0, 0.45, -0.44), 'mane', { tilt: 0.35 }),
    ...[-1, 1].flatMap(side => [
      box([0.05, h * 0.09, length * 0.05], at(side * 0.06, 0.9, 0.3), coat),
      ...[-0.34, 0.14].map(leg => box([0.09, h * 0.4, length * 0.08], at(side * 0.1, 0.2, leg), coat)),
      ...[-0.34, 0.14].map(leg => box([0.1, h * 0.05, length * 0.09], at(side * 0.1, 0.025, leg), 'darkStone'))
    ])
  ];
}

export const vehicles = {
  automovil: resource('Automóvil', category, [1.1, 0.95, 2.2], ([w, h, d], settings) => {
    const paint = body(settings.condition);
    return [
      box([w * 0.92, h * 0.36, d], [0, h * 0.38, 0], paint),
      box([w * 0.82, h * 0.3, d * 0.46], [0, h * 0.71, -d * 0.06], 'glass'),
      box([w * 0.86, h * 0.08, d * 0.42], [0, h * 0.9, -d * 0.07], paint),
      ...[-0.27, -0.06, 0.16].map(z => box([w * 0.84, h * 0.3, d * 0.025], [0, h * 0.71, z * d], paint)),
      ...[-1, 1].flatMap(end => axle(w, end * d * 0.32, h * 0.42, d * 0.18, w * 0.16)),
      ...lamps(w, h * 0.44, d)
    ];
  }, { variants: { condition } }),

  motocicleta: resource('Motocicleta', category, [0.5, 0.85, 1.35], ([w, h, d], settings) => {
    const paint = body(settings.condition);
    return [
      ...[-1, 1].flatMap(end => wheel(0, end * d * 0.32, h * 0.48, d * 0.34, w * 0.2)),
      box([w * 0.3, h * 0.2, d * 0.42], [0, h * 0.4, 0], 'iron'),
      box([w * 0.42, h * 0.18, d * 0.28], [0, h * 0.6, d * 0.08], paint),
      box([w * 0.34, h * 0.09, d * 0.3], [0, h * 0.58, -d * 0.2], 'rubber'),
      box([w * 0.3, h * 0.06, d * 0.2], [0, h * 0.53, -d * 0.36], paint),
      box([w * 0.14, h * 0.55, d * 0.05], [0, h * 0.52, d * 0.27], 'iron', { tilt: -0.3 }),
      box([w, 0.05, 0.05], [0, h * 0.82, d * 0.2], 'iron'),
      box([w * 0.28, h * 0.12, 0.08], [0, h * 0.7, d * 0.25], 'glow'),
      cylinder([0.07, d * 0.4, 0.07], [w * 0.28, h * 0.25, -d * 0.2], 'tin', { tilt: Math.PI / 2 })
    ];
  }, { variants: { condition } }),

  camion: resource('Camión', category, [1.35, 1.7, 3.4], ([w, h, d], settings) => {
    const paint = body(settings.condition);
    const bed = { cerrada: [box([w, h * 0.66, d * 0.62], [0, h * 0.62, -d * 0.19], 'tin')],
      abierta: [
        box([w, h * 0.06, d * 0.62], [0, h * 0.32, -d * 0.19], 'wood'),
        ...[-1, 1].map(x => box([0.07, h * 0.2, d * 0.62], [x * (w / 2 - 0.035), h * 0.44, -d * 0.19], paint)),
        box([w, h * 0.2, 0.07], [0, h * 0.44, -d / 2 + 0.035], paint)
      ] }[settings.cargo];
    return [
      box([w * 0.7, h * 0.12, d * 0.96], [0, h * 0.24, 0], 'iron'),
      box([w, h * 0.36, d * 0.3], [0, h * 0.46, d * 0.33], paint),
      box([w * 0.94, h * 0.24, d * 0.24], [0, h * 0.76, d * 0.33], 'glass'),
      box([w, h * 0.08, d * 0.28], [0, h * 0.92, d * 0.32], paint),
      ...[0.22, 0.44].map(z => box([w * 0.97, h * 0.24, d * 0.02], [0, h * 0.76, z * d], paint)),
      ...bed,
      ...[0.34, -0.14, -0.36].flatMap(z => axle(w * 1.04, z * d, h * 0.3, d * 0.15, w * 0.18)),
      ...lamps(w, h * 0.4, d * 0.96)
    ];
  }, { occludes: true, variants: { condition, cargo: variant('Caja', { cerrada: 'Cerrada', abierta: 'Abierta' }) } }),

  carroza: resource('Carroza', category, [1.5, 1.7, 4.2], ([w, h, d], { horses, coat }) => {
    const rows = horses === '4' ? 2 : 1;
    const lanes = horses === '1' ? [0] : [-0.24, 0.24];
    return [
      box([w * 0.72, h * 0.4, d * 0.3], [0, h * 0.55, -d * 0.32], 'paint'),
      box([w * 0.74, h * 0.16, d * 0.18], [0, h * 0.62, -d * 0.32], 'glass'),
      box([w * 0.8, h * 0.08, d * 0.34], [0, h * 0.8, -d * 0.32], 'darkWood'),
      box([w * 0.6, h * 0.1, d * 0.1], [0, h * 0.55, -d * 0.13], 'darkWood'),
      ...axle(w, -d * 0.42, h * 0.44, d * 0.16, 0.1, 'darkWood'),
      ...axle(w, -d * 0.2, h * 0.34, d * 0.12, 0.1, 'darkWood'),
      box([0.07, 0.07, d * (rows === 2 ? 0.52 : 0.3)], [0, h * 0.36, d * (rows === 2 ? 0.08 : -0.03)], 'darkWood'),
      ...range(rows).flatMap(row => lanes.flatMap(lane =>
        draughtHorse(lane * w, d * (0.11 + row * 0.26), h * 0.9, d * 0.24, COATS[coat])))
    ];
  }, {
    occludes: true,
    variants: {
      horses: variant('Caballos', { 1: 'Uno', 2: 'Dos', 4: 'Cuatro' }),
      coat: variant('Pelaje', { castano: 'Castaño', negro: 'Negro', blanco: 'Blanco', gris: 'Gris' })
    },
    footprint: ([w, , d], { horses }) => {
      const front = horses === '4' ? 0.5 : 0.24;
      return [[0, -d * 0.29, w, d * 0.42], [0, d * (front - 0.08) / 2, w * (horses === '1' ? 0.3 : 0.7), d * (front + 0.08)]];
    }
  }),

  carretilla: resource('Carretilla', category, [0.6, 0.55, 1.25], ([w, h, d], { load }) => [
    ...wheel(0, d * 0.36, h * 0.46, d * 0.22, w * 0.18),
    box([w * 0.7, h * 0.07, d * 0.4], [0, h * 0.45, d * 0.06], 'paint'),
    ...[-1, 1].flatMap(x => [
      box([0.04, h * 0.34, d * 0.46], [x * w * 0.4, h * 0.62, d * 0.07], 'paint', { roll: -x * 0.25 }),
      box([0.045, 0.045, d * 0.78], [x * w * 0.34, h * 0.48, -d * 0.11], 'iron', { tilt: 0.14 }),
      box([0.06, 0.06, d * 0.14], [x * w * 0.34, h * 0.56, -d * 0.43], 'rubber', { tilt: 0.14 }),
      box([0.04, h * 0.46, 0.04], [x * w * 0.32, h * 0.23, -d * 0.16], 'iron')
    ]),
    ...[-0.15, 0.29].map(z => box([w * 0.74, h * 0.32, 0.04], [0, h * 0.62, z * d], 'paint')),
    ...(load === 'arena' ? [rock([w * 0.72, h * 0.4, d * 0.4], [0, h * 0.68, d * 0.07], 'sand')] : [])
  ], { variants: { load: variant('Carga', { vacia: 'Vacía', arena: 'Arena' }) } }),

  carrito_supermercado: resource('Carrito de supermercado', category, [0.55, 0.9, 0.85], ([w, h, d]) => [
    box([w * 0.8, 0.03, d * 0.75], [0, h * 0.45, d * 0.04], 'tin'),
    ...range(5).flatMap(bar => [-1, 1].map(x =>
      box([0.02, h * 0.36, 0.02], [x * w * 0.42, h * 0.62, (bar / 4 - 0.5) * d * 0.75 + d * 0.04], 'tin'))),
    ...range(4).flatMap(bar => [-0.34, 0.42].map(z =>
      box([0.02, h * 0.36, 0.02], [(bar / 3 - 0.5) * w * 0.82, h * 0.62, z * d], 'tin'))),
    ...[0.62, 0.8].flatMap(y => [
      ...[-1, 1].map(x => box([0.025, 0.025, d * 0.78], [x * w * 0.42, h * y, d * 0.04], 'tin')),
      ...[-0.34, 0.42].map(z => box([w * 0.86, 0.025, 0.025], [0, h * y, z * d], 'tin'))
    ]),
    ...[-1, 1].flatMap(x => [
      box([0.03, h * 0.8, 0.03], [x * w * 0.4, h * 0.47, -d * 0.36], 'iron', { tilt: 0.1 }),
      box([0.03, h * 0.38, 0.03], [x * w * 0.36, h * 0.26, d * 0.32], 'iron'),
      box([0.03, 0.03, d * 0.72], [x * w * 0.36, h * 0.12, 0], 'iron'),
      ...wheel(x * w * 0.36, d * 0.32, h * 0.12, d * 0.12, 0.05),
      ...wheel(x * w * 0.36, -d * 0.34, h * 0.12, d * 0.12, 0.05)
    ]),
    box([w, 0.05, 0.05], [0, h * 0.9, -d * 0.45], 'paint')
  ])
};
