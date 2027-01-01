import assert from 'node:assert/strict';
import test from 'node:test';

import { createParticles, fogSettings } from '../../js/scenarios3d/ambience.mjs';
import { createWalker, groundCells, surfacePoint, terrainIndexAt, nearestTrigger, segmentHitsBox, tacticalGrid } from '../../js/scenarios3d/collision.mjs';
import { blankMap, createMapDocument } from '../../js/scenarios3d/document.mjs';
import { validateMap } from '../../js/scenarios3d/schema.mjs';

const withObjects = (...objects) => validateMap({ ...blankMap(), objects });
import { catalog } from '../../js/scenarios3d/catalog/index.mjs';

test('el esquema rechaza campos desconocidos, recursos inexistentes, duplicados y rutas externas', () => {
  const base = blankMap();
  const cases = [
    [{ extra: 1 }, /campo desconocido/],
    [{ version: 2 }, /version/],
    [{ spawns: [] }, /aparición/],
    [{ objects: [{ id: 'a', type: 'dragon', x: 0, z: 0 }] }, /recurso desconocido/],
    [{ objects: [{ id: 'a', type: 'crate', x: 0, z: 0 }, { id: 'a', type: 'crate', x: 1, z: 0 }] }, /repetidos/],
    [{ objects: [{ id: 'a', type: 'crate', x: Infinity, z: 0 }] }, /entre/],
    [{ objects: [{ id: 'a', type: 'crate', x: 0, z: 0, colors: { wood: 'red' } }] }, /RRGGBB/],
    [{ models: { estatua: { url: 'https://example.com/a.glb', size: [1, 1, 1] } } }, /assets/],
    [{ models: { estatua: { url: 'assets/../a.glb', size: [1, 1, 1] } } }, /assets/],
    [{ npcs: [{ id: 'n', x: 0, z: 0, name: 'N', preset: 'herrero_cazal', interaction: 'nada' }] }, /inexistente/]
  ];
  for (const [patch, message] of cases) assert.throws(() => validateMap({ ...base, ...patch }), message);
  assert.doesNotThrow(() => validateMap({
    ...base, models: { estatua: { url: 'assets/x/a.glb', size: [1, 1, 1] } },
    objects: [{ id: 'e', type: 'estatua', x: 0, z: 0 }]
  }));
});

test('la colisión respeta giro, escala, solidez y altura, y permite deslizarse', () => {
  const wall = { id: 'w', type: 'wall', x: 1, z: 0, rotation: 90, size: [4, 2, 0.2] };
  const walker = createWalker(withObjects(wall));
  assert.equal(walker.free(1, 1.5), false);
  assert.equal(walker.free(2, 0), true);
  const end = walker.move({ x: 0, z: 0 }, 3, 1);
  assert.ok(end.x < 0.7);
  assert.ok(Math.abs(end.z - 1) < 1e-6);
  for (const patch of [{ solid: false }, { y: 2 }]) {
    assert.equal(createWalker(withObjects({ ...wall, ...patch })).free(1, 0), true);
  }
  assert.equal(createWalker(withObjects({ id: 'c', type: 'crate', x: 0, z: 0, scale: 3 })).free(0.9, 0), false);
});

test('los límites del mapa y el agua no se pueden atravesar', () => {
  const map = validateMap({ ...blankMap(), terrain: [{ type: 'water', x: 3, z: 0, width: 2, depth: 2 }] });
  const walker = createWalker(map);
  assert.ok(walker.move({ x: 0, z: 0 }, 0, 100).z < 6);
  assert.ok(walker.move({ x: 0, z: 0 }, 5, 0).x < 2);
});

test('se elige el disparador más cercano y se detecta lo que tapa la vista', () => {
  const map = validateMap({
    ...blankMap(),
    interactions: [{ id: 'a', x: 1, z: 0, radius: 2, prompt: 'p', title: 't', text: 'x' }],
    transitions: [{ id: 'b', x: 0.5, z: 0, radius: 1, prompt: 'p' }]
  });
  assert.equal(nearestTrigger(map, { x: 0, z: 0 }).item.id, 'b');
  assert.equal(nearestTrigger(map, { x: 5, z: 5 }), null);
  assert.equal(segmentHitsBox([0, 5, 5], [0, 0, 0], [-1, 0, 1], [1, 4, 2]), true);
  assert.equal(segmentHitsBox([0, 5, 5], [0, 0, 0], [2, 0, 1], [3, 4, 2]), false);
});

test('las zonas de combate se proyectan a casillas sin tocar reglas', () => {
  const map = withObjects({ id: 'c', type: 'crate', x: 0.5, z: 0.5 });
  const cells = tacticalGrid(map, { x: 1, z: 1, width: 2, depth: 2 });
  assert.equal(cells.length, 4);
  assert.deepEqual(cells.map(cell => cell.walkable), [false, true, true, true]);
});

