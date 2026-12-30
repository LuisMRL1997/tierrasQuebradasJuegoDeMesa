import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { catalog, footprintOf, lightOf } from '../../js/scenarios3d/catalog/index.mjs';
import { composeBattle } from '../../js/scenarios3d/battle-composition.mjs';
import { combatDecor } from '../../js/scenarios3d/battle-region.mjs';
import { createWalker } from '../../js/scenarios3d/collision.mjs';
import { createVariantsPanel } from '../../js/scenarios3d/editor-variants.mjs';
import { blankMap } from '../../js/scenarios3d/document.mjs';
import { materials } from '../../js/scenarios3d/materials.mjs';
import { placePrefab, validatePrefabs } from '../../js/scenarios3d/prefabs.mjs';
import { NPC_PRESETS, parseMap, validateMap } from '../../js/scenarios3d/schema.mjs';

const PIECES = [
  'muro', 'suelo', 'techo', 'canal_aguas', 'rejilla_paso', 'tuberia', 'reja', 'escalera_mano', 'pared_roca', 'boca_cueva',
  'suelo_roca', 'techo_roca', 'estalagmita', 'estalactita', 'roca_suelta', 'cristales', 'charco'
];
const TILES = [
  'alcantarilla-recta', 'alcantarilla-curva', 'alcantarilla-bifurcacion', 'alcantarilla-cruce', 'alcantarilla-camara',
  'cueva-tunel-estrecho', 'cueva-tunel-amplio', 'cueva-caverna', 'habitacion-modular', 'pasillo-modular'
];
const asset = file => readFileSync(new URL(`../../assets/scenarios/${file}`, import.meta.url), 'utf8');
const library = validatePrefabs(JSON.parse(asset('prefabs.json'))).prefabs;
const mapWith = (...objects) => validateMap({
  ...blankMap(), size: { width: 20, depth: 20 },
  objects: objects.map((item, index) => ({ id: `pieza-${index}`, x: 0, z: 0, ...item }))
});

// Todas las combinaciones de variantes de una pieza.
const combinations = entry => Object.entries(entry.variants ?? {}).reduce((list, [name, { values }]) =>
  list.flatMap(options => Object.keys(values).map(value => ({ ...options, [name]: value }))),
[Object.fromEntries(Object.entries(entry.variants ?? {}).map(([name, { values }]) => [name, Object.keys(values)[0]]))]);

test('cada combinación de las piezas modulares genera geometría y colisión válidas', () => {
  for (const id of PIECES) {
    const entry = catalog[id];
    assert.ok(entry, id);
    for (const options of combinations(entry)) {
      const label = `${id} ${JSON.stringify(options)}`;
      const parts = entry.parts(entry.size, options);
      assert.ok(parts.length, label);
      for (const part of parts) {
        assert.ok(Object.hasOwn(materials, part.material), `${label}: ${part.material}`);
        assert.ok([...part.size, ...part.at].every(Number.isFinite), label);
        assert.ok(part.size.every(value => value > 0) && part.at[1] > -0.1, label);
      }
      assert.ok(footprintOf(entry, entry.size, options).flat().every(Number.isFinite), label);
    }
  }
});

test('puertas y rejas abiertas dejan paso; muros, ventanas y rejas cerradas no', () => {
  const free = (type, options) => createWalker(mapWith({ type, size: [4, 2.2, 0.25], options })).free(0, 0);
  assert.equal(free('muro', { opening: 'puerta' }), true);
  assert.equal(free('muro', { opening: 'ventana' }), false);
  assert.equal(free('muro', {}), false);
  assert.equal(free('reja', { gate: 'abierta' }), true);
  assert.equal(free('reja', {}), false);
});

test('el canal con agua bloquea y el seco o inundado se puede pisar', () => {
  const free = water => createWalker(mapWith({ type: 'canal_aguas', options: { water } })).free(0, 0);
  assert.deepEqual(['aguas', 'seco', 'inundado'].map(free), [false, true, true]);
});

test('suelos y techos no colisionan; los techos y las estalactitas se ocultan al tapar', () => {
  for (const type of ['suelo', 'techo', 'suelo_roca', 'techo_roca', 'estalactita', 'charco']) {
    assert.equal(createWalker(mapWith({ type })).free(0, 0), true, type);
  }
  for (const type of ['muro', 'techo', 'pared_roca', 'boca_cueva', 'techo_roca', 'estalactita']) {
    assert.equal(catalog[type].occludes, true, type);
  }
});

test('las bocas de cueva abren huecos de distinto ancho', () => {
  const widths = ['pequena', 'media', 'grande'].map(opening => {
    const [left, right] = footprintOf(catalog.boca_cueva, [4, 2.6, 0.9], { opening });
    return (right[0] - right[2] / 2) - (left[0] + left[2] / 2);
  });
  assert.ok(widths[0] < widths[1] && widths[1] < widths[2], widths.join());
});

test('los cristales iluminan con su color', () => {
  const colors = ['azul', 'violeta', 'verde'].map(color => lightOf(catalog.cristales, { color }).color);
  assert.equal(new Set(colors).size, 3);
});

