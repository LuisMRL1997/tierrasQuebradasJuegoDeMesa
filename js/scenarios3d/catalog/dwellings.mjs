// Viviendas: la fachada mira a +z. El estado de conservación añade parches, escombros y huecos.
import { box, cylinder, range, resource, rock, variant } from './parts.mjs';

const category = 'Arquitectura';
const variants = {
  condition: variant('Conservación', { cuidada: 'Cuidada', desgastada: 'Desgastada', ruinosa: 'Ruinosa' })
};

const door = (w, h, d, material = 'darkWood', x = 0) => [
  box([w, h, 0.06], [x, h / 2, d / 2 + 0.02], material),
  box([0.05, 0.05, 0.04], [x + w * 0.3, h * 0.5, d / 2 + 0.06], 'brass')
];

const pane = (x, y, d, boarded) => [
  box([0.42, 0.42, 0.04], [x, y, d / 2 + 0.02], boarded ? 'darkStone' : 'glass'),
  ...(boarded ? [-1, 1].map(side => box([0.54, 0.08, 0.04], [x, y, d / 2 + 0.05], 'wood', { roll: side * 0.5 }))
    : [box([0.5, 0.05, 0.08], [x, y - 0.23, d / 2 + 0.03], 'darkWood')])
];

// Cubierta a dos aguas; en ruinas falta el faldón delantero y quedan las vigas.
function gableRoof(w, d, base, rise, material, ruined) {
  const half = d * 0.56;
  const slope = Math.hypot(half, rise);
  const tilt = Math.atan2(rise, half);
  const slab = side => box([w * 1.08, 0.08, slope], [0, base + rise / 2, side * half / 2], material, { tilt: side * tilt });
  if (!ruined) return [slab(-1), slab(1)];
  return [slab(-1), ...range(3).map(index => box([0.07, 0.07, slope],
    [(index - 1) * w * 0.42, base + rise / 2, half / 2], 'darkWood', { tilt }))];
}

const gables = (w, d, base, rise, material) => [-1, 1].flatMap(side => range(4).map(step =>
  box([0.1, rise / 4, d * (1 - (step + 0.5) / 4)], [side * (w / 2 - 0.05), base + rise * (step + 0.5) / 4, 0], material)));

function decay(w, h, d, condition, stain) {
  if (condition === 'cuidada') return [];
  const stains = [[-0.34, 0.14], [0.3, 0.36], [0.38, 0.08]].map(([x, y]) =>
    box([w * 0.14, h * 0.1, 0.02], [x * w, y * h, d / 2 + 0.015], stain));
  if (condition === 'desgastada') return stains;
  return [...stains, ...range(5).map(index => rock([0.26, 0.18, 0.26],
    [(index / 4 - 0.5) * w, 0.07, d * 0.5 + 0.12 + (index % 2) * 0.12], stain))];
}

function house(label, { wall, joint, stain, courses }) {
  return resource(label, category, [3, 2.6, 2.4], ([w, h, d], { condition }) => {
    const eaves = h * 0.66;
    const ruined = condition === 'ruinosa';
    return [
      box([w, eaves, d], [0, eaves / 2, 0], wall),
      box([w + 0.08, 0.16, d + 0.08], [0, 0.08, 0], 'darkStone'),
      ...courses(w, eaves, d, joint),
      ...gables(w, d, eaves, h - eaves, wall),
      ...gableRoof(w, d, eaves, h - eaves, 'roof', ruined),
      ...door(0.6, 1.2, d),
      ...[-1, 1].flatMap(side => pane(side * w * 0.31, eaves * 0.58, d, condition !== 'cuidada' && side > 0)),
      box([0.3, (h - eaves) * 1.1, 0.3], [w * 0.28, h - (h - eaves) * 0.35, -d * 0.22], wall),
      ...decay(w, h, d, condition, stain)
    ];
  }, { occludes: true, variants });
}

const mortar = (w, h, d, material) => range(5).map(row =>
  box([w + 0.012, 0.025, d + 0.012], [0, h * (row + 1) / 6, 0], material));
const ashlar = (w, h, d, material) => [
  ...range(3).map(row => box([w + 0.012, 0.03, d + 0.012], [0, h * (row + 1) / 4, 0], material)),
  ...[-1, 1].flatMap(x => range(4).map(row =>
    box([0.2, h / 4 - 0.04, 0.2], [x * (w / 2 - 0.07), h * (row + 0.5) / 4, d / 2 - 0.07], material)))
];
const boards = (w, h, d, material) => [
  ...range(9).map(board => box([0.03, h, d + 0.016], [(board + 0.5) * w / 9 - w / 2, h / 2, 0], material)),
  ...[-1, 1].map(x => box([0.12, h, 0.12], [x * (w / 2 - 0.02), h / 2, d / 2 - 0.02], material))
];

// Pared de tablas o chapas verticales; en mal estado faltan o se sustituyen algunas.
function panels(w, h, d, count, pick) {
  const step = w / count;
  return range(count).flatMap(index => [-1, 1].map(face => {
    const { material, height = 1, bulge = 0 } = pick(index, face);
    return box([step * 0.94, h * height, 0.07], [(index + 0.5) * step - w / 2, h * height / 2,
      face * (d / 2 - 0.035 + bulge)], material);
  }));
}

const sidePanels = (w, h, d, count, material) => [-1, 1].flatMap(side => range(count).map(index =>
  box([0.07, h, d / count * 0.94], [side * (w / 2 - 0.035), h / 2, (index + 0.5) * d / count - d / 2], material)));

