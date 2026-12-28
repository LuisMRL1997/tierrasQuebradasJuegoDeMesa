import test from 'node:test';
import assert from 'node:assert/strict';
import {createSessionCombatContext} from '../../js/engine/session-combat-context.mjs';
import {createSessionState} from '../../js/systems/session-state.mjs';
import {createCampaignSessionOperations} from '../../js/systems/campaign-session-operations.mjs';

test('la proyección de combate conserva los permisos y las lecturas diferidas', () => {
  const session = createSessionState();
  let rules, reads = 0;
  let delegate = () => 'original';
  const context = createSessionCombatContext(session, () => {
    reads++;
    return rules;
  }, {
    get hurt() { return delegate; }
  }, {});
  assert.equal(reads, 0);
  rules = {RT: {test: true}};
  assert.equal(context.RT, rules.RT);
  assert.equal(reads, 1);
  session.state = {phase: 'battle'};
  assert.equal(context.state, session.state);
  assert.throws(() => { context.state = null; }, TypeError);
  context.aim44 = 'e0';
  assert.equal(session.aim44, 'e0');
  delegate = () => 'actual';
  assert.equal(context.hurt(), 'actual');
});

test('la proyección rechaza puertos duplicados sin evaluar sus accesores', () => {
  assert.throws(() => createSessionCombatContext(createSessionState(), () => {
    assert.fail('lectura anticipada');
  }, {
    get state() { assert.fail('lectura anticipada'); }
  }, {}), /Dependencia de combate duplicada: state/);
});

test('la inicialización temporal restaura la campaña vigente incluso si falla', () => {
  const session = createSessionState({state: {phase: 'camp'}});
  const active = session.state;
  const candidate = {phase: 'battle'};
  const operations = createCampaignSessionOperations(session, {}, () => ({
    initDisplayNames(game) {
      assert.equal(session.state, candidate);
      return game;
    },
    initializeProgression() {
      throw new Error('inicialización fallida');
    }
  }));
  assert.throws(() => operations.initState(candidate), /inicialización fallida/);
  assert.equal(session.state, active);
});

test('la inicialización consulta la partida temporal y devuelve el resultado sin cambiar de sesión', () => {
  const session = createSessionState({state: {phase: 'camp'}});
  const active = session.state;
  const candidate = {phase: 'battle'};
  const operations = createCampaignSessionOperations(session, {}, () => ({
    initDisplayNames(game) { return game; },
    initializeProgression(game) {
      assert.equal(session.state, candidate);
      game.initialized = true;
      return game;
    }
  }));
  assert.equal(operations.initState(candidate), candidate);
  assert.equal(candidate.initialized, true);
  assert.equal(session.state, active);
});