test('el documento añade, duplica, elimina, deshace y rehace sin admitir estados no válidos', () => {
  const doc = createMapDocument();
  const ref = doc.add('objects', { type: 'crate', x: 1, z: 1 });
  doc.duplicate(ref);
  assert.deepEqual(doc.map.objects.map(item => item.id), ['crate-1', 'crate-2']);
  doc.update(ref, { rotation: 45, colors: { wood: '#123456' } });
  assert.throws(() => doc.update(ref, { scale: 999 }), /scale/);
  assert.equal(doc.map.objects[0].scale, undefined);
  doc.remove(ref);
  assert.equal(doc.map.objects.length, 1);
  assert.ok(doc.undo());
  assert.equal(doc.map.objects[0].rotation, 45);
  assert.ok(doc.redo());
  assert.equal(doc.map.objects.length, 1);
  doc.undo();
  doc.add('spawns', { x: 0, z: 0 });
  assert.equal(doc.canRedo, false);
});

test('eliminar una interacción desvincula a sus NPC', () => {
  const doc = createMapDocument();
  const talk = doc.add('interactions', { x: 0, z: 0, radius: 1, prompt: 'p', title: 't', text: 'x' });
  doc.add('npcs', { x: 0, z: 0, name: 'N', preset: 'herrero_cazal', interaction: doc.get(talk).id });
  doc.remove(talk);
  assert.equal(doc.map.npcs[0].interaction, undefined);
});

test('Sin efectos quita la niebla aunque la presentación ajuste el esmog', () => {
  const atmosphere = { effects: ['ash', 'smoke', 'fog'], fogNear: 38, fogFar: 68 };
  const smog = { fogColor: '#504d46', fogNear: 32, fogFar: 56 };
  for (const level of ['full', 'reduced']) {
    assert.deepEqual(fogSettings(atmosphere, smog, '#000000', level), ['#504d46', 32, 56]);
  }
  assert.equal(fogSettings(atmosphere, smog, '#000000', 'off'), null);
  assert.equal(fogSettings({}, smog, '#000000', 'full'), null);
  assert.deepEqual(fogSettings({ effects: ['fog'] }, undefined, '#000000', 'full'), ['#000000', 40, 70]);
});

test('las partículas son reproducibles, reducibles y no usan Math.random', () => {
  const original = Math.random;
  Math.random = () => { throw new Error('azar global'); };
  try {
    const size = { width: 10, depth: 10 };
    const full = createParticles('ash', size);
    assert.deepEqual(createParticles('ash', size).positions, full.positions);
    assert.ok(createParticles('ash', size, 'reduced').count < full.count);
    assert.equal(createParticles('ash', size, 'off').count, 0);
    for (let step = 0; step < 100; step++) full.update(0.5);
    for (let index = 1; index < full.positions.length; index += 3) {
      assert.ok(full.positions[index] >= 0 && full.positions[index] <= full.style.height);
    }
  } finally {
    Math.random = original;
  }
});

test('una aparición bloqueada se resuelve en el punto libre más cercano', () => {
  const map = validateMap({ version: 1, id: 'm', name: 'M', size: { width: 8, depth: 8 },
    spawns: [{ id: 'a', x: 0, z: 0 }], objects: [{ id: 'caja', type: 'crate', x: 0, z: 0 }] });
  const walker = createWalker(map);
  const start = walker.nearestFree(0, 0);
  assert.ok(walker.free(start.x, start.z));
  assert.ok(Math.hypot(start.x, start.z) <= 0.75);
  assert.deepEqual(walker.nearestFree(2, 2), { x: 2, z: 2 });
});

test('el rayo del editor se detiene en la superficie elevada que toca', () => {
  const map = validateMap({ version: 1, id: 'm', name: 'M', size: { width: 12, depth: 12 },
    spawns: [{ id: 'a', x: 0, z: 0 }], terrain: [{ type: 'stone', x: 0, z: 0, width: 2, depth: 2, elevation: 1 }] });
  const down = { x: 0, y: -1, z: -1 };
  assert.deepEqual(surfacePoint(map, { x: 0, y: 5, z: 4 }, down), { x: 0, z: 0 });
  assert.deepEqual(surfacePoint(map, { x: 4, y: 5, z: 4 }, down), { x: 4, z: -1 });
  assert.equal(surfacePoint(map, { x: 0, y: 5, z: 0 }, { x: 1, y: 0, z: 0 }), null);
});

