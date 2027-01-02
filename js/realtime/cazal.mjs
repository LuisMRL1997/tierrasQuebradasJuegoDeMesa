import { createWalker } from '../scenarios3d/collision.mjs';
import { COMBAT_BARKS } from '../data/combat-barks.mjs';
import { renderBark } from '../combat/combat-barks.mjs';

const rivals = [
  ['rat-a', 'rat', 'rata_parda', -1, 3],
  ['rat-b', 'rat', 'rata_negra', 0.2, 3.4],
  ['serpent', 'serpent', 'serpiente_verde', 3, 4],
  ['cutpurse', 'knifer', 'cuchillera', 5, 7, 'female'],
  ['alley-a', 'thug', 'vagabundo_cazal', -5, 22, 'male'],
  ['alley-b', 'knifer', 'cuchillera', -3.7, 22],
  ['burglar', 'burglar', 'alveric', -20, -18, 'male'],
  ['dump', 'rat', 'rata_parda', 26, 22]
];

export function cazalCombatants(map, cls = 'arcanista') {
  const walker = createWalker(map);
  return rivals.flatMap(([id, kind, model, x, z, gender]) => {
    const point = walker.nearestFree(x, z);
    const bark = COMBAT_BARKS[kind]?.[cls]?.[0];
    const line = bark && renderBark(bark, cls, 'male', gender);
    return point ? [{ id, kind, model, line, ...point }] : [];
  });
}
