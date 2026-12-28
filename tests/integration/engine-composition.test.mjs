import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../../js/game.mjs';
import {createGameSession} from '../../js/engine/create-game-session.mjs';
import {createGameApi} from '../../js/systems/game-session-api.mjs';
import {fixture} from '../helpers/game-fixture.mjs';

const hero = () => ({
  name: 'Ada', cls: 'barbaro', portrait: 1, level: 1, weapon: 0,
  attrs: [5,0,0,0,0,0,0,0,0,0],
  learned: {charge: 1}, talents: ['baIra']
});

function memoryPlatform() {
  const data = new Map();
  return {
    randomSeed: 'fase-9.5',
    getStorage: () => ({
      getItem: key => data.get(key) ?? null,
      setItem: (key, value) => data.set(key, value)
    }),
    confirm: () => true
  };
}

function headless() {
  const platform = memoryPlatform();
  let ports;
  const {context, getInternal} = createGameSession(platform, options => {
    ports = options;
    return {
      mount() { assert.fail('No se monta una interfaz en esta prueba'); },
      render() {
        const {sessionState} = options;
        sessionState.mode = sessionState.state?.phase === 'battle' ? 'battle' :
          sessionState.state ? 'camp' : 'setup';
      }
    };
  });
  const api = createGameApi(context, platform, getInternal);
  const {sessionState, domain} = ports;
  sessionState.draft = [hero()];
  domain.normalizeEquipment(sessionState.draft[0]);
  domain.trimWisdom(sessionState.draft[0]);
  domain.start();
  return {api, domain, platform};
}

test('la sesión de dominio inicia, guarda y disputa combate sin crear DOM', () => {
  const {api, domain, platform} = headless();
  assert.equal(api.snapshot().phase, 'camp');
  assert.equal(api.save(), true);
  domain.newEncounter();
  assert.equal(api.status().mode, 'battle');
  assert.equal(api.selectAction('move'), true);
  const targets = [];
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 10; x++) {
      if (api.canTarget(x, y)) targets.push([x, y]);
    }
  }
  assert.ok(targets.length > 0);
  api.act(...targets[0]);
  api.endTurn();
  assert.deepEqual(JSON.parse(platform.getStorage().getItem('tq-cazal-v5')), api.snapshot());
});

test('la presentación inyectada y la de navegador conservan el mismo dominio con igual semilla', () => {
  const plain = headless();
  const f = fixture();
  f.platform.randomSeed = 'fase-9.5';
  const browser = createGame(f.platform);
  browser.mount(f.services);
  f.library.create();
  Object.assign(f.creator.party[0], hero());
  f.creator.refresh();
  f.creator.start();
  assert.deepEqual(browser.snapshot(), plain.api.snapshot());
  assert.deepEqual(browser.status(), plain.api.status());
  f.document.querySelector('#go').onclick();
  plain.domain.newEncounter();
  assert.deepEqual(browser.snapshot(), plain.api.snapshot());
  assert.equal(browser.selectAction('move'), plain.api.selectAction('move'));
  const targets = [];
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 10; x++) {
      assert.equal(browser.canTarget(x, y), plain.api.canTarget(x, y));
      if (browser.canTarget(x, y)) targets.push([x, y]);
    }
  }
  assert.ok(targets.length > 0);
  browser.act(...targets[0]);
  plain.api.act(...targets[0]);
  assert.deepEqual(browser.snapshot(), plain.api.snapshot());
  browser.endTurn();
  plain.api.endTurn();
  assert.deepEqual(browser.snapshot(), plain.api.snapshot());
  assert.deepEqual(f.calls.at(-1)[1], plain.api.snapshot());
});
