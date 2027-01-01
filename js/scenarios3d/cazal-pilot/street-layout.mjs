import { createSceneRandom } from '../random.mjs';
import { hits, objectBox } from '../collision.mjs';

export function curbLayout(width = 24) {
  const random = createSceneRandom(973);
  const curb = [];
  const weeds = [];
  for (const z of [-2.1, 2.3]) {
    for (let left = -width / 2 + 0.1; left < width / 2 - 0.2;) {
      const length = Math.min(width / 2 - 0.05 - left, 0.37 + random() * 0.46);
      const x = left + length / 2;
      const shade = 0.74 + random() * 0.26;
      curb.push({ x, z, length, shade });
      if (x > -11 && random() < 0.31) {
        const count = 2 + Math.floor(random() * 5);
        for (let i = 0; i < count; i++) {
          weeds.push({ x: x + (random() - 0.5) * 0.25, z: z + Math.sign(z) * (0.12 + random() * 0.08),
            height: 0.035 + random() * 0.105, tilt: (random() - 0.5) * 0.9, angle: random() * 6.28 });
        }
      }
      left += length + 0.013;
    }
  }
  return { curb, weeds };
}

// Rincones del tramo central, fuera del eje de la calle y de las entradas.
export const streetPosts = [[-9.6, -1.98], [-9.27, -1.98], [4.1, -1.98], [4.6, -1.98], [7.8, 2.44], [10.29, 2.44]];
export const streetGrates = [[-29.8, -1.94], [-21, 2.17], [-7.3, -1.94], [1.75, -1.94], [3.4, 2.14],
  [9.8, 2.16], [20, -1.94], [26.5, 2.17]];
export const wallNooks = [
  { x: -1.65, z: 3.6, kind: 'bench' },
  { x: 11.95, z: 3.51, kind: 'freight' }
];

export function streetClearance(map) {
  const boxes = [
    ...map.objects.map(object => {
      const { size: [w, , d], angle } = objectBox(map, object);
      const margin = object.type === 'door' ? 0.36 : object.type === 'building' ? 0.13 : 0;
      return { x: object.x, z: object.z, halfW: w / 2 + margin, halfD: d / 2 + margin, angle };
    }),
    ...map.terrain.filter(zone => zone.type === 'water')
      .map(({ x, z, width, depth }) => ({ x, z, halfW: width / 2, halfD: depth / 2, angle: 0 }))
  ];
  return (x, z, radius) => !boxes.some(box => hits(box, x, z, radius));
}
