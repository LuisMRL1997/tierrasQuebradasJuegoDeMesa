import { createSceneRandom } from '../random.mjs';

export function curbLayout() {
  const random = createSceneRandom(973);
  const curb = [];
  const weeds = [];
  for (const z of [-2.1, 2.3]) {
    for (let left = -11.9; left < 11.8;) {
      const length = Math.min(11.95 - left, 0.37 + random() * 0.46);
      const x = left + length / 2;
      const shade = 0.74 + random() * 0.26;
      curb.push({ x, z, length, shade });
      if (x > -11 && random() < 0.31) {
        const count = 2 + Math.floor(random() * 5);
        for (let i = 0; i < count; i++) {
          weeds.push({ x: x + (random() - 0.5) * 0.25, z: z + (random() - 0.5) * 0.14,
            height: 0.035 + random() * 0.105, tilt: (random() - 0.5) * 0.9, angle: random() * 6.28 });
        }
      }
      left += length + 0.013;
    }
  }
  return { curb, weeds };
}

// Rincones del tramo central, fuera del eje de la calle y de las entradas.
export const streetPosts = [[-9.6, -1.98], [-9.27, -2.0], [4.1, -2.0], [4.6, -2.0], [7.8, 2.38], [10.29, 2.37]];
export const streetGrates = [[-7.3, -1.94], [1.75, -1.94], [3.4, 2.14], [9.8, 2.16]];
export const streetFires = [
  { x: -8.4, z: 2.85, barrel: true },
  { x: -3.25, z: -2.63, barrel: true },
  { x: 1.7, z: -2.82, barrel: false },
  { x: 6.65, z: 2.75, barrel: true },
  { x: 9.7, z: -2.71, barrel: false }
];
export const wallNooks = [
  { x: -8.85, z: -3.22, kind: 'freight' },
  { x: -3.75, z: -3.19, kind: 'bench' },
  { x: 7.38, z: -3.20, kind: 'freight' },
  { x: -4.08, z: 4.29, kind: 'fence' }
];
