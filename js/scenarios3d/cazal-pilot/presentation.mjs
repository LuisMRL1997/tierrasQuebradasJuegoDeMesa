import * as THREE from 'three';
import { buildStreetGround } from './ground.mjs';
import { createFacades } from './facades.mjs';
import { artResources, isCazalStreet } from './resources.mjs';
import { dressStreet } from './street-dressing.mjs';

const lighting = {
  sky: '#504d46', ambient: '#c8c2b3', groundColor: '#6a605c', ambientIntensity: 1.85,
  sun: '#a8a7a0', sunIntensity: 0.28, sunShadows: false
};
const atmosphere = { fogColor: '#504d46', fogNear: 32, fogFar: 56, persistentFog: true };

export function cazalPresentation(map) {
  if (!isCazalStreet(map)) return null;
  const { own, dispose } = artResources();
  const facades = createFacades(own);
  const lanternGlass = own(new THREE.MeshStandardMaterial({ color: '#544940', roughness: 0.82 }));
  return {
    lighting,
    atmosphere,
    decorate(object, group) {
      facades(object, group);
      if (object.type !== 'street_lantern') return;
      group.userData.light?.removeFromParent();
      for (const mesh of group.children) {
        if (!mesh.material?.emissive?.getHex()) continue;
        mesh.material = lanternGlass;
        mesh.userData.solidMaterial = lanternGlass;
      }
    },
    ground: (root, cells) => buildStreetGround(root, cells, own),
    dress: root => dressStreet(root, map, own),
    dispose
  };
}
