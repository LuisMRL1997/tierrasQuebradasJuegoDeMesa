import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { describeBattle, withRegion } from '../../js/scenarios3d/battle-region.mjs';
import { copyItems, pasteItems } from '../../js/scenarios3d/clipboard.mjs';
import { createMapDocument, keptRefs } from '../../js/scenarios3d/document.mjs';
import { createDraftStore } from '../../js/scenarios3d/drafts.mjs';
import { addEntry, isEditable, isHidden, removeLayer, removeLevel } from '../../js/scenarios3d/layers.mjs';
import { capturePrefab, placePrefab, resolvePrefab, validatePrefabs } from '../../js/scenarios3d/prefabs.mjs';
import { dressMap, validateRegistry, loadMap } from '../../js/scenarios3d/registry.mjs';
import { validateMap } from '../../js/scenarios3d/schema.mjs';
import { inspectCatalogue, inspectMap } from '../../js/scenarios3d/validator.mjs';

const assets = file => readFileSync(new URL(`../../assets/scenarios/${file}`, import.meta.url), 'utf8');
const library = () => validatePrefabs(JSON.parse(assets('prefabs.json'))).prefabs;
const base = extra => ({
  version: 1, id: 'prueba', name: 'Prueba', size: { width: 20, depth: 20 }, spawns: [{ id: 'a', x: 8, z: 8 }], ...extra
});
const chairs = () => [{ id: 'chair-1', type: 'chair', x: 0, z: 0 }, { id: 'chair-2', type: 'chair', x: 2, z: 0 }];
const refs = [{ key: 'objects', index: 0 }, { key: 'objects', index: 1 }];
const messages = issues => issues.filter(issue => issue.level === 'error').map(issue => issue.message).join('\n');

test('el formato rechaza referencias internas rotas', () => {
  const object = extra => base({ objects: [{ ...chairs()[0], ...extra }] });
  assert.throws(() => validateMap(object({ layer: 'no' })), /capa inexistente/);
  assert.throws(() => validateMap(object({ level: 'no' })), /nivel inexistente/);
  assert.throws(() => validateMap(object({ finishes: { wood: 'no' } })), /material propio inexistente/);
  assert.throws(() => validateMap(base({ materials: { x: { base: 'oro' } } })), /material base/);
  assert.throws(() => validateMap(base({ pois: [{ id: 'p', x: 0, z: 0, kind: 'dragon', label: 'X' }] })));
  assert.throws(() => validateMap(base({ connections: [{ id: 'c', kind: 'stairs', from: 'a', to: 'b', x: 0, z: 0 }] })),
    /nivel inexistente/);
  assert.throws(() => validateMap(base({ objects: [chairs()[0], chairs()[0]] })));
});

test('varias piezas se giran, escalan y borran en un solo paso reversible', () => {
  const doc = createMapDocument(base({ objects: chairs() }));
  doc.transform(refs, { turn: 90 });
  assert.deepEqual(doc.map.objects.map(item => [item.x, item.z, item.rotation]), [[1, 1, 90], [1, -1, 90]]);
  doc.undo();
  doc.transform(refs, { factor: 2, dx: 1 });
  assert.deepEqual(doc.map.objects.map(item => [item.x, item.scale]), [[0, 2], [4, 2]]);
  doc.removeMany(refs);
  assert.equal(doc.map.objects.length, 0);
  doc.undo();
  assert.equal(doc.map.objects.length, 2);
});

test('pegar en otro mapa conserva la disposición y los materiales sin repetir identificadores', () => {
  const source = validateMap(base({
    materials: { rojo: { base: 'wood', color: '#aa0000' } }, layers: [{ id: 'm', name: 'M' }],
    objects: chairs().map(item => ({ ...item, layer: 'm', group: 'sillas-1', finishes: { wood: 'rojo' } }))
  }));
  const doc = createMapDocument(base({ objects: chairs() }));
  const clip = copyItems(source, refs);
  const pasted = doc.change(map => pasteItems(map, clip, { x: 5, z: 3 }));
  assert.deepEqual(pasted.map(ref => doc.get(ref).x), [4, 6]);
  assert.deepEqual(pasted.map(ref => doc.get(ref).id), ['chair-3', 'chair-4']);
  assert.equal(doc.get(pasted[0]).layer, undefined);
  assert.equal(doc.map.materials.rojo.color, '#aa0000');
});

