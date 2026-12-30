// Región de batalla dentro de un mapa: conversión entre coordenadas continuas y casillas, y contrato
// para combatir sobre el mismo escenario que se explora. Puro y determinista.
import { colliders, createWalker, hits, objectBox, terrainAt } from './collision.mjs';
import { footprintOf } from './catalog/index.mjs';

export const ENGINE_BOARD = Object.freeze({ columns: 10, rows: 10 });

export const regionOf = map => (map.combat ? { cell: 1, ...map.combat.region } : null);

// Centro de la casilla en coordenadas del mapa.
export const cellToWorld = (region, column, row) => ({
  x: region.x + (column + 0.5) * region.cell, z: region.z + (row + 0.5) * region.cell
});

// Cada casilla incluye su borde inicial y excluye el final; el borde exterior pertenece a la última.
export function worldToCell(region, x, z) {
  const axis = (value, origin, count) => {
    const offset = Math.round((value - origin) / region.cell * 1e6) / 1e6;
    return offset < 0 || offset > count ? null : Math.min(count - 1, Math.floor(offset));
  };
  const column = axis(x, region.x, region.columns);
  const row = axis(z, region.z, region.rows);
  return column === null || row === null ? null : { column, row };
}

// ¿Pisa el objeto sólido alguna casilla? El margen ignora los contactos justo en el borde.
function invadesRegion(map, region, object) {
  const { entry, angle } = objectBox(map, object);
  if (!(object.solid ?? entry.solid ?? true) || (object.y ?? 0) >= 1.1) return false;
  const scale = object.scale ?? 1;
  const halfW = region.columns * region.cell / 2;
  const halfD = region.rows * region.cell / 2;
  const centre = { x: region.x + halfW, z: region.z + halfD };
  return footprintOf(entry, object.size ?? entry.size, object.options).some(([localX, localZ, width, depth]) => {
    const x = object.x + (Math.cos(angle) * localX + Math.sin(angle) * localZ) * scale;
    const z = object.z + (-Math.sin(angle) * localX + Math.cos(angle) * localZ) * scale;
    const cos = Math.abs(Math.cos(angle));
    const sin = Math.abs(Math.sin(angle));
    const reachX = (cos * width + sin * depth) * scale / 2;
    const reachZ = (sin * width + cos * depth) * scale / 2;
    return Math.abs(x - centre.x) < halfW + reachX - 0.01 && Math.abs(z - centre.z) < halfD + reachZ - 0.01;
  });
}

// Casillas («x,y») cuyo centro pisa el objeto.
function coveredCells(map, region, object) {
  const boxes = colliders({ ...map, objects: [{ ...object, solid: true }], colliders: [], npcs: [] });
  const cells = [];
  for (let row = 0; row < region.rows; row++) {
    for (let column = 0; column < region.columns; column++) {
      const { x, z } = cellToWorld(region, column, row);
      if (boxes.some(box => hits(box, x, z, 0.2))) cells.push(`${column},${row}`);
    }
  }
  return cells;
}

// Decorado que se puede dibujar en combate: nada sólido sobre casillas, porque solo el motor bloquea.
// Con «keepScenery» se conserva lo que no tapa el centro de ninguna casilla libre para el motor.
export function combatDecor(map, walls = engineObstacles(map).map(([x, y]) => ({ x, y }))) {
  const region = regionOf(map);
  const invading = region ? map.objects.filter(object => invadesRegion(map, region, object)) : [];
  const blocked = new Set(walls.map(({ x, y }) => `${x},${y}`));
  const covered = new Set();
  const kept = map.combat?.keepScenery ? invading.filter(object => {
    const cells = coveredCells(map, region, object);
    if (!cells.every(cell => blocked.has(cell))) return false;
    cells.forEach(cell => covered.add(cell));
    return true;
  }) : [];
  const omitted = invading.filter(object => !kept.includes(object));
  return { objects: map.objects.filter(object => !omitted.includes(object)), omitted, covered };
}

