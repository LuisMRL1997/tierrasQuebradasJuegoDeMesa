// Cuevas naturales: roca irregular a partir de icosaedros deformados.
import { box, cone, cylinder, range, resource, rock, variant } from './parts.mjs';

const category = 'Cuevas';
const TONES = { gris: ['rock', 'stone'], ocre: ['sandstone', 'dirt'], oscura: ['darkStone', 'rock'] };
const tone = variant('Tono', { gris: 'Gris', ocre: 'Ocre', oscura: 'Oscura' });
const CRYSTALS = {
  azul: ['crystalBlue', '#4aa8ff'], violeta: ['crystalViolet', '#a866ff'], verde: ['crystalGreen', '#4ade9a']
};

// Bloque rocoso de ancho «width» centrado en «x»: columnas solapadas de dos o tres peñascos.
function rocks(width, height, d, x, colors) {
  const count = Math.max(1, Math.round(width / 0.55));
  return range(count).flatMap(index => range(3).map(level => rock(
    [width / count * 1.5, height * 0.46, d * (1 - level * 0.14 - (index % 2) * 0.08)],
    [x + (index + 0.5) * width / count - width / 2, height * (0.18 + level * 0.3 + ((index + level) % 3) * 0.02), 0],
    colors[(index + level) % 2], { turn: index * 1.7 + level }
  )));
}

const OPENINGS = { pequena: 0.28, media: 0.45, grande: 0.64 };
const sides = (w, size) => {
  const width = w * (1 - OPENINGS[size]) / 2;
  return [-1, 1].map(side => [side * (w - width) / 2, width]);
};

const scattered = (count, build) => range(count).map(index =>
  build(((index * 0.381) % 1 - 0.5), ((index * 0.677) % 1 - 0.5), index));

const LOOSE = {
  guijarros: (w, h, d, colors) => scattered(9, (x, z, index) => rock(
    [w * 0.16, h * 0.24, d * 0.16], [x * w * 0.85, h * 0.1, z * d * 0.85], colors[index % 2], { turn: index })),
  canto: (w, h, d, colors) => [
    rock([w * 0.8, h, d * 0.7], [0, h * 0.42, 0], colors[0]),
    rock([w * 0.35, h * 0.4, d * 0.35], [w * 0.3, h * 0.16, d * 0.25], colors[1])
  ],
  penasco: (w, h, d, colors) => [
    rock([w, h * 1.8, d], [0, h * 0.8, 0], colors[0], { turn: 0.6 }),
    rock([w * 0.6, h * 1.1, d * 0.6], [-w * 0.25, h * 0.45, d * 0.2], colors[1], { roll: 0.3 })
  ]
};

const prism = (size, x, z, material, extra) => [
  box([size * 0.3, size, size * 0.3], [x, size / 2, z], material, extra),
  cone([size * 0.42, size * 0.3, size * 0.42], [x - Math.sin(extra.roll) * size * 0.6, size * 1.08, z], material, extra)
];

const MINERALS = {
  racimo: (w, h, d, material) => [
    ...prism(h * 0.7, 0, 0, material, { roll: 0 }),
    ...[-1, 1].flatMap(side => prism(h * 0.45, side * w * 0.25, side * d * 0.12, material, { roll: -side * 0.45 })),
    rock([w * 0.8, h * 0.2, d * 0.8], [0, h * 0.06, 0], 'rock')
  ],
  veta: (w, h, d, material) => [
    rock([w, h * 0.9, d * 0.8], [0, h * 0.35, 0], 'darkStone'),
    ...scattered(6, (x, z, index) => rock([w * 0.18, h * 0.14, d * 0.14],
      [x * w * 0.7, h * (0.2 + index * 0.09), d * 0.34 + z * d * 0.08], material))
  ],
  geoda: (w, h, d, material) => [
    ...range(8).map(index => rock([w * 0.3, h * 0.3, d * 0.3],
      [Math.cos(index * 0.79) * w * 0.34, h * 0.12, Math.sin(index * 0.79) * d * 0.34], 'rock')),
    ...scattered(7, (x, z, index) => cone([w * 0.14, h * (0.25 + index % 3 * 0.1), d * 0.14],
      [x * w * 0.4, h * 0.2, z * d * 0.4], material, { roll: x * 0.6 }))
  ]
};

