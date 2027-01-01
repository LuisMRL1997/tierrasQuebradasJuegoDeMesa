import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { mapGeometry, viewWindow } from '../../js/exploration/map-geometry.mjs';
import { knownScenarios, mapPlaces, objectiveTargets, routeDoor } from '../../js/exploration/map-knowledge.mjs';
import { questJournal } from '../../js/exploration/quest-journal.mjs';
import { revealNearby } from '../../js/exploration/spatial-discovery.mjs';
import { createState } from '../../js/exploration/state.mjs';
import { open } from '../../js/exploration/story.mjs';
import { parseMap } from '../../js/scenarios3d/schema.mjs';
import { createNavigationPreferences } from '../../js/storage/navigation-preferences.mjs';

const load = id => parseMap(readFileSync(new URL(`../../assets/scenarios/${id}.json`, import.meta.url), 'utf8'));
const office = load('alveric-office');
const city = load('cazal-streets');
const sewers = load('cazal-sewers');
const maps = [office, city, sewers, load('cazal-mafia-house'), load('cazal-warehouse')];

const state = (changes = {}) => ({
  ...createState('cazal-streets', [{ id: 'p1', name: 'Nara' }]),
  visited: ['alveric-office', 'cazal-streets'], ...changes
});
const known = current => maps.filter(map => knownScenarios(current, 'cazal-streets').includes(map.id));
const entry = (current, id) => questJournal(current, known(current)).find(item => item.id === id);
const targets = (current, id) => objectiveTargets(current, entry(current, id), known(current));

test('el plano sale de los datos del escenario: suelos, obstáculos grandes y sin personas', () => {
  const plan = mapGeometry(city);
  assert.equal(plan.width, 64);
  assert.equal(plan.areas.length, city.terrain.length);
  assert.ok(plan.blocks.length > 30);
  assert.ok(plan.blocks.every(block => Math.max(block.width, block.depth) >= 0.8));
});

test('la ventana del minimapa sigue al personaje sin salirse del plano', () => {
  const plan = { width: 64, depth: 56 };
  assert.deepEqual(viewWindow(plan, { x: 0, z: 0 }, 26), { x: -13, z: -13, size: 26 });
  assert.deepEqual(viewWindow(plan, { x: 31, z: -27 }, 26), { x: 6, z: -28, size: 26 });
  assert.deepEqual(viewWindow({ width: 12, depth: 8 }, { x: 3, z: 1 }, 26), { x: -6, z: -6, size: 12 });
});

test('solo se consultan los escenarios visitados de la región', () => {
  assert.deepEqual(knownScenarios(state(), 'cazal-streets'), ['alveric-office', 'cazal-streets']);
  assert.deepEqual(knownScenarios(state(), 'vivienda'), ['vivienda']);
});

test('el plano enseña comerciantes y accesos conocidos, pero no ofertas secundarias ni secretos', () => {
  const points = ['mercader-pociones', 'vecino-serpientes', 'boca-alcantarilla', 'puerta-fabrica'];
  const observed = [...city.npcs, ...city.transitions].filter(item => points.includes(item.id))
    .reduce((current, point) => revealNearby(current, city, point), state());
  const places = [city, sewers, load('cazal-mafia-house')].flatMap(map => mapPlaces(observed, map));
  const ids = places.map(item => item.id);
  assert.ok(ids.includes('mercader-pociones'));
  assert.ok(!ids.includes('vecino-serpientes'));
  assert.ok(ids.includes('boca-alcantarilla'));
  assert.equal(places.find(item => item.id === 'puerta-fabrica').locked, true);
  for (const secret of ['cocodrilo', 'mafioso', 'serpientes', 'ratas-basurero', 'acecho', 'basurero-1',
    'basura-1', 'cofre-callejon', 'nota-barriles']) assert.ok(!ids.includes(secret), secret);
});

test('un encargo figura en el diario cuando se ha hablado con quien lo hace', () => {
  assert.deepEqual(questJournal(state(), known(state())), []);
  const heard = state({ used: ['cazal-streets/barrendera'] });
  assert.equal(entry(heard, 'limpieza-ciudad').status, 'available');
  assert.equal(entry(heard, 'serpientes-alcantarillas'), undefined);
  assert.deepEqual(targets(revealNearby(heard, city, city.npcs.find(item => item.id === 'barrendera')), 'limpieza-ciudad'), []);
});

