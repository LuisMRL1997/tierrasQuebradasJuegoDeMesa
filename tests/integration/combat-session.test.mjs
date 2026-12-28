import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../../js/game.mjs';
import {openInternalGameSession} from '../../js/systems/game-session-api.mjs';
import {fixture} from '../helpers/game-fixture.mjs';
import {createCombatSession} from '../helpers/combat-session.mjs';

test('el acceso interno de integración no amplía la API pública', () => {
  const ordinary = createGame(fixture().platform);
  const {api, internal} = openInternalGameSession(createGame, fixture().platform);
  assert.deepEqual(Reflect.ownKeys(api), Reflect.ownKeys(ordinary));
  assert.ok(Object.isFrozen(api));
  assert.ok(internal.combatClassContext);
  internal.viewContext.state = {phase:'battle',party:[]};
  assert.equal(api.snapshot().phase, 'battle');
  assert.equal(ordinary.snapshot(), null);
});

test('la sesión de regresiones mantiene los accesores vivos y aislados', () => {
  const first = createCombatSession();
  const second = createCombatSession();
  first.state = {phase:'battle',party:[]};
  first.selected = 'hit';
  first.draft = [];
  first.render = () => 'stub';
  assert.equal(first.combatClassContext.state, first.state);
  assert.equal(first.combatClassContext.selected, 'hit');
  assert.equal(first.combatClassContext.render(), 'stub');
  assert.equal(second.state, null);
  assert.equal(second.selected, 'move');
  assert.notEqual(first.draft, second.draft);
});