export const caves = {
  pared_roca: resource('Pared rocosa', category, [2, 2.2, 0.9],
    ([w, h, d], settings) => rocks(w, h, d, 0, TONES[settings.tone]), { occludes: true, variants: { tone } }),
  boca_cueva: resource('Boca de cueva', category, [3, 2.6, 0.9], ([w, h, d], settings) => {
    const colors = TONES[settings.tone];
    return [
      ...sides(w, settings.opening).flatMap(([x, width]) => rocks(width, h * 0.85, d, x, colors)),
      ...range(5).map(index => rock([w * 0.3, h * 0.28, d * 0.9],
        [(index - 2) * w * 0.2, h * (0.86 - Math.abs(index - 2) * 0.03), 0], colors[index % 2], { turn: index }))
    ];
  }, {
    occludes: true,
    variants: { opening: variant('Entrada', { media: 'Mediana', pequena: 'Pequeña', grande: 'Grande' }), tone },
    footprint: ([w, , d], { opening }) => sides(w, opening).map(([x, width]) => [x, 0, width, d])
  }),
  suelo_roca: resource('Suelo rocoso', category, [2, 0.05, 2], ([w, h, d], settings) => [
    box([w, h * 0.3, d], [0, h * 0.15, 0], TONES[settings.tone][0]),
    ...scattered(11, (x, z, index) => rock([w * 0.22, h, d * 0.2],
      [x * w * 0.75, h / 2, z * d * 0.75], TONES[settings.tone][index % 2], { turn: index }))
  ], { solid: false, variants: { tone } }),
  techo_roca: resource('Techo rocoso', category, [3, 0.7, 3], ([w, h, d], settings) =>
    range(16).map(index => rock([w * 0.34, h * (0.7 + index % 3 * 0.15), d * 0.34],
      [(index % 4 - 1.5) * w * 0.24, 2.5 + index % 2 * 0.1, (Math.floor(index / 4) - 1.5) * d * 0.24],
      TONES[settings.tone][index % 2], { turn: index })),
  { solid: false, occludes: true, variants: { tone } }),
  estalagmita: resource('Estalagmita', category, [0.6, 1.1, 0.6], ([w, h, d], settings) => [
    cone([w * 0.7, h, d * 0.7], [0, h / 2, 0], TONES[settings.tone][0]),
    cone([w * 0.4, h * 0.55, d * 0.4], [w * 0.28, h * 0.275, d * 0.18], TONES[settings.tone][1])
  ], { variants: { tone } }),
  estalactita: resource('Estalactita', category, [0.6, 0.9, 0.6], ([w, h, d], settings) => [
    cone([w * 0.7, h, d * 0.7], [0, 2.5 - h / 2, 0], TONES[settings.tone][0], { tilt: Math.PI }),
    cone([w * 0.4, h * 0.55, d * 0.4], [w * 0.28, 2.5 - h * 0.275, d * 0.18], TONES[settings.tone][1], { tilt: Math.PI }),
    rock([w, h * 0.3, d], [0, 2.5, 0], TONES[settings.tone][0])
  ], { solid: false, occludes: true, variants: { tone } }),
  roca_suelta: resource('Rocas sueltas', category, [0.8, 0.5, 0.8],
    ([w, h, d], settings) => LOOSE[settings.shape](w, h, d, TONES[settings.tone]), {
      variants: { shape: variant('Forma', { canto: 'Canto rodado', guijarros: 'Guijarros', penasco: 'Peñasco' }), tone },
      footprint: ([w, , d], { shape }) => (shape === 'guijarros' ? [] : [[0, 0, w * 0.8, d * 0.8]])
    }),
  cristales: resource('Cristales y minerales', category, [0.9, 1, 0.9],
    ([w, h, d], settings) => MINERALS[settings.form](w, h, d, CRYSTALS[settings.color][0]), {
      variants: {
        form: variant('Formación', { racimo: 'Racimo', veta: 'Veta mineral', geoda: 'Geoda' }),
        color: variant('Color', { azul: 'Azul', violeta: 'Violeta', verde: 'Verde' })
      },
      light: ({ color }) => ({ color: CRYSTALS[color][1], intensity: 2.5, distance: 4, height: 0.8 })
    }),
  charco: resource('Charco o corriente', category, [2, 0.04, 2], ([w, h, d], { form }) => (form === 'charco'
    ? [cylinder([w, h, d * 0.8], [0, h / 2, 0], 'water'), cylinder([w * 0.55, h, d * 0.5], [w * 0.28, h * 0.6, d * 0.25], 'water')]
    : range(5).map(index => box([w * 0.4, h, d * 0.24], [Math.sin(index * 1.4) * w * 0.14, h / 2 + index % 2 * 0.004,
      (index - 2) * d * 0.2], 'water', { turn: Math.cos(index * 1.4) * 0.35 }))), {
    solid: false, variants: { form: variant('Forma', { charco: 'Charco', corriente: 'Corriente' }) }
  })
};
