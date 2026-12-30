import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { catalog, footprintOf } from '../../js/scenarios3d/catalog/index.mjs';
import { createWalker, terrainAt } from '../../js/scenarios3d/collision.mjs';
import { loadMap, mapsFor, validateRegistry } from '../../js/scenarios3d/registry.mjs';
import { materials } from '../../js/scenarios3d/materials.mjs';
import { parseMap, serializeMap } from '../../js/scenarios3d/schema.mjs';

const source = file => readFileSync(new URL(`../../assets/scenarios/${file}`, import.meta.url), 'utf8');
const registry = validateRegistry(JSON.parse(source('registry.json')));
const explorable = mapsFor(registry, 'exploration').map(([id]) => id);
const read = id => parseMap(readFileSync(new URL(`../../assets/scenarios/${id}.json`, import.meta.url), 'utf8'));

// Inundación por una rejilla de 0,2 desde un punto de aparición, con el radio del jugador.
function reachable(map, spawn) {
  const walker = createWalker(map);
  const seen = new Set();
  const points = [];
  const queue = [[Math.round(spawn.x * 5), Math.round(spawn.z * 5)]];
  while (queue.length) {
    const [column, row] = queue.pop();
    const key = `${column},${row}`;
    if (seen.has(key) || !walker.free(column / 5, row / 5)) continue;
    seen.add(key);
    points.push({ x: column / 5, z: row / 5 });
    queue.push([column + 1, row], [column - 1, row], [column, row + 1], [column, row - 1]);
  }
  return points;
}

test('todos los recursos del catálogo generan piezas con materiales conocidos', () => {
  for (const [id, entry] of Object.entries(catalog)) {
    const parts = entry.parts(entry.size);
    assert.ok(parts.length, id);
    for (const part of parts) {
      assert.ok(Object.hasOwn(materials, part.material), `${id}: ${part.material}`);
      assert.ok([...part.size, ...part.at].every(Number.isFinite), id);
    }
    assert.ok(footprintOf(entry, entry.size).every(rect => rect.length === 4 && rect.every(Number.isFinite)), id);
  }
});

for (const id of explorable) {
  test(`${id}: ida y vuelta JSON, apariciones libres y todo alcanzable`, () => {
    const map = read(id);
    assert.equal(map.id, id);
    assert.deepEqual(parseMap(serializeMap(map)), map);
    const walker = createWalker(map);
    for (const spawn of map.spawns) {
      assert.ok(walker.free(spawn.x, spawn.z), spawn.id);
      const points = reachable(map, spawn);
      for (const trigger of [...map.interactions, ...map.transitions]) {
        assert.ok(points.some(point => Math.hypot(point.x - trigger.x, point.z - trigger.z) <= trigger.radius),
          `${trigger.id} desde ${spawn.id}`);
      }
    }
  });

  test(`${id}: las transiciones apuntan a mapas y apariciones existentes`, () => {
    for (const door of read(id).transitions.filter(item => item.target)) {
      assert.ok(explorable.includes(door.target), door.id);
      assert.ok(read(door.target).spawns.some(spawn => spawn.id === door.spawn), door.id);
    }
  });
}

test('las zonas elevadas solo se alcanzan por desniveles suaves', () => {
  const map = parseMap(JSON.stringify({
    version: 1, id: 'alto', name: 'Alto', size: { width: 10, depth: 10 }, spawns: [{ id: 'a', x: -3, z: 0 }],
    terrain: [{ type: 'stone', x: 2, z: 0, width: 4, depth: 10, elevation: 1 }]
  }));
  const end = createWalker(map).move({ x: -3, z: 0 }, 6, 0);
  assert.ok(end.x < 0);
  assert.equal(end.y, 0);
  assert.equal(terrainAt(map, 2, 0).elevation, 1);
});

test('loadMap solo pide mapas registrados y valida la respuesta', async () => {
  const requests = [];
  const fetcher = async url => {
    requests.push(String(url));
    const file = String(url).endsWith('registry.json') ? 'registry.json' : 'cazal-streets.json';
    return { ok: true, text: async () => source(file) };
  };
  assert.equal((await loadMap('cazal-streets', fetcher)).id, 'cazal-streets');
  await assert.rejects(loadMap('otro', fetcher), /no está disponible/);
  assert.equal(requests.filter(url => !url.endsWith('registry.json')).length, 1);
});