// Obstáculos declarados, en coordenadas del motor. Nunca se deducen de la geometría.
export const engineObstacles = map => (map.combat?.obstacles ?? []).map(({ column, row }) => [column, row]);

export function combatIssues(map) {
  const region = regionOf(map);
  if (!region) return ['El mapa no define una región de batalla.'];
  const issues = [];
  if (region.columns !== ENGINE_BOARD.columns || region.rows !== ENGINE_BOARD.rows) {
    issues.push('El motor actual solo admite regiones de 10 × 10 casillas.');
  }
  for (const object of combatDecor(map).omitted) {
    issues.push(`«${object.id}» es sólido y pisa la región: no se dibuja en combate.`);
  }
  const uneven = [];
  for (let row = 0; row < region.rows; row++) {
    for (let column = 0; column < region.columns; column++) {
      const { x, z } = cellToWorld(region, column, row);
      const ground = terrainAt(map, x, z);
      if (ground.elevation !== 0 || ground.type === 'water') uneven.push(`${column},${row}`);
    }
  }
  if (uneven.length) issues.push(`La región debe ser llana y sin agua (casillas ${uneven.slice(0, 5).join(' · ')}).`);
  const blocked = new Set(engineObstacles(map).map(String));
  for (const spawn of map.combat.spawns ?? []) {
    if (blocked.has(`${spawn.column},${spawn.row}`)) issues.push(`La aparición «${spawn.id}» está sobre un obstáculo.`);
  }
  return issues;
}

// Contrato de una batalla sobre el mapa explorado: asigna a cada participante la casilla libre más
// cercana, en el orden recibido, y conserva la posición continua a la que volverá después.
export function describeBattle(map, participants) {
  const region = regionOf(map);
  if (!region) throw new Error('El mapa no define una región de batalla.');
  const taken = new Set(engineObstacles(map).map(String));
  const walker = createWalker(map);
  const placed = participants.map(({ ref, x, z }) => {
    const free = [];
    for (let row = 0; row < region.rows; row++) {
      for (let column = 0; column < region.columns; column++) {
        const centre = cellToWorld(region, column, row);
        if (taken.has(`${column},${row}`) || !walker.free(centre.x, centre.z, undefined, 0.2)) continue;
        free.push({ column, row, distance: Math.hypot(centre.x - x, centre.z - z) });
      }
    }
    const best = free.sort((a, b) => a.distance - b.distance || a.row - b.row || a.column - b.column)[0];
    if (!best) throw new Error(`No queda casilla libre para «${ref}».`);
    taken.add(`${best.column},${best.row}`);
    return { ref, cell: { column: best.column, row: best.row }, returnTo: { x, z } };
  });
  return {
    version: 1, map: map.id, region, obstacles: engineObstacles(map),
    spawns: structuredClone(map.combat.spawns ?? []), participants: placed,
    ...(map.combat.encounter && { encounter: map.combat.encounter })
  };
}

// Un mapa puede reservar varias regiones; esta lo devuelve con la elegida como región de batalla.
export function withRegion(map, id) {
  if (!id) return map;
  const entry = map.combatRegions.find(item => item.id === id);
  if (!entry) throw new Error(`El mapa no tiene la región de batalla «${id}».`);
  const { id: _, name, ...combat } = entry;
  return { ...map, combat };
}

export function withVariant(map, name) {
  const variant = map.combat?.variants?.[name];
  if (!variant) return map;
  return {
    ...map,
    lighting: { ...map.lighting, ...variant.lighting },
    atmosphere: { ...map.atmosphere, ...variant.atmosphere }
  };
}

// Traslada el mapa al tablero del motor, donde la casilla x,y tiene su centro en (x, 0, y).
export function boardTransform(region) {
  const first = cellToWorld(region, 0, 0);
  const scale = 1 / region.cell;
  return {
    scale,
    position: [-first.x * scale, 0, -first.z * scale],
    toMap: (x, y, z) => [x * region.cell + first.x, y * region.cell, z * region.cell + first.z]
  };
}