test('una franja de agua entre centros de casilla se dibuja con su ancho real', () => {
  const map = validateMap({ version: 1, id: 'm', name: 'M', size: { width: 4, depth: 4 },
    spawns: [{ id: 'a', x: -1, z: 0 }], terrain: [{ type: 'water', x: 0, z: 0, width: 0.2, depth: 2 }] });
  const water = groundCells(map).filter(cell => cell.type === 'water');
  const area = water.reduce((sum, cell) => sum + cell.width * cell.depth, 0);
  assert.ok(Math.abs(area - 0.4) < 1e-9);
  assert.equal(createWalker(map).free(0, 0), false);
});

test('el fondo de una pieza sólida cambia su geometría igual que su colisión', () => {
  const reach = parts => Math.max(...parts.map(part => Math.abs(part.at[2]) + part.size[2] / 2));
  for (const [id, entry] of Object.entries(catalog)) {
    if (!entry.solid || ['tree', 'street_lantern'].includes(id)) continue;
    const [w, h, d] = entry.size;
    assert.ok(reach(entry.parts([w, h, d * 3])) > reach(entry.parts([w, h, d])) * 1.5, id);
  }
});

test('un clic en el lateral de una plataforma no atraviesa hasta el suelo de detrás', () => {
  const map = validateMap({ version: 1, id: 'm', name: 'M', size: { width: 12, depth: 12 },
    spawns: [{ id: 'a', x: 4, z: 4 }], terrain: [
      { type: 'sand', x: 0, z: -2, width: 2, depth: 2 },
      { type: 'stone', x: 0, z: 0, width: 2, depth: 2, elevation: 1 }] });
  const point = surfacePoint(map, { x: 0, y: 5, z: 5.5 }, { x: 0, y: -1, z: -1 });
  assert.ok(Math.abs(point.z - 1) < 1e-5 && point.z < 1);
  assert.equal(terrainIndexAt(map, point.x, point.z), 1);
});

test('una aparición bloqueada no se reubica sobre una plataforma vecina', () => {
  const map = validateMap({ version: 1, id: 'm', name: 'M', size: { width: 8, depth: 8 },
    spawns: [{ id: 'a', x: 0, z: 0 }], objects: [{ id: 'caja', type: 'crate', x: 0, z: 0 }],
    terrain: [{ type: 'stone', x: 2.2, z: 0, width: 4, depth: 8, elevation: 1 }] });
  const start = createWalker(map).nearestFree(0, 0, 0);
  assert.ok(start.x < 0.2);
  assert.ok(createWalker(map).free(start.x, start.z, 0));
});

test('el terreno que sobresale del mapa no intercepta los clics ni se puede elegir', () => {
  const map = validateMap({ version: 1, id: 'm', name: 'M', size: { width: 8, depth: 8 },
    spawns: [{ id: 'a', x: 0, z: 0 }], terrain: [{ type: 'stone', x: 0, z: 6, width: 8, depth: 8, elevation: 2 }] });
  // El rayo llega desde delante del mapa y debe pasar por donde estaría la parte recortada.
  const inside = surfacePoint(map, { x: 0, y: 5, z: 8 }, { x: 0, y: -1, z: -1 });
  assert.ok(Math.abs(inside.z - 4) < 1e-5 && inside.z < 4);
  const beyond = surfacePoint(map, { x: 0, y: 8, z: 5 }, { x: 0, y: -1, z: 0 });
  assert.deepEqual(beyond, { x: 0, z: 5 });
  assert.equal(terrainIndexAt(map, beyond.x, beyond.z), -1);
});

test('una plataforma que contiene la cámara no intercepta el clic sobre el suelo visible', () => {
  const map = validateMap({ version: 1, id: 'm', name: 'M', size: { width: 8, depth: 8 },
    spawns: [{ id: 'a', x: -2, z: -2 }], terrain: [{ type: 'stone', x: 0.5, z: 2.5, width: 1, depth: 1, elevation: 5 }] });
  const point = surfacePoint(map, { x: 0.5, y: 3, z: 2.5 }, { x: 0, y: -1, z: -1 });
  assert.deepEqual(point, { x: 0.5, z: -0.5 });
  assert.equal(terrainIndexAt(map, point.x, point.z), -1);
});

test('una zona baja pintada encima oculta la plataforma que tapa al hacer clic', () => {
  const map = validateMap({ version: 1, id: 'm', name: 'M', size: { width: 12, depth: 12 },
    spawns: [{ id: 'a', x: 4, z: 4 }], terrain: [
      { type: 'stone', x: 0, z: 0, width: 4, depth: 4, elevation: 2 },
      { type: 'sand', x: 0, z: 1, width: 4, depth: 2 }] });
  const floor = surfacePoint(map, { x: 0, y: 5, z: 4.5 }, { x: 0, y: -1.5, z: -1 });
  assert.ok(Math.abs(floor.z - 7 / 6) < 1e-9);
  const wall = surfacePoint(map, { x: 0, y: 5, z: 4 }, { x: 0, y: -1, z: -1 });
  assert.ok(wall.z < 0 && wall.z > -1e-5);
});
