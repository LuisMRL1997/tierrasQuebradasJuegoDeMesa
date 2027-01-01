import { buildStreetGround } from './ground.mjs';
import { createFacades } from './facades.mjs';
import { artResources, isCazalStreet } from './resources.mjs';
import { dressStreet } from './street-dressing.mjs';

const lighting = {
  sky: '#222430', ambient: '#c1c4d7', groundColor: '#4b3840', ambientIntensity: 1.55,
  sun: '#b4c9ed', sunIntensity: 1.14
};

export function cazalPresentation(map) {
  if (!isCazalStreet(map)) return null;
  const { own, dispose } = artResources();
  return {
    lighting,
    decorate: createFacades(own),
    ground: (root, cells) => buildStreetGround(root, cells, own),
    dress: root => dressStreet(root, map, own),
    dispose
  };
}
