import assert from 'node:assert/strict';
import test from 'node:test';
import { createCommandCharacter } from '../../js/engine/command-character.mjs';
import { DEMO_HEROES } from '../../js/exploration/party-members.mjs';
import { createGameSession } from '../../js/engine/create-game-session.mjs';

function started() {
  let ports;
  createGameSession({ getStorage: () => ({ getItem: () => null, setItem() {} }), confirm: () => false }, options => {
    ports = options;
    return { mount() {}, render() {} };
  });
  const { sessionState, domain } = ports;
  sessionState.draft = DEMO_HEROES.map(hero => createCommandCharacter({ ...hero }, domain));
  assert.ok(sessionState.draft.every(Boolean), 'el grupo de demostración cumple las reglas de creación');
  domain.start();
  return { newEncounter: deployment => domain.newEncounter(deployment), get state() { return sessionState.state; } };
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
