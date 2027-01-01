import * as THREE from 'three';
import { regionOf } from '../scenarios3d/battle-region.mjs';
import { cazalPresentation } from '../scenarios3d/cazal-pilot/presentation.mjs';
import { artResources } from '../scenarios3d/cazal-pilot/resources.mjs';
import { canvasTexture, industrialCanvas } from '../scenarios3d/cazal-pilot/industrial-textures.mjs';
import { sewerPresentation } from '../scenarios3d/sewer-pilot/presentation.mjs';
import { sewerGround } from '../scenarios3d/sewer-pilot/surfaces.mjs';

const interiors = new Map([
  ['cazal-warehouse', { floor: '#a0907d', wall: '#9a8c7d', sky: '#221c19', sun: '#ffd5a4' }],
  ['cazal-mafia-house', { floor: '#9e6949', wall: '#a28370', sky: '#241517', sun: '#ffb88e' }],
  ['alveric-office', { floor: '#b28a62', wall: '#b6a18a', sky: '#221820', sun: '#ffddb4' }]
]);

function interiorPresentation(map) {
  const palette = interiors.get(map.id);
  if (!palette) return null;
  const { own, dispose } = artResources();
  const finish = kind => {
    const texture = canvasTexture(industrialCanvas(document, kind), own);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    return texture;
  };
  const floor = own(new THREE.MeshStandardMaterial({
    color: palette.floor, map: finish('wood'), roughness: 0.87
  }));
  const masonry = finish('brick');
  const walls = new Map();
  return {
    lighting: { sky: palette.sky, sun: palette.sun, ambient: '#e0d2c1', groundColor: '#5f473e' },
    ground(root, cells) {
      sewerGround(root, cells, [], floor, own).name = 'interior-arena-floor';
    },
    decorate(object, group) {
      if (object.type !== 'wall' && object.type !== 'muro') return;
      group.traverse(mesh => {
        const solid = mesh.userData.solidMaterial;
        if (!solid) return;
        if (!walls.has(solid)) {
          const brick = own(solid.clone());
          brick.color.set(palette.wall);
          brick.map = masonry;
          const faded = own(brick.clone());
          faded.setValues({ transparent: true, opacity: 0.18, depthWrite: false });
          walls.set(solid, [brick, faded]);
        }
        const [brick, faded] = walls.get(solid);
        mesh.material = mesh.userData.solidMaterial = brick;
        mesh.userData.fadedMaterial = faded;
      });
    },
    dress() {},
    dispose
  };
}

export function arenaPresentation(map) {
  const board = regionOf(map);
  return cazalPresentation(map, { board }) ?? sewerPresentation(map, { board }) ?? interiorPresentation(map);
}
