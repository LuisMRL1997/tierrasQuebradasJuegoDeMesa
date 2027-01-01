import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {startApp} from '../../js/game.mjs';
import {fixture} from '../helpers/game-fixture.mjs';

// Referencia obtenida con el motor de la fase 6.4.
test('equivalencia 6.5: dos sesiones, selección, navegación y reapertura', () => {
  const originalRandom = Math.random;
  let seed = 741923;
  const rolls = [];
  const trace = [];
  Math.random = () => {
    seed = seed * 16807 % 2147483647;
    const value = seed / 2147483647;
    rolls.push(value);
    return value;
  };
  try {
    const fixtures = [fixture(), fixture()];
    const games = fixtures.map(f => startApp(f.services, f.platform));
    const record = label => trace.push([label, ...games.map(g => [g.status(), g.snapshot()])]);
    for (const [i, f] of fixtures.entries()) {
      f.library.create();
      Object.assign(f.creator.party[0], {
        name: ['Ada', 'Bera'][i], cls: 'barbaro', weapon: 0,
        attrs: [0,5,0,0,0,0,0,0,0,0], learned: {charge:1}, talents: ['baIra']
      });
      f.creator.refresh();
      assert.deepEqual(f.creator.missing(f.creator.party[0]), []);
      f.creator.start();
      f.document.querySelector('#go').onclick();
      assert.equal(games[i].status().mode, 'battle');
      record('start ' + i);
    }
    for (const [i, game] of games.entries()) {
      const f = fixtures[i];
      const other = games[1-i].snapshot();
      assert.equal(game.selectAction('move'), true);
      const cells = [];
      for (let y=0;y<10;y++) for (let x=0;x<10;x++) {
        if (game.canTarget(x,y)) cells.push([x,y]);
      }
      assert.ok(cells.length > 0);
      trace.push(['targets', i, cells]);
      game.act(...cells[0]);
      record('move ' + i);
      f.document.querySelector('#rulesBtn').onclick();
      assert.equal(game.status().mode, 'rules');
      record('manual ' + i);
      f.document.querySelector('#rulesBtn').onclick();
      assert.equal(game.status().mode, 'battle');
      game.endTurn();
      record('turn ' + i);
      assert.equal(game.save(), true);
      const saved = structuredClone(f.calls.at(-1)[1]);
      f.services.repo.read = () => structuredClone(saved);
      f.library.open({id:'test-campaign',title:'Expedición de prueba'});
      assert.equal(game.snapshot().party[0].name, ['Ada','Bera'][i]);
      record('reopen ' + i);
      assert.deepEqual(games[1-i].snapshot(), other);
    }
    const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
    const result = {
      entries: trace.length, randomCalls: rolls.length,
      stateHash: digest(trace), randomHash: digest(rolls),
      saveHash: digest(fixtures.map(f => f.calls))
    };
    assert.deepEqual(result, {
      entries: 12, randomCalls: 31,
      stateHash: 'edb922184d1145dec5f0263b1722eb8d3ae9128167558871ea56d06458f8e107',
      randomHash: 'a16e9c82fba6c7223c92f248c353f2713a59e2ffc66266d50a154dfceb380cad',
      saveHash: '392e7e647efd100ea56a921b9892caa4fd39058c03262acfea35d3a2e518f731'
    });
  } finally {
    Math.random = originalRandom;
  }
});
