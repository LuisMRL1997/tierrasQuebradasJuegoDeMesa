import test from 'node:test';
import assert from 'node:assert/strict';
import { buildScenario, scenarioDescriptions } from '../../scripts/dev/scenario-state.mjs';
import { prepareScenarioRoom } from '../../scripts/dev/scenario-room.mjs';
import { validateRoomSession } from '../../js/multiplayer/room-session.mjs';
import { pendingReport } from '../../js/campaign/spoils.mjs';
import { inspectContent } from '../../scripts/dev/validate-content.mjs';

test('escenarios individuales se construyen y validan con el motor, sin persistencia real', () => {
  const cases = Object.keys(scenarioDescriptions).filter(id => id !== 'sala-4');
  const games = Object.fromEntries(cases.map(id => [id, buildScenario(id)]));
  for (const id of cases) assert.deepEqual(buildScenario(id), games[id], id);
  const arcane = games['arcanista-n5'].party[0];
  assert.equal(arcane.cls, 'arcanista');
  assert.equal(arcane.level, 5);
  assert.ok(arcane.learned.acTeleport);
  const ether = games['hechicero-resonancia'];
  assert.equal(ether.phase, 'battle');
  assert.ok(ether.party[0].evInnate && ether.party[0].evShield.resonance);
  assert.equal(games.jefe.phase, 'battle');
  assert.equal(games.jefe.stage, 2);
  assert.ok(games.jefe.enemies.some(enemy => enemy.hp > 0));
  const victory = games.victoria;
  assert.equal(victory.phase, 'victory');
  assert.ok(victory.gold > 24);
  assert.equal(victory.exploration.scenario, 'cazal-streets');
  assert.equal(pendingReport(victory)[1].xp, 100);
  assert.ok(games['subida-nivel'].party[0].tp && games['subida-nivel'].party[0].upgrade);
  assert.throws(() => buildScenario('unknown'), /desconocido/);
  games['arcanista-n5'].party[0].level = 100;
  assert.equal(buildScenario('arcanista-n5').party[0].level, 5);
});

test('sala de desarrollo crea cuatro identidades y héroes por HTTP real en loopback', async t => {
  await assert.rejects(prepareScenarioRoom('https://example.invalid'), /loopback/);
  const room = await prepareScenarioRoom('http://127.0.0.1:32123');
  t.after(() => room.close());
  assert.equal(room.snapshot.status, 'active');
  assert.equal(room.records.length, 4);
  assert.equal(new Set(room.records.map(record => record.memberId)).size, 4);
  assert.equal(new Set(room.records.map(record => record.token)).size, 4);
  for (const record of room.records) assert.deepEqual(validateRoomSession(record), record);
  assert.deepEqual(room.snapshot.game.party.map(hero => hero.cls), ['barbaro', 'conjurador', 'arcanista', 'evocador']);
  assert.equal(room.snapshot.game.exploration.scenario, 'alveric-office');
});

test('catálogos, mapas, misiones, encuentros y recursos declarados son coherentes', async () => {
  const report = await inspectContent();
  assert.deepEqual(report.errors, []);
  assert.ok(report.counts.classes >= 7);
  assert.ok(report.counts.assets > 0);
});
