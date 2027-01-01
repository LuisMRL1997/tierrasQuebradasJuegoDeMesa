import { buildStreetGround } from './ground.mjs';
import { createFacades } from './facades.mjs';
import { artResources, isCazalStreet } from './resources.mjs';
import { dressStreet } from './street-dressing.mjs';
import { buildWater } from './water.mjs';
import { dryGround, waterZones } from './water-layout.mjs';

const lighting = {
  sky: '#382824', ambient: '#dac4aa', groundColor: '#565363', ambientIntensity: 1.08,
  sun: '#ff9b50', sunIntensity: 1.8, sunPosition: [12, 8, -17], sunShadows: false
};
const atmosphere = { fogColor: '#382824', fogNear: 34, fogFar: 59 };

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
      if (object.type === 'brazier') {
        group.visible = false;
        if (group.userData.light) group.userData.light.visible = false;
      } else if (object.type === 'water_pool') group.visible = false;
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
