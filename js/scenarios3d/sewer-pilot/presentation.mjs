import { artResources } from '../cazal-pilot/resources.mjs';
import { sewerArchitecture } from './architecture.mjs';
import { sewerEffects } from './effects.mjs';
import { isSewer, sewerAtmosphere, sewerWater } from './layout.mjs';
import { dressWater, sewerGround, sewerMaterials } from './surfaces.mjs';

const lighting = {
  sky: '#11201a', ambient: '#c7c9aa', groundColor: '#4f6a4b', ambientIntensity: 1.8,
  sun: '#e7ceab', sunIntensity: 0.81, sunPosition: [-4, 9, -6], sunShadows: false
};

export function sewerPresentation(map) {
  if (!isSewer(map)) return null;
  const { own, dispose } = artResources();
  const water = sewerWater(map);
  const materials = sewerMaterials(own);
  let update;
  return {
    lighting,
    atmosphere: sewerAtmosphere,
    decorate: sewerArchitecture(map, materials, own),
    ground(root, cells) {
      sewerGround(root, cells, water, materials.concrete, own);
    },
    dress(root) {
      dressWater(root, water, materials, own);
      update = sewerEffects(root, water, own);
    },
    update(dt, level, camera) {
      update?.(dt, level, camera);
    },
    dispose
  };
}
