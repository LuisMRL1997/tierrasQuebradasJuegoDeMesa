// La provocación de Intervención existe únicamente durante la actuación del atacante.
// Una clave por unidad evita persistir datos transitorios o compartirlos entre sesiones.
const activeTurns = new WeakMap();

export function beginEnemyTargeting(enemy) {
  activeTurns.set(enemy, null);
}

export function endEnemyTargeting(enemy) {
  activeTurns.delete(enemy);
}

export function provokeInterceptedEnemy(enemy, protector) {
  if (!enemy || !activeTurns.has(enemy) || activeTurns.get(enemy)) return false;
  activeTurns.set(enemy, protector);
  return true;
}

export function interceptedTarget(enemy) {
  return activeTurns.get(enemy) ?? null;
}

// Si la distancia directa deja de mejorar, buscar un desvío hasta una casilla de ataque.
// Solo se elige entre las casillas alcanzables que ya validó el motor.
export function approachCell(enemy, target, cells, { distance, free, range }) {
  const current = distance(enemy, target);
  const closer = cells.filter(cell => distance(cell, target) < current)
    .sort((a, b) => distance(a, target) - distance(b, target))[0];
  if (closer) return closer;
  if (!free || !cells.length || current <= range) return null;
  const key = (x, y) => x + ',' + y;
  const distances = new Map();
  const queue = [];
  const open = (x, y) => x >= 0 && x < 10 && y >= 0 && y < 10 &&
    (x === enemy.x && y === enemy.y || free(x, y));
  for (let x = 0; x < 10; x++) {
    for (let y = 0; y < 10; y++) {
      if (open(x, y) && distance({ x, y }, target) <= range) {
        distances.set(key(x, y), 0);
        queue.push({ x, y, d: 0 });
      }
    }
  }
  for (const cell of queue) {
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const x = cell.x + dx, y = cell.y + dy, id = key(x, y);
        if (!open(x, y) || distances.has(id)) continue;
        distances.set(id, cell.d + 1);
        queue.push({ x, y, d: cell.d + 1 });
      }
    }
  }
  const origin = distances.get(key(enemy.x, enemy.y)) ?? Infinity;
  const cost = cell => distances.get(key(cell.x, cell.y)) ?? Infinity;
  return cells.filter(cell => cost(cell) < origin).sort((a, b) => cost(a) - cost(b) || distance(a, target) - distance(b, target))[0] ?? null;
}
