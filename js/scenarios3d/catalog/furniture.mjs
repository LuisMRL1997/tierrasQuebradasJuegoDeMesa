// Mobiliario urbano y ambiental.
import { box, cone, cylinder, range, resource, rock, variant } from './parts.mjs';

const category = 'Mobiliario urbano';

const ring = (count, radius, build) => range(count).map(index => {
  const angle = index * Math.PI * 2 / count;
  return build(Math.cos(angle) * radius, Math.sin(angle) * radius, angle, index);
});

const SIGNS = {
  placa: (w, h, d) => [box([w, h * 0.3, d * 0.5], [0, h * 0.82, d * 0.2], 'wood')],
  flecha: (w, h, d) => [
    box([w * 0.78, h * 0.18, d * 0.5], [-w * 0.05, h * 0.86, d * 0.2], 'wood'),
    box([h * 0.127, h * 0.127, d * 0.45], [w * 0.34, h * 0.86, d * 0.2], 'wood', { roll: Math.PI / 4 })
  ],
  cruce: (w, h, d) => [
    box([w, h * 0.14, d * 0.45], [w * 0.1, h * 0.9, d * 0.2], 'wood'),
    box([w * 0.85, h * 0.14, d * 0.45], [-w * 0.14, h * 0.72, -d * 0.2], 'paper')
  ]
};

