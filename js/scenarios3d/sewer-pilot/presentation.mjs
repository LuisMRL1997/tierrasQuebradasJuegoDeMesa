import { artResources } from '../cazal-pilot/resources.mjs';
import { sewerArchitecture } from './architecture.mjs';
import { sewerEffects } from './effects.mjs';
import { footprintBox, sewerFloor } from './footprint.mjs';
import { channelCutouts, isSewer, sewerAtmosphere, sewerGrates, sewerWater } from './layout.mjs';
import { dressGrates, dressWater, sewerGround, sewerMaterials } from './surfaces.mjs';

const lighting = {
  sky: '#000000', ambient: '#c7c9aa', groundColor: '#4f6a4b', ambientIntensity: 1.8,
  sun: '#e7ceab', sunIntensity: 0.81, sunPosition: [-4, 9, -6], sunShadows: false
};

export function sewerPresentation(map, { board } = {}) {
  if (!isSewer(map)) return null;
  const { own, dispose } = artResources();
  const water = sewerWater(map);
  const grates = sewerGrates(map);
  const materials = sewerMaterials(own);
  let update;
  return {
    lighting,
    atmosphere: sewerAtmosphere,
    decorate: sewerArchitecture(map, materials, own, board),
    ground(root, cells) {
      const floor = sewerFloor(map, cells);
      const cutouts = [...channelCutouts(water), ...grates.map(footprintBox)];
      sewerGround(root, floor.filter(cell => !cell.exterior), cutouts, materials.concrete, own);
      const exterior = floor.filter(cell => cell.exterior);
      if (exterior.length) {
        const darkConcrete = own(materials.concrete.clone());
        darkConcrete.color.set('#535853');
        sewerGround(root, exterior, cutouts, darkConcrete, own).name = 'sewer-exterior-floor';
      }
    },
    dress(root) {
      dressWater(root, water, materials, own);
      dressGrates(root, grates, materials, own);
      if (!board) update = sewerEffects(root, water, own);
    },
    update(dt, level, camera) {
      update?.(dt, level, camera);
    },
    dispose
  };
}