test('las capas ocultas o bloqueadas no se editan y al borrarlas se liberan sus piezas', () => {
  const map = validateMap(base({ objects: chairs() }));
  const id = addEntry(map, 'layers', 'Mobiliario ñ');
  assert.equal(id, 'mobiliario-n');
  map.objects[0].layer = id;
  assert.ok(isEditable(map, refs[0]));
  map.layers[0].locked = true;
  assert.equal(isEditable(map, refs[0]), false);
  assert.equal(isHidden(map, refs[0]), false);
  map.layers[0].hidden = true;
  assert.ok(isHidden(map, refs[0]));
  removeLayer(map, id);
  assert.equal(map.objects[0].layer, undefined);
  addEntry(map, 'levels', 'Alto', { elevation: 3 });
  addEntry(map, 'levels', 'Bajo', { elevation: 0 });
  map.objects[0].level = 'alto';
  map.connections.push({ id: 'c', kind: 'stairs', from: 'bajo', to: 'alto', x: 0, z: 0 });
  removeLevel(map, 'alto');
  assert.equal(map.objects[0].level, undefined);
  assert.equal(map.connections.length, 0);
  assert.throws(() => addEntry(map, 'layers', '  '));
});

test('un prefab capturado se coloca girado, admite variantes y se valida', () => {
  const source = validateMap(base({ objects: chairs() }));
  const prefab = capturePrefab(source, [0, 1], 'par', 'Par');
  assert.deepEqual(prefab.objects.map(item => item.x), [-1, 1]);
  const variant = { id: 'par-azul', name: 'Azul', variantOf: 'par', colors: { darkWood: '#0000ff', water: '#000000' } };
  const list = validatePrefabs({ version: 1, prefabs: [prefab, variant] }).prefabs;
  const doc = createMapDocument(base({ objects: chairs() }));
  const placed = doc.change(map => placePrefab(map, resolvePrefab(list, 'par-azul'), { x: 0, z: 4, rotation: 90 }));
  const objects = placed.map(index => doc.map.objects[index]);
  assert.deepEqual(objects.map(item => [item.x, item.z]), [[0, 5], [0, 3]]);
  assert.deepEqual(objects[0].colors, { darkWood: '#0000ff' });
  assert.equal(new Set(doc.map.objects.map(item => item.id)).size, 4);
  assert.equal(objects[0].group, objects[1].group);
  assert.throws(() => validatePrefabs({ version: 1, prefabs: [variant] }), /base/);
  assert.throws(() => validatePrefabs({ version: 1, prefabs: [{ id: 'x', name: 'X', objects: [{ type: 'no', x: 0, z: 0 }] }] }));
  assert.throws(() => capturePrefab(source, [], 'vacio'), /selecciona/);
});

test('la biblioteca incluida cubre los conjuntos pedidos', () => {
  const ids = library().map(prefab => prefab.id);
  for (const id of ['habitacion-amueblada', 'fachada', 'edificio', 'seccion-fabrica', 'puesto-comercial',
    'biblioteca', 'vegetacion', 'ruinas', 'ruinas-arenisca']) assert.ok(ids.includes(id), id);
});

test('cada región adicional describe su propio combate sin tocar la principal', () => {
  const map = validateMap(JSON.parse(assets('desert-outpost.json')));
  const second = withRegion(map, 'oasis');
  assert.equal(describeBattle(second, []).region.x, 1);
  assert.equal(describeBattle(second, []).encounter, 'alimanas-oasis');
  assert.equal(describeBattle(map, []).encounter, 'emboscada-dunas');
  assert.equal(withRegion(map, ''), map);
  assert.throws(() => withRegion(map, 'no'), /no tiene/);
});

test('el validador detecta apariciones bloqueadas, coordenadas, destinos y regiones', () => {
  const broken = base({
    spawns: [{ id: 'a', x: 0, z: 0 }], objects: [{ id: 'c', type: 'crate', x: 0, z: 0 }],
    pois: [{ id: 'fuera', x: 30, z: 0, kind: 'chest', label: 'X' }],
    transitions: [
      { id: 't', x: 1, z: 1, radius: 1, prompt: 'Ir', target: 'no' },
      { id: 'u', x: 2, z: 2, radius: 1, prompt: 'Ir', target: 'otro', spawn: 'z' }
    ],
    combatRegions: [{ id: 'r', name: 'R', region: { x: -5, z: -5, columns: 8, rows: 8 } }]
  });
  const found = messages(inspectMap(broken, { maps: new Map([['otro', validateMap(base())]]) }));
  for (const text of [/posición bloqueada/, /fuera del mapa/, /«no» no existe/, /aparición «z»/, /región r/]) {
    assert.match(found, text);
  }
  assert.match(messages(inspectMap(base({ objects: [{ id: 'x', type: 'no', x: 0, z: 0 }] }))), /no/);
  assert.match(messages(inspectMap(base(), { combat: true })), /región principal/);
  assert.equal(messages(inspectMap(base())), '');
});

