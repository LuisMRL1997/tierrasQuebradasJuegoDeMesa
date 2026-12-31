// Copia un prefab de la biblioteca en un mapa y lo reescribe.
// Uso: node scripts/scenarios/place-prefab.mjs <mapa.json> <prefab> <x> <z> [giro]
import { readFile, writeFile } from 'node:fs/promises';
import { placePrefab, resolvePrefab, validatePrefabs } from '../../js/scenarios3d/prefabs.mjs';
import { parseMap, serializeMap } from '../../js/scenarios3d/schema.mjs';

const [file, id, x, z, rotation = 0] = process.argv.slice(2);
try {
  if (z === undefined) throw new Error('Uso: place-prefab.mjs <mapa.json> <prefab> <x> <z> [giro]');
  const library = validatePrefabs(JSON.parse(await readFile(new URL('../../assets/scenarios/prefabs.json', import.meta.url), 'utf8')));
  const map = parseMap(await readFile(file, 'utf8'));
  const placed = placePrefab(map, resolvePrefab(library.prefabs, id), { x: Number(x), z: Number(z), rotation: Number(rotation) });
  await writeFile(file, serializeMap(map));
  console.log(`${placed.length} piezas de «${id}» añadidas a ${file}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
