// Piezas modulares de interiores y alcantarillado: se combinan sueltas o mediante prefabs.
import { box, cylinder, range, resource, rock, variant } from './parts.mjs';

const BASE = {
  ladrillo: ['brick', 'plaster'], piedra: ['stone', 'darkStone'], hormigon: ['concrete', 'darkStone'],
  arenisca: ['sandstone', 'sand'], madera: ['wood', 'darkWood'], chapa: ['tin', 'rust'], rustico: ['wood', 'darkWood']
};
const material = variant('Material', {
  ladrillo: 'Ladrillo', piedra: 'Piedra', hormigon: 'Hormigón', arenisca: 'Arenisca', madera: 'Madera',
  chapa: 'Chapa', rustico: 'Rústico'
});
const state = variant('Estado', { habitada: 'Habitado', deteriorada: 'Deteriorado', abandonada: 'Abandonado' });

// Huecos de la pared como tramos [izquierda, derecha, base, cima].
function spans(w, h, opening) {
  if (opening === 'ninguno') return [[-w / 2, w / 2, 0, h]];
  const half = Math.min(0.9, w * 0.6) / 2;
  const sides = [[-w / 2, -half, 0, h], [half, w / 2, 0, h]];
  if (opening === 'puerta') return [...sides, [-half, half, h * 0.78, h]];
  return [...sides, [-half, half, 0, h * 0.36], [-half, half, h * 0.72, h]];
}

function span([left, right, bottom, top], d, kind) {
  const [body, detail] = BASE[kind];
  const width = right - left;
  const height = top - bottom;
  const x = (left + right) / 2;
  const at = y => [x, y, 0];
  if (kind === 'rustico') {
    const logs = Math.max(1, Math.round(height / 0.28));
    return range(logs).map(row => cylinder([height / logs, width, d],
      at(bottom + (row + 0.5) * height / logs), row % 2 ? detail : body, { roll: Math.PI / 2 }));
  }
  const wall = box([width, height, d], at(bottom + height / 2), body);
  if (kind === 'madera' || kind === 'chapa') {
    const count = Math.max(1, Math.floor(width / (kind === 'chapa' ? 0.18 : 0.32)));
    return [wall, ...range(count).map(index => box([0.035, height, d * 1.12],
      [left + (index + 0.5) * width / count, bottom + height / 2, 0],
      kind === 'chapa' && index % 4 ? 'tin' : detail))];
  }
  const rows = Math.floor(height / (kind === 'ladrillo' ? 0.28 : 0.55));
  return [wall, ...range(rows).map(row =>
    box([width, 0.025, d * 1.06], at(bottom + (row + 1) * height / (rows + 1)), detail))];
}

// Sin mantenimiento la cima se rompe a trozos y se acumulan cascotes.
function wallParts([w, h, d], settings) {
  const { opening } = settings;
  const ruined = settings.state === 'abandonada';
  const pieces = spans(w, h, opening).flatMap(([left, right, bottom, top]) => {
    if (!ruined || top < h) return span([left, right, bottom, top], d, settings.material);
    const count = Math.max(1, Math.round((right - left) / 0.4));
    return range(count).flatMap(index => span([left + index * (right - left) / count,
      left + (index + 1) * (right - left) / count, bottom,
      bottom + (top - bottom) * [1, 0.7, 0.88, 0.55][index % 4]], d, settings.material));
  });
  const worn = settings.state === 'habitada' ? [] : [-0.36, 0.3].map((x, index) =>
    box([w * 0.14, h * 0.12, d * 1.1], [x * w, h * (0.12 + index * 0.3), 0], 'darkStone'));
  const debris = ruined ? [-0.42, -0.3, 0.33, 0.44].map((x, index) =>
    rock([0.24, 0.16, d], [x * w, 0.08, (index % 2 ? 1 : -1) * d * 0.7], BASE[settings.material][0])) : [];
  if (opening !== 'ventana') return [...pieces, ...worn, ...debris];
  const half = Math.min(0.9, w * 0.6) / 2;
  const frame = [-1, 0, 1].map(x => box([0.05, h * 0.36, d * 0.5], [x * half, h * 0.54, 0], 'darkWood'));
  const pane = settings.state === 'habitada'
    ? [box([half * 2, h * 0.36, d * 0.2], [0, h * 0.54, 0], 'glass')]
    : [box([half * 2.1, 0.09, d * 1.15], [0, h * 0.54, 0], 'deadWood', { roll: 0.5 })];
  return [...pieces, ...frame, ...pane, ...worn, ...debris];
}

// Losa texturada apoyada a la altura «base»; sirve de suelo y de techo.
function slab([w, h, d], settings, base) {
  const [body, detail] = BASE[settings.material];
  const ground = settings.material === 'rustico' ? 'dirt' : body;
  const planks = ['madera', 'chapa', 'rustico'].includes(settings.material);
  const count = Math.max(2, Math.round(w * (planks ? 2.5 : 1.5)));
  const worn = settings.state === 'habitada' ? 0 : settings.state === 'deteriorada' ? 3 : 7;
  return [
    box([w, h, d], [0, base + h / 2, 0], ground),
    ...range(count - 1).map(index => box([0.025, 0.006, d], [(index + 1) * w / count - w / 2, base + h, 0], detail)),
    ...(planks ? [] : range(count - 1).map(index =>
      box([w, 0.006, 0.025], [0, base + h, (index + 1) * d / count - d / 2], detail))),
    ...range(worn).map(index => rock([0.16, 0.03, 0.14],
      [((index * 0.37) % 0.9 - 0.45) * w, base + h + 0.01, ((index * 0.61) % 0.9 - 0.45) * d], detail))
  ];
}

