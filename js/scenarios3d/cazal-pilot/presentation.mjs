import { buildStreetGround } from './ground.mjs';
import { createFacades } from './facades.mjs';
import { artResources, isCazalStreet } from './resources.mjs';
import { dressStreet } from './street-dressing.mjs';
import { buildWater } from './water.mjs';
import { dryGround, waterZones } from './water-layout.mjs';

const lighting = {
  sky: '#504d46', ambient: '#c8c2b3', groundColor: '#6a605c', ambientIntensity: 1.85,
  sun: '#a8a7a0', sunIntensity: 0.28, sunShadows: false
};
const atmosphere = { fogColor: '#504d46', fogNear: 32, fogFar: 56 };

export function cazalPresentation(map) {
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
    dress: root => dressStreet(root, map, own),
    dispose
  };
}
