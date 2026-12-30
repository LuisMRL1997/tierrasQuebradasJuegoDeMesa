import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createCommandCharacter } from '../../js/engine/command-character.mjs';
import { createGameSession } from '../../js/engine/create-game-session.mjs';
import { planDeployment } from '../../js/exploration/deployment.mjs';
import { DEMO_HEROES } from '../../js/exploration/party-members.mjs';
import { withRegion } from '../../js/scenarios3d/battle-region.mjs';
import { validateMap } from '../../js/scenarios3d/schema.mjs';

const load = id => validateMap(JSON.parse(readFileSync(new URL(`../../assets/scenarios/${id}.json`, import.meta.url), 'utf8')));

test('las calles llevan al almacén y vuelven, con el paso cerrado hasta despejarlas', () => {
  const streets = load('cazal-streets');
  const warehouse = load('cazal-warehouse');
  const enter = streets.transitions.find(item => item.target === warehouse.id);
  assert.deepEqual(enter.requires, ['encounter:acecho-cazal']);
  assert.ok(warehouse.spawns.some(item => item.id === enter.spawn));
  const leave = warehouse.transitions.find(item => item.target === streets.id);
  assert.ok(streets.spawns.some(item => item.id === leave.spawn));
});

test('la banda del almacén cabe en el tablero con grupos de uno a cuatro', () => {
  const map = load('cazal-warehouse');
  const area = withRegion(map, map.encounters[0].region);
  for (let size = 1; size <= 4; size += 1) {
    const participants = Array.from({ length: size }, (_, index) => ({ ref: `p${index}`, x: index - 1.5, z: 3 }));
    assert.equal(planDeployment(area, participants, size + 1).enemies.length, size + 1);
  }
});

let copies = 0;
function session(randomSeed) {
  let ports;
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key) };
  createGameSession({ randomSeed, getStorage: () => storage, confirm: () => false, makeId: () => `copia-${++copies}` }, options => {
    ports = options;
    return { mount() {}, render() {} };
  });
  const { sessionState, domain } = ports;
  sessionState.draft = DEMO_HEROES.map(hero => createCommandCharacter({ ...hero }, domain));
  domain.start();
  const request = (party = [], enemies = [], walls = []) =>
    domain.newEncounter({ key: 'banda-almacen', foe: 'Delincuente', party, enemies, walls });
  return { state: () => sessionState.state, request, load: candidate => domain.importCampaign(candidate, 'Copia') };
}

const roster = state => state.enemies.map(enemy => [enemy.name, enemy.enemyClass, enemy.enemyLevel, enemy.max]);

test('un encuentro reintentado conserva la composición que se sorteó', () => {
  const { state, request } = session(1);
  request();
  const first = roster(state());
  assert.ok(state().enemies.filter(enemy => !enemy.owner57).every(enemy => enemy.name.startsWith('Delincuente ')));
  request();
  assert.deepEqual(roster(state()), first);
});

test('al reintentar, una mascota enemiga no se queda dentro de un muro del nuevo despliegue', () => {
  let conjurers = 0;
  for (let seed = 1; seed <= 100; seed += 1) {
    const { state, request } = session(seed);
    request();
    const pet = state().enemies.find(enemy => enemy.owner57);
    if (!pet) continue;
    conjurers += 1;
    const before = roster(state());
    const wall = [pet.x, pet.y];
    request([], [], [wall]);
    assert.deepEqual(roster(state()), before);
    const inside = state().enemies.filter(enemy => enemy.hp > 0 && enemy.x === wall[0] && enemy.y === wall[1]);
    assert.deepEqual(inside.map(enemy => enemy.name), [], `semilla ${seed}`);
  }
  assert.ok(conjurers, 'ninguna semilla genera un conjurador');
});

test('importar acepta partidas anteriores sin composiciones guardadas y rechaza las manipuladas', () => {
  const { state, request, load } = session(3);
  const old = structuredClone(state());
  assert.equal(old.encounterRosters, undefined);
  assert.doesNotThrow(() => load(old));
  request();
  const saved = JSON.parse(JSON.stringify(state()));
  assert.equal(load(saved).game.encounterRosters['banda-almacen'].length, saved.enemies.length);
  for (const broken of [[], { a: {} }, { a: [{ id: 'e0', name: '<img>', hp: 1, max: 1 }] }]) {
    assert.throws(() => load({ ...structuredClone(saved), encounterRosters: broken }));
  }
});
