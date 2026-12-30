// Mapa que se dibuja en combate: decorado fuera de las casillas y una pieza por cada obstáculo del motor.
import { cellToWorld, combatDecor, regionOf } from './battle-region.mjs';
import { footprintOf, catalog } from './catalog/index.mjs';

// Techos y cubiertas taparían el tablero entero.
const OVERHEAD = new Set(['ceiling', 'roof']);

function fitScale(entry, cell) {
  const footprint = footprintOf(entry, entry.size);
  const span = Math.max(...footprint.map(([x, z, width, depth]) => 2 * Math.max(Math.abs(x) + width / 2,
    Math.abs(z) + depth / 2)));
  return Math.max(0.1, Math.min(1, 0.85 * cell / span, 1.3 * cell / entry.size[1]));
}

// «walls» son casillas del motor; la geometría nunca añade ni quita ninguna.
export function composeBattle(map, walls) {
  const region = regionOf(map);
  const declared = new Map((map.combat.obstacles ?? []).map(item => [`${item.column},${item.row}`, item.kind]));
  const decor = combatDecor(map).objects.filter(object => !OVERHEAD.has(object.type));
  const objects = [...decor];
  const tiles = new Map();
  for (const { x, y } of walls) {
    const key = `${x},${y}`;
    const type = declared.get(key) ?? map.combat.obstacleKind;
    if (!type) continue;
    const centre = cellToWorld(region, x, y);
    tiles.set(objects.length, key);
    objects.push({
      id: `obstaculo-${x}-${y}`, type, x: centre.x, z: centre.z,
      scale: fitScale(catalog[type], region.cell), occludes: false
    });
  }
  return { map: { ...map, objects }, tiles };
}