test('los prefabs modulares se colocan en los cuatro giros y el mapa sigue siendo válido', () => {
  for (const id of TILES) {
    const prefab = library.find(item => item.id === id);
    assert.ok(prefab, id);
    for (const rotation of [0, 90, 180, 270]) {
      const map = { ...blankMap(), size: { width: 24, depth: 24 } };
      placePrefab(map, prefab, { x: 0, z: 0, rotation });
      validateMap(map);
    }
  }
});

// Casillas de 0,2 alcanzables a pie desde un punto.
function reach(map, start) {
  const walker = createWalker(map);
  const queue = [[Math.round(start.x * 5), Math.round(start.z * 5)]];
  const seen = new Set();
  while (queue.length) {
    const [column, row] = queue.pop();
    const key = `${column},${row}`;
    if (seen.has(key) || !walker.free(column / 5, row / 5)) continue;
    seen.add(key);
    queue.push([column + 1, row], [column - 1, row], [column, row + 1], [column, row - 1]);
  }
  return seen;
}

const DESTINATIONS = {
  alcantarillado: [[0, -7], [8, 4], [-8, 4], [0, 0]],
  'cueva-natural': [[0, 6], [0, 0], [0, -7], [-3, -9]],
  vivienda: [[0, 2.5], [0, -2.5], [-3, -1], [3, -1]],
  'asentamiento-improvisado': [[0, 2], [-7, -2], [7, 6]]
};
for (const [id, targets] of Object.entries(DESTINATIONS)) {
  test(`${id}: desde la entrada se llega a todas sus zonas`, () => {
    const map = parseMap(asset(`${id}.json`));
    const seen = reach(map, map.spawns[0]);
    for (const [x, z] of targets) assert.ok(seen.has(`${x * 5},${Math.round(z * 5)}`), `${x}, ${z}`);
  });
}

test('los animales y habitantes de la biblioteca pueden colocarse como PNJ', () => {
  for (const preset of ['caballo_pinto', 'rata_parda', 'raton_gris', 'cobra_dorada', 'duende', 'hada', 'indigente']) {
    assert.ok(NPC_PRESETS.includes(preset), preset);
    validateMap({ ...blankMap(), npcs: [{ id: 'pnj', name: 'PNJ', preset, x: 0, z: 0 }] });
  }
  assert.ok(!NPC_PRESETS.includes('lobo_gris'));
});

test('con varios tipos elegidos, la variante se aplica a la pieza que muestra el inspector', t => {
  const inputs = [];
  globalThis.document = { createElement: () => {
    const node = { append() {}, addEventListener(_, handler) { node.change = handler; } };
    inputs.push(node);
    return node;
  } };
  globalThis.Option = class {};
  t.after(() => { delete globalThis.document; delete globalThis.Option; });
  const map = mapWith({ type: 'muro' }, { type: 'reja' }, { type: 'muro' }, { type: 'reja' });
  const refs = [0, 1, 3].map(index => ({ key: 'objects', index }));
  const panel = createVariantsPanel({
    doc: { change: mutate => mutate(map) }, commit: run => run(), selection: { refs },
    $: () => ({ replaceChildren() {} })
  });
  panel.render(catalog.reja, map.objects[3]);
  const select = inputs.find(node => node.id === 'variant-gate');
  select.value = 'abierta';
  select.change();
  assert.deepEqual(map.objects.map(object => object.options?.gate), [undefined, 'abierta', undefined, 'abierta']);
});

test('en cada módulo de alcantarilla la rejilla central se alcanza desde las pasarelas', () => {
  for (const id of TILES.filter(name => /recta|curva|bifurcacion|cruce/.test(name))) {
    const map = { ...blankMap(), size: { width: 12, depth: 12 } };
    placePrefab(map, library.find(item => item.id === id), { x: 0, z: 0 });
    assert.ok(reach(validateMap(map), { x: 1.2, z: 1.2 }).has('0,0'), id);
  }
});

test('la rejilla del cruce del mapa de demostración se alcanza desde la entrada', () => {
  const map = parseMap(asset('alcantarillado.json'));
  assert.ok(reach(map, map.spawns[0]).has('0,20'));
});

test('los techos modulares no se dibujan sobre el tablero de combate', () => {
  const map = mapWith({ type: 'techo' }, { type: 'techo_roca' }, { type: 'suelo' });
  map.combat = { region: { x: -4, z: -4, columns: 8, rows: 8, cell: 1 } };
  assert.deepEqual(composeBattle(map, []).map.objects.map(object => object.type), ['suelo']);
});

test('marcar «Sólido» bloquea las variantes sin huella propia', () => {
  for (const [type, options] of [['alcantarilla', { state: 'cerrada' }], ['canal_aguas', { water: 'seco' }]]) {
    assert.equal(createWalker(mapWith({ type, options })).free(0, 0), true, type);
    assert.equal(createWalker(mapWith({ type, options, solid: true })).free(0, 0), false, type);
    const map = mapWith({ type, options, solid: true });
    map.combat = { region: { x: -4, z: -4, columns: 8, rows: 8, cell: 1 } };
    assert.deepEqual(combatDecor(map, []).objects, [], type);
  }
});
