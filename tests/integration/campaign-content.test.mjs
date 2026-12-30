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

test('un encuentro reintentado conserva la composición que se sorteó', () => {
  let ports;
  createGameSession({ getStorage: () => ({ getItem: () => null, setItem() {} }), confirm: () => false }, options => {
    ports = options;
    return { mount() {}, render() {} };
  });
  const { sessionState, domain } = ports;
  sessionState.draft = DEMO_HEROES.map(hero => createCommandCharacter({ ...hero }, domain));
  domain.start();
  const request = () => domain.newEncounter({ key: 'banda-almacen', foe: 'Delincuente', party: [], enemies: [], walls: [] });
  request();
  const first = sessionState.state.enemies.map(enemy => [enemy.name, enemy.enemyClass, enemy.enemyLevel, enemy.max]);
  assert.ok(first.every(([name]) => name.startsWith('Delincuente ')));
  request();
  assert.deepEqual(sessionState.state.enemies.map(enemy => [enemy.name, enemy.enemyClass, enemy.enemyLevel, enemy.max]), first);
});