test('todos los mapas registrados superan la validación y el registro rechaza referencias rotas', async () => {
  const registry = validateRegistry(JSON.parse(assets('registry.json')));
  const reports = await inspectCatalogue(registry, async file => assets(file));
  assert.equal(reports.length, Object.keys(registry.maps).length);
  for (const report of reports) assert.equal(messages(report.issues), '', report.id);
  const entry = { label: 'X', file: 'x.json', category: 'a', modes: ['exploration'] };
  const make = extra => ({ version: 1, categories: { a: 'A' }, maps: { x: entry }, ...extra });
  assert.ok(validateRegistry(make()));
  assert.throws(() => validateRegistry(make({ maps: { x: { ...entry, category: 'b' } } })), /categoría/);
  assert.throws(() => validateRegistry(make({ maps: { x: { ...entry, ambience: 'b' } } })), /ambientación/);
  assert.throws(() => validateRegistry(make({ campaigns: { c: { start: 'y' } } })), /no registrado/);
  assert.throws(() => validateRegistry(make({ campaigns: { c: { encounters: { 0: { scenario: 'x' } } } } })), /modo/);
});

test('una ambientación del registro se aplica sobre el mapa elegido', () => {
  const registry = validateRegistry(JSON.parse(assets('registry.json')));
  const map = validateMap(base());
  const dressed = dressMap(registry, map, { scenario: 'shipwreck-beach', ambience: 'bruma' });
  assert.deepEqual(dressed.atmosphere.effects, ['fog']);
  assert.equal(dressMap(registry, map, { scenario: 'calle-cazal' }), map);
});

test('los borradores se guardan aparte, se recuperan validados y se borran', () => {
  const values = new Map([['tq:campaign', 'x']]);
  const storage = {
    get length() { return values.size; },
    key: index => [...values.keys()][index],
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key)
  };
  const drafts = createDraftStore(storage);
  const map = validateMap(base());
  drafts.save(map);
  assert.deepEqual(drafts.list(), ['prueba']);
  assert.deepEqual(drafts.load('prueba'), map);
  values.set('tq:map-draft:rota', '{');
  assert.throws(() => drafts.load('rota'));
  drafts.remove('prueba');
  assert.throws(() => drafts.load('prueba'), /No hay borrador/);
  assert.equal(values.get('tq:campaign'), 'x');
});