test('hablar de verdad con quien encarga basta para verla disponible, sin aceptarla', () => {
  const talk = city.interactions.find(item => item.id === 'barrendera');
  const after = open(state(), city, talk).state;
  assert.equal(entry(after, 'limpieza-ciudad').status, 'available');
  assert.equal(after.quests['limpieza-ciudad'], undefined);
});

test('la limpieza cuenta 6/10 y marca solo las bolsas pendientes', () => {
  const items = Array.from({ length: 6 }, (_, index) => `basura-${index + 1}`);
  const current = state({
    quests: { 'limpieza-ciudad': 'accepted' }, items,
    used: items.map(id => `cazal-streets/${id}`)
  });
  assert.match(entry(current, 'limpieza-ciudad').objective, /^6\/10 bolsas recogidas/);
  const observed = city.interactions.filter(item => item.id.startsWith('basura-'))
    .reduce((next, item) => revealNearby(next, city, item), current);
  assert.deepEqual(targets(observed, 'limpieza-ciudad').map(item => item.id),
    ['basura-7', 'basura-8', 'basura-9', 'basura-10']);
});

test('lista para entregar apunta a quien la encargó y terminada no apunta a nada', () => {
  const ready = state({ quests: { 'serpientes-alcantarillas': 'accepted' }, encounters: ['serpientes'] });
  assert.equal(entry(ready, 'serpientes-alcantarillas').ready, true);
  const observed = revealNearby(ready, city, city.npcs.find(item => item.id === 'vecino-serpientes'));
  assert.deepEqual(targets(observed, 'serpientes-alcantarillas').map(item => item.id), ['vecino-serpientes']);
  const done = state({ quests: { 'serpientes-alcantarillas': 'done' } });
  assert.deepEqual(targets(done, 'serpientes-alcantarillas'), []);
});

test('un objetivo en un escenario sin visitar no tiene ubicación; al visitarlo se marca el camino', () => {
  const unseen = state({ quests: { 'serpientes-alcantarillas': 'accepted' } });
  assert.deepEqual(targets(unseen, 'serpientes-alcantarillas'), []);
  const seen = { ...unseen, visited: [...unseen.visited, 'cazal-sewers'] };
  assert.deepEqual(targets(seen, 'serpientes-alcantarillas'), []);
  const observed = revealNearby(seen, sewers, sewers.interactions.find(item => item.id === 'serpientes'));
  const points = targets(observed, 'serpientes-alcantarillas');
  assert.deepEqual(points.map(item => [item.map, item.id, item.main]), [['cazal-sewers', 'serpientes', false]]);
  assert.equal(routeDoor(known(seen), 'cazal-streets', points).id, 'boca-alcantarilla');
  assert.equal(routeDoor(known(seen), 'alveric-office', points).id, 'puerta-calle');
  assert.equal(routeDoor(known(seen), 'cazal-sewers', points), null);
});

test('la misión principal apunta a la salida de la ciudad', () => {
  const current = state({ quests: { 'nino-desaparecido': 'accepted' } });
  assert.equal(entry(current, 'nino-desaparecido').kind, 'main');
  assert.notEqual(entry(current, 'nino-desaparecido').objective, entry(current, 'nino-desaparecido').summary);
  const observed = revealNearby(current, city, city.transitions.find(item => item.id === 'salida-region'));
  assert.deepEqual(targets(observed, 'nino-desaparecido').map(item => [item.id, item.main]), [['salida-region', true]]);
});

test('las preferencias son de cada jugador y no guardan progreso', () => {
  const data = new Map();
  const storage = () => ({ getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) });
  assert.equal(createNavigationPreferences(storage, 'ana').set({ tracked: 'limpieza-ciudad', hidden: true }), true);
  assert.equal(createNavigationPreferences(storage, 'ana').tracked, 'limpieza-ciudad');
  assert.equal(createNavigationPreferences(storage, 'ana').hidden, true);
  assert.equal(createNavigationPreferences(storage, 'beto').tracked, null);
  assert.deepEqual(JSON.parse([...data.values()][0]), { tracked: 'limpieza-ciudad', hidden: true });
});

test('sin almacenamiento o con datos rotos la preferencia vale solo en la sesión', () => {
  const broken = createNavigationPreferences(() => ({ getItem: () => '{', setItem: () => { throw new Error('lleno'); } }), 'a');
  assert.equal(broken.tracked, null);
  assert.equal(broken.set({ hidden: true }), false);
  assert.equal(broken.hidden, true);
});
