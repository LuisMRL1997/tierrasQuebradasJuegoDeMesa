import assert from 'node:assert/strict';
import test from 'node:test';
import { createCommandCharacter } from '../../js/engine/command-character.mjs';
import { DEMO_HEROES } from '../../js/exploration/party-members.mjs';
import { createState } from '../../js/exploration/state.mjs';
import { createGameSession } from '../../js/engine/create-game-session.mjs';
import { SaveRepository } from '../../js/storage/saves.mjs';

function started(storage = { getItem: () => null, setItem() {} }) {
  let ports;
  createGameSession({ getStorage: () => storage, confirm: () => false }, options => {
    ports = options;
    return { mount() {}, render() {} };
  });
  const { sessionState, domain } = ports;
  sessionState.draft = DEMO_HEROES.map(hero => createCommandCharacter({ ...hero }, domain));
  assert.ok(sessionState.draft.every(Boolean), 'el grupo de demostración cumple las reglas de creación');
  domain.start();
  return { domain, sessionState, newEncounter: deployment => domain.newEncounter(deployment), get state() { return sessionState.state; } };
}

test('newEncounter accepts walls and start cells chosen by the explored scenario', () => {
  const session = started();
  const deployment = {
    walls: [[5, 5]],
    party: [{ column: 0, row: 0 }, { column: 0, row: 1 }, { column: 0, row: 2 }],
    enemies: [{ column: 9, row: 7 }, { column: 9, row: 8 }, { column: 9, row: 9 }]
  };
  session.newEncounter(deployment);
  const { party, walls, enemies, phase } = session.state;
  assert.equal(phase, 'battle');
  assert.deepEqual(walls.map(({ x, y }) => [x, y]), deployment.walls);
  assert.equal(party.length, 3);
  assert.ok(enemies.length >= 1);
});

test('newEncounter without a deployment keeps the chapter layout', () => {
  const session = started();
  session.newEncounter();
  assert.ok(session.state.walls.length > 1);
});

test('the classic mode keeps the exploration stored inside a campaign', () => {
  const values = new Map();
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key)
  };
  const repository = new SaveRepository(storage);
  const exploration = createState('cazal-streets');
  const session = started(storage);
  const { state, domain, sessionState } = session;
  sessionState.desktop = { repo: repository };
  repository.write('real', { ...state, exploration }, 'Mi campaña');
  const opened = domain.openCampaign('real');
  assert.deepEqual(opened.exploration, exploration);
});