test('la terminal valida mapas sueltos, devuelve error y coloca prefabs', () => {
  const script = name => fileURLToPath(new URL(`../../scripts/scenarios/${name}.mjs`, import.meta.url));
  const folder = mkdtempSync(join(tmpdir(), 'tq-mapa-'));
  const file = join(folder, 'prueba.json');
  try {
    writeFileSync(file, JSON.stringify(base()));
    execFileSync('node', [script('place-prefab'), file, 'ruinas', '-3', '-3']);
    assert.match(execFileSync('node', [script('validate'), file], { encoding: 'utf8' }), /0 errores/);
    const placed = readFileSync(file, 'utf8');
    for (const args of [['abc', '0'], ['0', 'abc'], ['0', '0', 'abc']]) {
      assert.throws(() => execFileSync('node', [script('place-prefab'), file, 'ruinas', ...args], { stdio: 'pipe' }));
    }
    assert.equal(readFileSync(file, 'utf8'), placed);
    writeFileSync(file, JSON.stringify(base({ spawns: [{ id: 'a', x: 40, z: 0 }] })));
    assert.throws(() => execFileSync('node', [script('validate'), file], { stdio: 'pipe' }),
      error => /fuera del mapa/.test(error.stdout.toString()));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test('deshacer un borrado no deja seleccionadas otras piezas', () => {
  const doc = createMapDocument(base({ objects: [...chairs(), { id: 'chair-3', type: 'chair', x: 4, z: 0 }] }));
  doc.removeMany([{ key: 'objects', index: 0 }]);
  const before = doc.map;
  doc.undo();
  assert.deepEqual(keptRefs(before, doc.map, refs), []);
  const still = doc.map;
  doc.transform(refs, { dx: 1 });
  assert.deepEqual(keptRefs(still, doc.map, refs), refs);
});

test('una selección con marcadores sin orientación gira sin romper el formato', () => {
  const doc = createMapDocument(base({
    objects: chairs(), interactions: [{ id: 'i', x: 2, z: 0, radius: 1, prompt: 'Ver', title: 'T', text: 'x' }]
  }));
  doc.transform([refs[0], { key: 'interactions', index: 0 }], { turn: 90 });
  assert.equal(doc.map.objects[0].rotation, 90);
  assert.equal(doc.map.interactions[0].rotation, undefined);
  assert.deepEqual([doc.map.interactions[0].x, doc.map.interactions[0].z], [1, -1]);
});

test('al escalar un grupo las alturas se escalan desde su pieza más baja', () => {
  const doc = createMapDocument(base({ objects: [chairs()[0], { ...chairs()[1], y: 1 }] }));
  doc.transform(refs, { factor: 2 });
  assert.deepEqual(doc.map.objects.map(item => item.y), [undefined, 2]);
  doc.transform([refs[1]], { factor: 2 });
  assert.equal(doc.map.objects[1].y, 2);
});

test('copiar o colocar un prefab no cambia el material ni el modelo de las piezas por los del destino', () => {
  const source = createMapDocument(base({
    materials: { caoba: { base: 'wood', color: '#6e2f1f' } }, models: { estatua: { url: 'assets/a.glb', size: [1, 1, 1] } },
    objects: [{ id: 'a', type: 'chair', x: 0, z: 0, finishes: { wood: 'caoba' } }, { id: 'b', type: 'estatua', x: 1, z: 0 }]
  })).map;
  const target = createMapDocument(base({
    materials: { caoba: { base: 'wood', color: '#000000' } }, models: { estatua: { url: 'assets/b.glb', size: [1, 1, 1] } }
  }));
  const clip = copyItems(source, [{ key: 'objects', index: 0 }, { key: 'objects', index: 1 }]);
  const prefab = capturePrefab(source, [0, 1], 'rincon');
  target.change(draft => pasteItems(draft, clip, { x: 0, z: 0 }));
  target.change(draft => placePrefab(draft, prefab, { x: 0, z: 2 }));
  const { map } = target;
  assert.deepEqual(map.objects.map(object => object.finishes?.wood ?? object.type),
    ['caoba-2', 'estatua-2', 'caoba-2', 'estatua-2']);
  assert.equal(map.materials['caoba-2'].color, '#6e2f1f');
  assert.equal(map.models['estatua-2'].url, 'assets/a.glb');
  assert.equal(map.materials.caoba.color, '#000000');
});

test('abrir un mapa registrado aplica su ambientación', async () => {
  const sky = '#c9785a';
  const registry = {
    version: 1, categories: { c: 'C' }, ambiences: { tarde: { label: 'Tarde', lighting: { sky } } },
    maps: { claro: { label: 'Claro', file: 'claro.json', category: 'c', modes: ['exploration'], ambience: 'tarde' } }
  };
  const files = { 'registry.json': registry, 'claro.json': base() };
  const fetcher = async url => ({ ok: true, text: async () => JSON.stringify(files[url.pathname.split('/').pop()]) });
  assert.equal((await loadMap('claro', fetcher)).lighting.sky, sky);
});

test('al escalar un grupo también se mueven las piezas sin altura explícita', () => {
  const doc = createMapDocument(base({ objects: [{ ...chairs()[0], y: -1 }, chairs()[1]] }));
  doc.transform(refs, { factor: 2 });
  assert.deepEqual(doc.map.objects.map(item => item.y), [-1, 1]);
});

test('un prefab con materiales o modelos inválidos sin usar se rechaza', () => {
  const prefab = extra => ({ version: 1, prefabs: [{ id: 'p', name: 'P', objects: [{ type: 'chair', x: 0, z: 0 }], ...extra }] });
  assert.throws(() => validatePrefabs(prefab({ materials: { roto: { base: 'no-existe' } } })), /roto/);
  assert.throws(() => validatePrefabs(prefab({ models: { roto: { url: 'https://x/a.glb', size: [1, 1, 1] } } })), /roto/);
});

test('el nombre alternativo de un material no supera el largo de un identificador', () => {
  for (const name of ['a'.repeat(64), `${'a'.repeat(61)}-bb`]) {
    const source = createMapDocument(base({
      materials: { [name]: { base: 'wood', color: '#6e2f1f' } },
      objects: [{ id: 'a', type: 'chair', x: 0, z: 0, finishes: { wood: name } }]
    })).map;
    const target = createMapDocument(base({ materials: { [name]: { base: 'wood' } } }));
    const clip = copyItems(source, [{ key: 'objects', index: 0 }]);
    target.change(draft => pasteItems(draft, clip, { x: 0, z: 0 }));
    const chosen = target.map.objects[0].finishes.wood;
    assert.notEqual(chosen, name);
    assert.equal(target.map.materials[chosen].color, '#6e2f1f');
  }
});