export const dwellings = {
  casa_ladrillo: house('Casa de ladrillo', { wall: 'brick', joint: 'plaster', stain: 'darkStone', courses: mortar }),
  casa_arenisca: house('Casa de arenisca', { wall: 'sandstone', joint: 'sand', stain: 'dirt', courses: ashlar }),
  casa_madera: house('Casa de madera', { wall: 'wood', joint: 'darkWood', stain: 'deadWood', courses: boards }),

  choza_madera: resource('Choza de madera', category, [2, 1.8, 1.8], ([w, h, d], { condition }) => {
    const worn = index => condition !== 'cuidada' && index % 3 === 1;
    const short = index => condition === 'ruinosa' && index % 2 === 0;
    return [
      ...panels(w, h * 0.78, d, 8, index => ({
        material: worn(index) ? 'deadWood' : 'wood', height: short(index) ? 0.6 : 1
      })),
      ...sidePanels(w, h * 0.78, d, 6, 'wood'),
      box([w * 1.12, 0.08, d * 1.15], [0, h * 0.86, 0], 'darkWood', { tilt: condition === 'ruinosa' ? 0.22 : 0.12 }),
      ...door(0.55, 1.1, d)
    ];
  }, { occludes: true, variants }),

  choza_hojalata: resource('Chabola de chapa', category, [2.2, 1.7, 1.8], ([w, h, d], { condition }) => {
    const rusted = { cuidada: 7, desgastada: 3, ruinosa: 2 }[condition];
    const sheet = index => ((index + 1) % rusted === 0 ? 'rust' : 'tin');
    return [
      // Las chapas alternan su saliente para dibujar la ondulación.
      ...panels(w, h * 0.8, d, 14, (index, face) => ({
        material: sheet(index + (face > 0 ? 0 : 2)), bulge: index % 2 ? 0.02 : -0.015,
        height: condition === 'ruinosa' && index % 5 === 2 ? 0.55 : 1
      })),
      ...sidePanels(w, h * 0.8, d, 10, 'tin'),
      ...range(9).map(index => box([w * 1.1 / 9, index % 2 ? 0.09 : 0.05, d * 1.16],
        [(index - 4) * w * 1.1 / 9, h * 0.87, 0], sheet(index), { tilt: 0.1 })),
      ...[-1, 1].map(side => rock([0.22, 0.14, 0.22], [side * w * 0.3, h * 0.9 - side * 0.04, side * d * 0.26], 'rock')),
      box([0.56, 1.08, 0.06], [0, 0.54, d / 2 + 0.03], 'rust'),
      box([0.4, 0.32, 0.04], [w * 0.3, h * 0.48, d / 2 + 0.04], condition === 'cuidada' ? 'glass' : 'cloth')
    ];
  }, { occludes: true, variants }),

  refugio_madera: resource('Refugio improvisado', category, [2, 1.4, 1.5], ([w, h, d], { condition }) => [
    ...[-1, 1].flatMap(x => [
      cylinder([0.1, h, 0.1], [x * (w / 2 - 0.05), h / 2, d / 2 - 0.05], 'darkWood', { roll: x * 0.06 }),
      cylinder([0.1, h * 0.68, 0.1], [x * (w / 2 - 0.05), h * 0.34, -d / 2 + 0.05], 'darkWood')
    ]),
    ...range(6).filter(index => condition === 'cuidada' || index !== 3).map(index =>
      box([w * 0.15, h * (0.55 + (index % 3) * 0.05), 0.07], [(index + 0.5) * w / 6 - w / 2,
        h * (0.55 + (index % 3) * 0.05) / 2, -d / 2 + 0.035], index % 2 ? 'deadWood' : 'wood')),
    ...range(5).filter(index => condition !== 'ruinosa' || index % 2 === 0).map(index =>
      box([w * 0.22, 0.05, d * 1.12], [(index - 2) * w * 0.22, h * 0.86 + (index % 2) * 0.03, 0],
        index % 2 ? 'deadWood' : 'wood', { tilt: -Math.atan2(h * 0.32, d), turn: (index - 2) * 0.03 })),
    box([w * 0.7, 0.08, d * 0.5], [0, 0.04, -d * 0.15], 'cloth')
  ], {
    occludes: true, variants,
    footprint: ([w, , d]) => [[0, -d / 2 + 0.05, w, 0.1],
      ...[-1, 1].map(x => [x * (w / 2 - 0.05), d / 2 - 0.05, 0.12, 0.12])]
  }),

  cabana_rustica: resource('Cabaña rústica', category, [2.8, 2.4, 2.2], ([w, h, d], { condition }) => {
    const eaves = h * 0.6;
    const log = eaves / 6;
    const ruined = condition === 'ruinosa';
    return [
      box([w - log, eaves, d - log], [0, eaves / 2, 0], 'darkWood'),
      ...range(6).flatMap(row => [-1, 1].flatMap(side => [
        cylinder([log, w * 1.06, log], [0, log * (row + 0.5), side * (d / 2 - log / 2)], 'wood', { roll: Math.PI / 2 }),
        cylinder([log, d * 1.06, log], [side * (w / 2 - log / 2), log * (row + 0.5), 0], 'wood', { tilt: Math.PI / 2 })
      ])),
      ...gables(w, d, eaves, h - eaves, 'wood'),
      ...gableRoof(w, d, eaves, h - eaves, condition === 'cuidada' ? 'thatch' : 'deadWood', ruined),
      ...door(0.58, 1.15, d),
      ...pane(w * 0.3, eaves * 0.62, d, condition !== 'cuidada'),
      ...range(5).map(index => rock([0.3, 0.3, 0.3], [-w / 2 - 0.02, 0.1 + index * h * 0.17, -d * 0.2], 'rock')),
      ...decay(w, h, d, condition, 'leaves')
    ];
  }, { occludes: true, variants })
};
