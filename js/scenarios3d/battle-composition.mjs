// Mapa que se dibuja en combate: decorado fuera de las casillas y una pieza por cada obstáculo del motor.
import { cellToWorld, combatDecor, regionOf } from './battle-region.mjs';
import { footprintOf, catalog } from './catalog/index.mjs';

// Techos y cubiertas taparían el tablero entero.
const OVERHEAD = new Set(['ceiling', 'roof', 'techo', 'techo_roca']);

function fitScale(entry, cell) {
  const own = footprintOf(entry, entry.size);
  const footprint = own.length ? own : [[0, 0, entry.size[0], entry.size[2]]];
  const span = Math.max(...footprint.map(([x, z, width, depth]) => 2 * Math.max(Math.abs(x) + width / 2,
    Math.abs(z) + depth / 2)));
  return Math.max(0.1, Math.min(1, 0.85 * cell / span, 1.3 * cell / entry.size[1]));
}

// Alfombras y parches se rebajan a ras de suelo para no tapar casillas, rejilla ni aros.
function sink(object) {
  const entry = catalog[object.type];
  if (!entry?.parts || object.y) return object;
  const size = object.size ?? entry.size;
  if ((object.solid ?? entry.solid) && footprintOf(entry, size, object.options).length) return object;
  const top = Math.max(...entry.parts(size, object.options).map(part => part.at[1] + part.size[1] / 2));
  return top > 0.1 ? object : { ...object, y: 0.008 - top * (object.scale ?? 1) };
}

// «walls» son casillas del motor; la geometría nunca añade ni quita ninguna.
export function composeBattle(map, walls, { preserveElevation = [] } = {}) {
  const region = regionOf(map);
  const declared = new Map((map.combat.obstacles ?? []).map(item => [`${item.column},${item.row}`, item.kind]));
  const { objects: visible, covered } = combatDecor(map, walls);
  const decor = visible.filter(object => !OVERHEAD.has(object.type));
  const objects = decor.map(object => preserveElevation.includes(object.type) ? object : sink(object));
  const tiles = new Map();
  for (const { x, y } of walls) {
    const key = `${x},${y}`;
    if (covered.has(key)) continue;
    const type = declared.get(key) ?? map.combat.obstacleKind;
    if (!type) continue;
    const centre = cellToWorld(region, x, y);
    tiles.set(objects.length, key);
    objects.push({
      id: `obstaculo-${x}-${y}`, type, x: centre.x, z: centre.z,
      scale: fitScale(catalog[type], region.cell), occludes: false
    });
  }
  return { map: { ...map, objects }, tiles, covered };
}