export const furniture = {
  contenedor_basura: resource('Contenedor de basura', category, [1.4, 1, 0.8], ([w, h, d], { lid }) => [
    box([w, h * 0.7, d], [0, h * 0.47, 0], 'paint'),
    box([w * 1.04, h * 0.08, d * 1.04], [0, h * 0.78, 0], 'iron'),
    ...(lid === 'abierto'
      ? [box([w * 1.02, h * 0.06, d], [0, h * 1.18, -d * 0.6], 'iron', { tilt: 1.25 }),
        ...[-1, 0, 1].map(x => rock([w * 0.3, h * 0.24, d * 0.5], [x * w * 0.28, h * 0.84, 0], x ? 'darkStone' : 'paper'))]
      : [box([w * 1.02, h * 0.1, d * 1.02], [0, h * 0.87, 0], 'iron', { tilt: 0.08 })]),
    ...[-1, 1].flatMap(x => [-1, 1].map(z => cylinder([h * 0.14, 0.08, h * 0.14],
      [x * w * 0.4, h * 0.07, z * d * 0.36], 'rubber', { roll: Math.PI / 2 })))
  ], { variants: { lid: variant('Tapa', { cerrado: 'Cerrada', abierto: 'Abierta' }) } }),

  papelera: resource('Papelera', category, [0.4, 0.6, 0.4], ([w, h, d], { model }) => model === 'cubo'
    ? [
      cylinder([w * 0.85, h * 0.82, d * 0.85], [0, h * 0.41, 0], 'tin'),
      cylinder([w, h * 0.09, d], [0, h * 0.86, 0], 'iron'),
      box([w * 0.3, h * 0.08, d * 0.08], [0, h * 0.94, 0], 'iron')
    ]
    : [
      cylinder([w * 0.8, h * 0.08, d * 0.8], [0, h * 0.04, 0], 'iron'),
      ...ring(10, w * 0.38, (x, z) => box([0.03, h * 0.9, 0.03], [x, h * 0.48, z * d / w], 'iron')),
      cylinder([w, h * 0.06, d], [0, h * 0.95, 0], 'paint'),
      rock([w * 0.55, h * 0.3, d * 0.55], [0, h * 0.8, 0], 'paper')
    ], { variants: { model: variant('Modelo', { papelera: 'Papelera de rejilla', cubo: 'Cubo con tapa' }) } }),

  buzon_publico: resource('Buzón público', category, [0.6, 1.25, 0.5], ([w, h, d]) => [
    box([w * 0.8, h * 0.08, d * 0.8], [0, h * 0.04, 0], 'iron'),
    box([w, h * 0.72, d], [0, h * 0.44, 0], 'paint'),
    cylinder([d, w, h * 0.3], [0, h * 0.8, 0], 'paint', { roll: Math.PI / 2 }),
    box([w * 0.62, h * 0.04, 0.03], [0, h * 0.68, d / 2 + 0.01], 'rubber'),
    box([w * 0.5, h * 0.16, 0.02], [0, h * 0.5, d / 2 + 0.01], 'paper')
  ]),

  buzon_vivienda: resource('Buzón de vivienda', category, [0.3, 1, 0.42], ([w, h, d]) => [
    box([w * 0.25, h * 0.7, d * 0.18], [0, h * 0.35, 0], 'darkWood'),
    box([w, h * 0.18, d], [0, h * 0.77, 0], 'paint'),
    cylinder([w, d, h * 0.12], [0, h * 0.86, 0], 'paint', { tilt: Math.PI / 2 }),
    box([w * 0.7, h * 0.12, 0.02], [0, h * 0.78, d / 2 + 0.01], 'iron'),
    box([0.02, h * 0.2, 0.03], [w / 2 + 0.01, h * 0.9, -d * 0.1], 'petalRed'),
    box([0.02, h * 0.07, d * 0.22], [w / 2 + 0.01, h * 0.97, 0], 'petalRed')
  ]),

  letrero_senal: resource('Letrero o señal', category, [0.9, 1.5, 0.14], ([w, h, d], { model }) => [
    cylinder([0.09, h * 0.94, d * 0.6], [0, h * 0.47, 0], 'darkWood'),
    ...SIGNS[model](w, h, d)
  ], {
    footprint: ([, , d]) => [[0, 0, 0.14, d]],
    variants: { model: variant('Modelo', { placa: 'Placa', flecha: 'Flecha', cruce: 'Cruce de caminos' }) }
  }),

  fogata: resource('Fogata', category, [0.8, 0.55, 0.8], ([w, h, d], { state }) => {
    const lit = state === 'encendida';
    return [
      cylinder([w * 0.72, 0.03, d * 0.72], [0, 0.015, 0], 'darkStone'),
      ...ring(9, 0.42, (x, z) => rock([w * 0.2, h * 0.24, d * 0.2], [x * w, h * 0.09, z * d], 'rock')),
      ...ring(4, 0.12, (x, z, angle) => cylinder([0.09, w * 0.5, 0.09], [x * w, h * 0.2, z * d],
        lit ? 'darkWood' : 'rubber', { turn: -angle, roll: 1.15 })),
      ...(lit
        ? [cone([w * 0.34, h * 0.75, d * 0.34], [0, h * 0.5, 0], 'fire'),
          cone([w * 0.2, h * 0.5, d * 0.2], [w * 0.1, h * 0.38, d * 0.08], 'glow')]
        : ring(5, 0.14, (x, z) => rock([w * 0.14, h * 0.1, d * 0.14], [x * w, h * 0.07, z * d], 'deadWood')))
    ];
  }, {
    variants: { state: variant('Estado', { encendida: 'Encendida', apagada: 'Apagada' }) },
    light: ({ state }) => (state === 'encendida' ? { color: '#ff7a2a', intensity: 4, distance: 5.5, height: 0.5 } : null)
  }),

  alcantarilla: resource('Alcantarilla', category, [0.9, 0.08, 0.9], ([w, h, d], { state }) => {
    const lid = (x, tilt, y) => [
      cylinder([w * 0.76, h * 0.5, d * 0.76], [x, y, 0], 'iron', { roll: tilt }),
      ...[-1, 0, 1].map(bar => box([w * 0.55 * Math.cos(tilt), h * 0.2, d * 0.05],
        [x - Math.sin(tilt) * h * 0.3, y + Math.cos(tilt) * h * 0.3, bar * d * 0.18], 'darkStone', { roll: tilt }))
    ];
    const rim = cylinder([w, h * 0.3, d], [0, h * 0.15, 0], 'stone');
    if (state === 'cerrada') return [rim, ...lid(0, 0, h * 0.5)];
    const hole = [
      cylinder([w * 0.76, h * 0.1, d * 0.76], [0, h * 0.33, 0], 'rubber'),
      ...[-1, 1].map(x => box([w * 0.04, h * 0.1, d * 0.5], [x * w * 0.14, h * 0.42, 0], 'rust')),
      ...[-1, 0, 1].map(z => box([w * 0.28, h * 0.1, d * 0.04], [0, h * 0.43, z * d * 0.16], 'rust'))
    ];
    return state === 'entreabierta'
      ? [rim, ...hole, ...lid(w * 0.3, 0.14, h * 1.5)]
      : [rim, ...hole, ...lid(w * 0.85, 0, h * 0.25)];
  }, {
    // Cerrada se pisa; abierta o entreabierta corta el paso por la boca.
    footprint: ([w, , d], { state }) => (state === 'cerrada' ? [] : [[0, 0, w * 0.8, d * 0.8]]),
    variants: { state: variant('Estado', { cerrada: 'Cerrada', entreabierta: 'Entreabierta', abierta: 'Abierta' }) }
  })
};
