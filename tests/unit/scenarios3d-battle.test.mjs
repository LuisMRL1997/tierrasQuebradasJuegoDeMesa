import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAPS } from '../../js/data/maps.mjs';
import { createBoardCamera } from '../../js/combat3d/board-camera.mjs';
import { composeBattle } from '../../js/scenarios3d/battle-composition.mjs';
import {
  boardTransform, cellToWorld, combatDecor, combatIssues, describeBattle, regionOf, withVariant, worldToCell
} from '../../js/scenarios3d/battle-region.mjs';
import { createMapDocument } from '../../js/scenarios3d/document.mjs';
import { loadRegistry, loadScenario, mapsFor, resolveScenario, validateRegistry } from '../../js/scenarios3d/registry.mjs';
import { parseMap, serializeMap, validateMap } from '../../js/scenarios3d/schema.mjs';

const fetcher = async url => ({ ok: true, text: async () => readFileSync(url, 'utf8') });
const base = extra => ({
  version: 1, id: 'prueba', name: 'Prueba', size: { width: 16, depth: 16 }, spawns: [{ id: 'inicio', x: 0, z: 0 }],
  combat: { region: { x: -5, z: -5, columns: 10, rows: 10 } }, ...extra
});

test('las casillas y las coordenadas continuas se convierten de forma determinista', () => {
  for (const cell of [1, 1.5]) {
    const region = { x: -3, z: 2, columns: 10, rows: 10, cell };
    for (let column = 0; column < 10; column++) {
      for (let row = 0; row < 10; row++) {
        const { x, z } = cellToWorld(region, column, row);
        assert.deepEqual(worldToCell(region, x, z), { column, row });
        const transform = boardTransform(region);
        assert.ok(Math.abs(x * transform.scale + transform.position[0] - column) < 1e-9);
        assert.ok(Math.abs(z * transform.scale + transform.position[2] - row) < 1e-9);
        assert.deepEqual(transform.toMap(column, 0, row), [x, 0, z]);
      }
    }
    assert.deepEqual(worldToCell(region, -3 + cell, 2), { column: 1, row: 0 });
    assert.deepEqual(worldToCell(region, -3 + 10 * cell, 2), { column: 9, row: 0 });
    assert.equal(worldToCell(region, -3.01, 2), null);
    assert.equal(worldToCell(region, 0, 2 + 10 * cell + 0.01), null);
  }
});

test('el decorado sólido no puede inventar obstáculos sobre las casillas', () => {
  const map = validateMap(base({ objects: [
    { id: 'dentro', type: 'crate', x: 0.5, z: 0.5 }, { id: 'fuera', type: 'crate', x: 7, z: 0 },
    { id: 'alfombra', type: 'rug', x: 0, z: 0 }
  ] }));
  assert.deepEqual(combatDecor(map).omitted.map(object => object.id), ['dentro']);
  assert.match(combatIssues(map).join(), /dentro/);
  const { map: composed, tiles } = composeBattle(map, []);
  assert.deepEqual(composed.objects.map(object => object.id), ['fuera', 'alfombra']);
  assert.equal(tiles.size, 0);
});

test('cada muro del motor recibe una pieza en su casilla y ninguna otra', () => {
  const map = validateMap(base({ combat: {
    region: { x: -5, z: -5, columns: 10, rows: 10 }, obstacleKind: 'crate',
    obstacles: [{ column: 2, row: 3, kind: 'barrel' }, { column: 9, row: 9, kind: 'boiler' }]
  } }));
  const { map: composed, tiles } = composeBattle(map, [{ x: 2, y: 3 }, { x: 4, y: 0 }]);
  assert.deepEqual([...tiles.values()], ['2,3', '4,0']);
  assert.deepEqual([...tiles.keys()].map(index => composed.objects[index].type), ['barrel', 'crate']);
  const first = composed.objects[0];
  assert.deepEqual(worldToCell(regionOf(map), first.x, first.z), { column: 2, row: 3 });
});

test('los datos tácticos no válidos se rechazan y las variantes solo cambian la ambientación', () => {
  const region = { x: -5, z: -5, columns: 10, rows: 10 };
  for (const combat of [
    { region: { ...region, x: 0 } }, { region: { ...region, columns: 9.5 } },
    { region, obstacles: [{ column: 10, row: 0, kind: 'crate' }] },
    { region, obstacles: [{ column: 1, row: 1, kind: 'crate' }, { column: 1, row: 1, kind: 'barrel' }] },
    { region, obstacleKind: 'inexistente' }, { region, regla: true },
    { region, spawns: [{ id: 'a', side: 'ally', column: 1, row: 1 }, { id: 'a', side: 'enemy', column: 2, row: 2 }] }
  ]) assert.throws(() => validateMap(base({ combat })));
  const map = validateMap(base({ combat: { region, variants: { bruma: { atmosphere: { effects: ['fog'] } } } } }));
  assert.deepEqual(parseMap(serializeMap(map)).combat, map.combat);
  assert.deepEqual(withVariant(map, 'bruma').atmosphere.effects, ['fog']);
  assert.equal(withVariant(map, 'otra'), map);
});

