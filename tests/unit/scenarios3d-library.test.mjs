import assert from 'node:assert/strict';
import test from 'node:test';

import { composeBattle } from '../../js/scenarios3d/battle-composition.mjs';
import { catalog, footprintOf, lightOf } from '../../js/scenarios3d/catalog/index.mjs';
import { createWalker } from '../../js/scenarios3d/collision.mjs';
import { blankMap } from '../../js/scenarios3d/document.mjs';
import { materials } from '../../js/scenarios3d/materials.mjs';
import { capturePrefab } from '../../js/scenarios3d/prefabs.mjs';
import { parseMap, serializeMap, validateMap } from '../../js/scenarios3d/schema.mjs';

const LIBRARY = [
  'automovil', 'motocicleta', 'camion', 'carroza', 'carretilla', 'carrito_supermercado',
  'casa_ladrillo', 'casa_arenisca', 'casa_madera', 'choza_madera', 'choza_hojalata', 'refugio_madera', 'cabana_rustica',
  'contenedor_basura', 'papelera', 'buzon_publico', 'buzon_vivienda', 'letrero_senal', 'fogata', 'alcantarilla',
  'tree', 'arbol_muerto', 'flowers', 'flor_marchita'
];
const object = (type, options, extra) => ({ id: 'pieza', type, x: 0, z: 0, ...(options && { options }), ...extra });
const mapWith = (...objects) => validateMap({ ...blankMap(), objects });

test('cada variante genera piezas válidas, sobre el suelo y distintas entre sí', () => {
  for (const id of LIBRARY) {
    const entry = catalog[id];
    assert.ok(entry, id);
    const shapes = [['', {}], ...Object.entries(entry.variants ?? {})
      .flatMap(([name, { values }]) => Object.keys(values).map(value => [name, { [name]: value }]))];
    const seen = new Map();
    for (const [name, options] of shapes) {
      const parts = entry.parts(entry.size, options);
      for (const part of parts) {
        assert.ok(Object.hasOwn(materials, part.material), `${id}: ${part.material}`);
        assert.ok(part.size.every(value => value > 0) && part.at.every(Number.isFinite), id);
        assert.ok(part.at[1] >= 0, `${id}: pieza bajo el suelo`);
      }
      if (!name) continue;
      const built = JSON.stringify(parts);
      assert.ok(!seen.get(name)?.has(built), `${id}: ${JSON.stringify(options)} no cambia nada`);
      seen.set(name, (seen.get(name) ?? new Set()).add(built));
    }
    assert.deepEqual(entry.parts(entry.size), entry.parts(entry.size, {}));
  }
});

test('las variantes se guardan en el mapa y las desconocidas se rechazan', () => {
  const map = mapWith(object('carroza', { horses: '4', coat: 'negro' }));
  assert.deepEqual(parseMap(serializeMap(map)).objects[0].options, { horses: '4', coat: 'negro' });
  for (const bad of [object('carroza', { horses: '3' }), object('carroza', { alas: 'si' }), object('crate', { state: 'abierta' })]) {
    assert.throws(() => mapWith(bad), /opción desconocida/);
  }
  assert.deepEqual(capturePrefab(map, [0], 'tiro').objects[0].options, { horses: '4', coat: 'negro' });
});

test('la carroza engancha uno, dos o cuatro caballos del pelaje elegido', () => {
  const count = (horses, coat, material) => catalog.carroza.parts(catalog.carroza.size, { horses, coat })
    .filter(part => part.material === material).length;
  const one = count('1', 'castano', 'coatBay');
  assert.ok(one > 0);
  assert.equal(count('2', 'blanco', 'coatWhite'), one * 2);
  assert.equal(count('4', 'gris', 'coatGrey'), one * 4);
});

test('solo la fogata encendida da luz', () => {
  assert.ok(lightOf(catalog.fogata));
  assert.ok(lightOf(catalog.fogata, { state: 'encendida' }));
  assert.equal(lightOf(catalog.fogata, { state: 'apagada' }), null);
});

test('la alcantarilla cerrada se pisa y la abierta o entreabierta corta el paso', () => {
  for (const [state, free] of [['cerrada', true], ['entreabierta', false], ['abierta', false]]) {
    assert.equal(createWalker(mapWith(object('alcantarilla', { state }))).free(0, 0), free, state);
  }
});

test('las colisiones siguen la forma: el refugio está abierto y las casas no', () => {
  assert.equal(createWalker(mapWith(object('refugio_madera'))).free(0, 0.2), true);
  assert.equal(createWalker(mapWith(object('casa_ladrillo'))).free(0, 0), false);
  assert.equal(createWalker(mapWith(object('flor_marchita'))).free(0, 0), true);
  const footprint = footprintOf(catalog.carroza, catalog.carroza.size, { horses: '4' });
  assert.ok(footprint[1][3] > footprintOf(catalog.carroza, catalog.carroza.size)[1][3]);
});

test('como obstáculo de combate, cualquier recurso cabe en su casilla', () => {
  const region = { x: -5, z: -5, columns: 10, rows: 10 };
  for (const type of LIBRARY) {
    const map = validateMap({ ...blankMap(), size: { width: 14, depth: 14 }, combat: { region, obstacleKind: type } });
    const [obstacle] = composeBattle(map, [{ x: 2, y: 2 }]).map.objects;
    assert.ok(obstacle.scale >= 0.1 && obstacle.scale <= 1, type);
  }
});
