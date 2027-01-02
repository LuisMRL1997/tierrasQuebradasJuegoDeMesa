import { artResources } from '../cazal-pilot/resources.mjs';
import { dressCave } from './dressing.mjs';
import { caveFormations } from './formations.mjs';
import { caveGround, caveMaterials, cavePool } from './surfaces.mjs';

const lighting = {
  sky: '#000000', ambient: '#a8becd', groundColor: '#454044', ambientIntensity: 1.37,
  sun: '#c4d9ed', sunIntensity: 0.87, sunPosition: [5, 9, 4], sunShadows: false
};
const atmosphere = { fogColor: '#090e12', fogNear: 38, fogFar: 57 };

export function cavePresentation(map, { tactical = false } = {}) {
  if (map.id !== 'cazal-rat-caves') return null;
  const { own, dispose } = artResources();
  const finish = caveMaterials(own);
  const formations = caveFormations(finish, own);
  let animate;
  return {
    lighting,
    atmosphere,
    ground(root, cells) {
      caveGround(root, cells, finish('floor')[0], own, map.size.width / 2, map.size.depth / 2).name = 'cave-ground';
    },
    decorate(object, group) {
      if (object.type === 'charco') {
        group.clear();
        // La arena escala el mapa por el inverso del tamaño de casilla.
        const height = tactical ? 0.008 * (map.combat.region.cell ?? 1) / (object.scale ?? 1) : undefined;
        cavePool(group, object.size, finish('water')[0], own, height).name = 'cave-pool';
        return;
      }
      return formations(object, group);
    },
    dress(root) {
      animate = dressCave(root, map.objects, own, tactical);
    },
    update(dt, level) {
      animate?.(dt, level);
    },
    dispose
  };
}
