import { artResources } from '../cazal-pilot/resources.mjs';
import { catalog } from '../catalog/index.mjs';
import { interiorDetails } from './details.mjs';
import { floorFinish, interiorProfile } from './layout.mjs';
import { interiorGround, interiorMaterials } from './surfaces.mjs';

const finishes = {
  wood: 'wood', darkWood: 'wood', deadWood: 'wood', paper: 'paper', cloth: 'textile',
  leaves: 'textile', copper: 'metal', iron: 'metal', tin: 'metal', brass: 'metal',
  rust: 'metal', paint: 'metal', stone: 'concrete', darkStone: 'concrete', concrete: 'concrete',
  pavement: 'tile', plaster: 'plaster', brick: 'brick'
};

export function interiorPresentation(map, { document = globalThis.document, tactical = false } = {}) {
  const profile = interiorProfile(map.id);
  if (!profile) return null;
  const { own, dispose } = artResources();
  const finish = interiorMaterials(document, own);
  const details = interiorDetails(map.id, profile, finish, own, tactical);
  const preserveSceneLighting = map.id === 'interior' || map.id === 'fundicion-cazal';
  return {
    lighting: {
      sky: '#000000', sun: profile.sun, sunPosition: [-5, 10, -3], sunIntensity: 1.85,
      ambient: profile.ambient, ambientIntensity: 1.35, groundColor: '#7c5c54',
      ...(preserveSceneLighting && { ...map.lighting, sky: '#000000' })
    },
    ground(root, cells) {
      interiorGround(root, cells, map.id, profile, finish, own);
    },
    decorate(object, group) {
      const { type } = object;
      const entry = catalog[type];
      if (!entry?.parts) return;
      const parts = entry.parts(object.size ?? entry.size, object.options);
      parts.forEach(({ material: slot }, index) => {
        const mesh = group.children[index];
        let kind = finishes[slot];
        let color = mesh.material.color.getHex();
        if ((type === 'wall' || type === 'muro') && slot !== 'glass') {
          [kind, color] = index === 0 || slot !== 'darkWood'
            ? profile.wall : [profile.industrial ? 'metal' : 'wood', profile.trim];
        } else if (type === 'rug') {
          if (index !== 0) {
            mesh.visible = false;
            return;
          }
          [kind, color] = ['rug', profile.cloth];
        } else if (type === 'suelo') {
          [kind, color] = floorFinish(map.id, profile, object);
        } else if (type === 'door' && slot !== 'brass') {
          [kind, color] = [profile.industrial ? 'metal' : 'wood', profile.trim];
        } else if (type === 'chair' && slot === 'cloth') {
          color = profile.cloth;
        }
        if (!kind) return;
        const [solid, faded] = finish(kind, color, mesh.material);
        mesh.material = mesh.userData.solidMaterial = solid;
        mesh.userData.fadedMaterial = faded;
      });
      return details.decorate(object, group);
    },
    dress() {},
    update(_dt, level) {
      details.update(level);
    },
    dispose
  };
}
