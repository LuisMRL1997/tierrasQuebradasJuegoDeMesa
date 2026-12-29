import test from 'node:test';
import assert from 'node:assert/strict';
import {createBrowserPlatform} from '../../js/ui/browser-platform.mjs';
import {createGame} from '../../js/game.mjs';
import {openInternalGameSession} from '../../js/systems/game-session-api.mjs';

function generatedEnemies(platform) {
  const session = openInternalGameSession(createGame, platform);
  session.internal.viewContext.state = {party: [{level: 4}]};
  const enemies = Array.from({length: 3}, (_, index) => ({id: 'e' + index, aberration: true}));
  session.internal.assignEnemies50(enemies, 0);
  return enemies.map(enemy => ({
    archetype: enemy.archetype,
    enemyClass: enemy.enemyClass,
    weapon: enemy.weapon,
    armor: enemy.gear.armor,
    offhand: enemy.offhand,
    ammo: enemy.ammo52,
    healthRoll: enemy.healthRoll52
  }));
}

test('dos sesiones sin DOM con la misma semilla producen encuentros iguales', () => {
  assert.deepEqual(generatedEnemies({randomSeed: 'espejo'}), generatedEnemies({randomSeed: 'espejo'}));
});

test('las sesiones con semillas distintas divergen y no comparten su estado aleatorio', () => {
  const first = generatedEnemies({randomSeed: 37});
  const second = generatedEnemies({randomSeed: 37});
  const other = generatedEnemies({randomSeed: 38});
  assert.deepEqual(first, second);
  assert.notDeepEqual(first, other);
});

test('createGame usa la fuente aleatoria inyectada por la plataforma', () => {
  let calls = 0;
  generatedEnemies({random: () => {calls++; return 0.5}});
  assert.ok(calls > 0);
});

test('el navegador aísla el azar de los encuentros del azar gráfico global', () => {
  const platform = () => createBrowserPlatform({
    crypto: {getRandomValues: values => { values[0] = 431; return values; }}
  });
  const first = generatedEnemies(platform());
  for (let i = 0; i < 1000; i++) Math.random();
  assert.deepEqual(generatedEnemies(platform()), first);
});

test('createGame mantiene su API consultable sin una plataforma de navegador', () => {
  const game = createGame({randomSeed: 4});
  assert.deepEqual(game.status(), {mode: 'setup', selected: 'move', creating: false});
  assert.equal(game.snapshot(), null);
});
