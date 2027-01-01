// Sorteo ponderado sobre una tabla de botín, con el azar que aporte quien llama.
import { LOOT_TABLES } from '../data/loot-tables.mjs';

export function rollLoot(tableId, random, tables = LOOT_TABLES) {
  const table = tables[tableId];
  if (!table) throw new Error('Tabla de botín desconocida.');
  let ticket = random() * table.entries.reduce((total, entry) => total + entry.weight, 0);
  const entry = table.entries.find(candidate => (ticket -= candidate.weight) < 0) ?? table.entries.at(-1);
  if (entry.category !== 'coins') return { category: entry.category, key: entry.key };
  return { category: 'coins', amount: entry.min + Math.floor(random() * (entry.max - entry.min + 1)) };
}
