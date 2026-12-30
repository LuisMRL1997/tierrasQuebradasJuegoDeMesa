// Convierte las posiciones de exploración en casillas de inicio. Determinista: no usa azar.
import { cellToWorld, describeBattle, engineObstacles } from '../scenarios3d/battle-region.mjs';
import { createWalker } from '../scenarios3d/collision.mjs';

// Distancia mínima al desplegar: acercarse explorando no concede el primer golpe.
export const MIN_SEPARATION = 4;
export const ENGINE_ENEMY_CELLS = Object.freeze(
  Array.from({ length: 10 }, (_, i) => Object.freeze({ column: 8 - (i % 2), row: (1 + i * 2) % 10 })));

const steps = (a, b) => Math.abs(a.column - b.column) + Math.abs(a.row - b.row);

function openCells(map, region, taken) {
  const walker = createWalker(map);
  const cells = [];
  for (let row = 0; row < region.rows; row++) {
    for (let column = 0; column < region.columns; column++) {
      const { x, z } = cellToWorld(region, column, row);
      if (!taken.has(`${column},${row}`) && walker.free(x, z, undefined, 0.2)) cells.push({ column, row });
    }
  }
  return cells;
}

function enemyCells(map, region, count) {
  const taken = new Set(engineObstacles(map).map(String));
  const declared = (map.combat.spawns ?? []).filter(spawn => spawn.side === 'enemy');
  return Array.from({ length: count }, (_, i) => {
    const wanted = declared[i] ?? ENGINE_ENEMY_CELLS[i % ENGINE_ENEMY_CELLS.length];
    const best = openCells(map, region, taken).sort((a, b) => steps(a, wanted) - steps(b, wanted)
      || a.row - b.row || a.column - b.column)[0];
    if (!best) throw new Error('La región no tiene sitio para todos los enemigos.');
    taken.add(`${best.column},${best.row}`);
    return best;
  });
}

// participants: [{ ref, x, z }] en coordenadas del mapa.
export function planDeployment(map, participants, enemyCount) {
  if (!map.combat) throw new Error('El escenario no define una región de batalla.');
  const region = { cell: 1, ...map.combat.region };
  if (region.columns !== 10 || region.rows !== 10) throw new Error('El combate necesita una región de 10 × 10.');
  if (!participants.length) throw new Error('No hay participantes para el combate.');
  const enemies = enemyCells(map, region, enemyCount);
  const walls = engineObstacles(map);
  const near = openCells(map, region, new Set(walls.map(String)))
    .filter(cell => enemies.some(enemy => steps(cell, enemy) < MIN_SEPARATION));
  // Las casillas cercanas a un enemigo se tratan como ocupadas solo al elegir las del grupo.
  const guarded = {
    ...map,
    combat: {
      ...map.combat,
      obstacles: [...(map.combat.obstacles ?? []),
        ...near.filter(cell => !walls.some(([c, r]) => c === cell.column && r === cell.row))]
    }
  };
  const battle = describeBattle(guarded, participants);
  return { ...battle, obstacles: walls, enemies };
}
