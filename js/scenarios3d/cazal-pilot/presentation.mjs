import { buildStreetGround } from './ground.mjs';
import { createFacades } from './facades.mjs';
import { artResources, isCazalStreet } from './resources.mjs';
import { dressStreet } from './street-dressing.mjs';
import { buildWater } from './water.mjs';
import { dryGround, waterZones } from './water-layout.mjs';
import { buildMetropolisBackdrop } from '../metropolis-backdrop.mjs';

const lighting = {
  sky: '#382824', ambient: '#dac4aa', groundColor: '#565363', ambientIntensity: 1.08,
  sun: '#ff9b50', sunIntensity: 1.8, sunPosition: [12, 8, -17], sunShadows: false
};
const atmosphere = { fogColor: '#382824', fogNear: 34, fogFar: 59 };
const streets = [
  { side: 'west', at: 0, span: 4.4 },
  { side: 'east', at: 0, span: 4.4 },
  { side: 'west', at: -8.5, span: 2.4, reserved: true },
  { side: 'north', at: -4, span: 3.4 },
  { side: 'south', at: -8.5, span: 3.4 }
];

export function cazalPresentation(map, { board } = {}) {
  if (!isCazalStreet(map)) return null;
  const { own, dispose } = artResources();
  const facades = createFacades(map, own);
  const water = waterZones(map);
  const pools = water.filter(zone => !zone.canal);
  return {
    lighting,
    atmosphere,
    decorate(object, group) {
      if (object.type === 'water_pool') group.visible = false;
      else facades(object, group);
    },
    ground(root, cells) {
      buildStreetGround(root, dryGround(cells, pools), own);
      buildWater(root, water, own);
    },
    dress(root) {
      buildMetropolisBackdrop(root, map.size, { seed: 8105, streets }, own);
      dressStreet(root, map, own, streets, board);
    },
    dispose
  };
}