test('el contrato de batalla asigna casillas libres y conserva el regreso', () => {
  const map = validateMap(base({ combat: {
    region: { x: -5, z: -5, columns: 10, rows: 10 }, obstacles: [{ column: 5, row: 5, kind: 'crate' }]
  } }));
  const input = [{ ref: 'a', x: 0.4, z: 0.4 }, { ref: 'b', x: 0.4, z: 0.4 }, { ref: 'c', x: 7, z: 7 }];
  const battle = describeBattle(map, input);
  assert.deepEqual(battle, describeBattle(map, input));
  const cells = battle.participants.map(item => `${item.cell.column},${item.cell.row}`);
  assert.equal(new Set(cells).size, 3);
  assert.ok(!cells.includes('5,5'));
  assert.equal(cells[2], '9,9');
  assert.deepEqual(battle.participants.map(item => item.returnTo), input.map(({ x, z }) => ({ x, z })));
});

test('los escenarios registrados son coherentes y coinciden con los muros de su capítulo', async () => {
  const registry = await loadRegistry(fetcher);
  assert.equal(mapsFor(registry, 'combat').length, 6);
  for (const stage of MAPS.keys()) {
    const reference = resolveScenario(registry, 'auto', stage);
    const map = await loadScenario(registry, reference.scenario, fetcher);
    assert.deepEqual(combatIssues(map), [], reference.scenario);
    if (reference.variant) assert.ok(map.combat.variants[reference.variant]);
    // El capítulo V reutiliza el interior del III con otra ambientación.
    else {
      assert.deepEqual(map.combat.obstacles.map(item => `${item.column},${item.row}`), MAPS[stage].walls.map(String));
    }
  }
  assert.equal(resolveScenario(registry, 'generic', 0), null);
  assert.equal(resolveScenario(registry, 'auto', 0, 'desconocida'), null);
  assert.throws(() => validateRegistry({ version: 1, campaigns: { x: { encounters: { 0: { scenario: 'no' } } } } }));
  assert.throws(() => validateRegistry({
    version: 1, categories: { a: 'A' }, maps: { x: { label: 'X', file: '../x.json', category: 'a', modes: ['combat'] } }
  }), /file/);
});

test('la cámara conserva el encuadre inicial, gira, amplía y no sale del tablero', () => {
  const camera = createBoardCamera();
  camera.frame({ minX: -0.5, maxX: 9.5, minY: -0.5, maxY: 9.5 });
  const initial = camera.view(2);
  assert.deepEqual(initial.position, [14.5, 16, 19.5]);
  assert.deepEqual(initial.target, [4.5, 0.45, 4.5]);
  camera.rotate(2);
  assert.ok(Math.abs(camera.view(2).position[0] - 19.5) < 1e-9);
  camera.zoomBy(100);
  camera.moveTo(50, -50);
  assert.deepEqual(camera.target, { x: 9.5, z: -0.5 });
  assert.ok(camera.view(2).halfHeight < initial.halfHeight);
  camera.reset();
  assert.deepEqual(camera.view(2), initial);
});

test('cargar un mapa sin región no hereda la del anterior', () => {
  const doc = createMapDocument(base({ combat: {
    region: { x: -5, z: -5, columns: 10, rows: 10 }, obstacles: [{ column: 1, row: 1, kind: 'crate' }]
  } }));
  doc.load({ version: 1, id: 'pequeno', name: 'Pequeño', size: { width: 6, depth: 6 }, spawns: [{ id: 'a', x: 0, z: 0 }] });
  assert.equal(doc.map.combat, undefined);
  doc.undo();
  assert.equal(doc.map.combat.obstacles.length, 1);
});

test('el decorado plano queda por debajo de los resaltados', () => {
  const map = validateMap(base({ objects: [
    { id: 'alfombra', type: 'rug', x: 0, z: 0, scale: 2 }, { id: 'tierra', type: 'dirt_patch', x: 1, z: 1 },
    { id: 'hierba', type: 'grass_tuft', x: 2, z: 2 }
  ] }));
  const [rug, dirt, grass] = composeBattle(map, []).map.objects;
  assert.ok(Math.abs(rug.y + 2 * 0.063 - 0.008) < 1e-9);
  assert.ok(Math.abs(dirt.y + 0.05 - 0.008) < 1e-9);
  assert.equal(grass.y, undefined);
});
