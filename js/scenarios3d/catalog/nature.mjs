import { box, cone, cylinder, range, resource, rock } from './parts.mjs';

const category = 'Naturaleza';
const ground = (label, material, height = 0.05) => resource(label, category, [1, height, 1],
  ([w, h, d]) => [box([w, h, d], [0, h / 2, 0], material)], { solid: false });
const tuft = (count, spread, build) => range(count).map(index => {
  const angle = index * 2.4;
  const radius = spread * Math.sqrt((index + 0.5) / count);
  return build(Math.cos(angle) * radius, Math.sin(angle) * radius);
});

export const nature = {
  tree: resource('Árbol', category, [1.4, 2.6, 1.4], ([w, h]) => [
    cylinder([0.26, h * 0.4, 0.26], [0, h * 0.2, 0], 'darkWood'),
    cone([w, h * 0.45, w], [0, h * 0.55, 0], 'leaves'),
    cone([w * 0.75, h * 0.4, w * 0.75], [0, h * 0.8, 0], 'leaves')
  ], { occludes: true, footprint: () => [[0, 0, 0.3, 0.3]] }),
  bush: resource('Arbusto', category, [0.8, 0.5, 0.8], ([w, h, d]) => tuft(4, w * 0.25, (x, z) =>
    rock([w * 0.55, h, d * 0.55], [x, h * 0.4, z * d / w], 'leaves'))),
  grass_tuft: resource('Hierba', category, [0.8, 0.2, 0.8], ([w, h]) => tuft(12, w / 2, (x, z) =>
    cone([0.07, h, 0.07], [x, h / 2, z], 'grass')), { solid: false }),
  boulder: resource('Roca', category, [0.9, 0.7, 0.8], ([w, h, d]) => [
    rock([w, h, d], [0, h * 0.4, 0], 'rock'),
    rock([w * 0.45, h * 0.45, d * 0.45], [w * 0.35, h * 0.18, d * 0.28], 'rock')
  ]),
  flowers: resource('Flores', category, [0.7, 0.22, 0.7], ([w, h]) => tuft(8, w / 2, (x, z) => [
    cylinder([0.02, h, 0.02], [x, h / 2, z], 'grass'),
    rock([0.09, 0.07, 0.09], [x, h, z], 'flower')
  ]).flat(), { solid: false }),
  dirt_patch: ground('Tierra', 'dirt'),
  sand_patch: ground('Arena', 'sand'),
  water_pool: resource('Agua', category, [2, 0.06, 2], ([w, h, d]) => [box([w, h, d], [0, h / 2, 0], 'water')])
};