const pipe = (diameter, length, at, extra) => [
  cylinder([diameter, length, diameter], at, 'rust', extra),
  cylinder([diameter * 1.3, 0.08, diameter * 1.3], at, 'iron', extra)
];

const PIPES = {
  recta: (w, h, d) => [
    ...pipe(d * 0.7, w, [0, h * 0.6, 0], { roll: Math.PI / 2 }),
    ...pipe(d * 0.4, w, [0, h * 0.82, 0], { roll: Math.PI / 2 })
  ],
  codo: (w, h, d) => [
    ...pipe(d * 0.7, w / 2, [-w / 4, h * 0.6, 0], { roll: Math.PI / 2 }),
    ...pipe(d * 0.7, h * 0.6, [0, h * 0.3, 0]),
    rock([d * 0.9, d * 0.9, d * 0.9], [0, h * 0.6, 0], 'iron')
  ],
  desague: (w, h, d) => [
    cylinder([w * 0.45, d, w * 0.45], [0, h * 0.3, 0], 'iron', { tilt: Math.PI / 2 }),
    cylinder([w * 0.34, d * 1.04, w * 0.34], [0, h * 0.3, 0], 'rubber', { tilt: Math.PI / 2 }),
    box([w * 0.16, h * 0.3, d * 0.3], [0, h * 0.15, d * 0.4], 'sewage')
  ]
};

export const construction = {
  muro: resource('Muro modular', 'Construcción modular', [2, 2.2, 0.25], wallParts, {
    occludes: true,
    variants: { material, state, opening: variant('Hueco', { ninguno: 'Ninguno', puerta: 'Puerta', ventana: 'Ventana' }) },
    footprint: ([w, h, d], { opening }) => spans(w, h, opening === 'puerta' ? opening : 'ninguno')
      .filter(([, , bottom]) => bottom === 0).map(([left, right]) => [(left + right) / 2, 0, right - left, d])
  }),
  suelo: resource('Suelo modular', 'Construcción modular', [2, 0.03, 2],
    (size, settings) => slab(size, settings, 0), { solid: false, variants: { material, state } }),
  techo: resource('Techo modular', 'Construcción modular', [2, 0.08, 2],
    (size, settings) => slab(size, settings, 2.2), { solid: false, occludes: true, variants: { material, state } }),

  canal_aguas: resource('Canal de aguas residuales', 'Alcantarillado', [1.2, 0.08, 4], ([w, h, d], { water }) => [
    box([w, h * 0.25, d], [0, h * 0.125, 0], 'darkStone'),
    ...[-1, 1].map(x => box([w * 0.1, h, d], [x * w * 0.47, h / 2, 0], 'concrete')),
    ...(water === 'seco'
      ? range(5).map(index => rock([0.14, 0.05, 0.14], [(index % 3 - 1) * w * 0.25, h * 0.35, (index / 5 - 0.4) * d], 'dirt'))
      : [box([w * (water === 'inundado' ? 1.5 : 0.86), h * 0.2, d], [0, h * (water === 'inundado' ? 1.05 : 0.6), 0], 'sewage')])
  ], {
    footprint: ([w, , d], { water }) => (water === 'aguas' ? [[0, 0, w, d]] : []),
    variants: { water: variant('Agua', { aguas: 'Aguas residuales', seco: 'Seco', inundado: 'Inundado (vadeable)' }) }
  }),
  rejilla_paso: resource('Rejilla de paso', 'Alcantarillado', [1.2, 0.07, 1.2], ([w, h, d]) => [
    box([w, h * 0.3, d], [0, h * 0.15, 0], 'rubber'),
    ...range(7).map(index => box([w * 0.05, h, d], [(index / 6 - 0.5) * w * 0.94, h / 2, 0], 'iron')),
    ...[-1, 1].map(z => box([w, h, d * 0.06], [0, h / 2, z * d * 0.47], 'rust'))
  ], { solid: false }),
  tuberia: resource('Tubería', 'Alcantarillado', [2, 1.6, 0.3], ([w, h, d], { form }) => PIPES[form](w, h, d), {
    variants: { form: variant('Forma', { recta: 'Recta', codo: 'Codo', desague: 'Desagüe' }) }
  }),
  reja: resource('Reja', 'Alcantarillado', [2, 2, 0.1], ([w, h, d], { gate }) => [
    ...[0.1, 0.9].map(y => box([gate === 'abierta' ? w * 0.12 : w, 0.07, d], [gate === 'abierta' ? -w * 0.44 : 0, h * y, 0], 'iron')),
    ...[-1, 1].map(x => box([0.09, h, d], [x * (w / 2 - 0.045), h / 2, 0], 'iron')),
    ...range(8).map(index => (gate === 'abierta'
      ? box([0.04, h * 0.9, 0.04], [w / 2 - 0.08, h * 0.47, index * w * 0.09 + d], 'rust')
      : box([0.04, h * 0.9, d * 0.5], [(index + 0.5) * w / 8 - w / 2, h * 0.47, 0], 'rust')))
  ], {
    footprint: ([w, , d], { gate }) => (gate === 'abierta'
      ? [-1, 1].map(x => [x * (w / 2 - 0.045), 0, 0.09, d]) : [[0, 0, w, d]]),
    variants: { gate: variant('Paso', { cerrada: 'Cerrada', abierta: 'Abierta' }) }
  }),
  escalera_mano: resource('Escalera vertical', 'Alcantarillado', [0.6, 2.6, 0.14], ([w, h, d]) => [
    ...[-1, 1].map(x => box([0.06, h, d * 0.5], [x * w * 0.42, h / 2, 0], 'iron')),
    ...range(9).map(step => box([w * 0.84, 0.04, d], [0, (step + 0.5) * h / 9, 0], 'rust'))
  ])
};
