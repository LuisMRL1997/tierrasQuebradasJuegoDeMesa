import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionContexts, createSessionState } from '../../js/systems/session-state.mjs';

test('cada instancia mantiene su estado de campaña y presentación aislado', () => {
  const firstState = createSessionState();
  const secondState = createSessionState();
  const first = createSessionContexts(firstState);
  const second = createSessionContexts(secondState);

  first.persistence.state = { phase: 'camp', party: [{ name: 'Ada' }] };
  first.presentation.mode = 'camp';
  first.presentation.draft[0].name = 'Bera';

  assert.equal(first.combat.state.party[0].name, 'Ada');
  assert.equal(first.player.draft[0].name, 'Bera');
  assert.equal(second.combat.state, null);
  assert.equal(second.presentation.mode, 'setup');
  assert.equal(second.player.draft[0].name, 'Kevin');
});

test('los contextos observan los reemplazos de partida y las selecciones vigentes', () => {
  const session = createSessionState();
  const contexts = createSessionContexts(session);
  const loaded = { phase: 'battle', party: [{ name: 'Ada' }] };

  contexts.persistence.state = loaded;
  contexts.presentation.selected = 'charge';
  assert.equal(contexts.player.state, loaded);
  assert.equal(contexts.combat.state, loaded);
  assert.equal(contexts.presentation.selected, 'charge');
  session.auraLoading = { id: 'p0' };
  session.ecoCtx = { source: 'borrowed' };
  session.acRawVision = 2;
  assert.deepEqual(contexts.player.loading, { id: 'p0' });
  assert.deepEqual(contexts.player.echo, { source: 'borrowed' });
  assert.equal(contexts.player.rawVision, 2);

  contexts.presentation.mode = 'rules';
  contexts.presentation.draft = [{ name: 'Bera' }];
  assert.equal(session.mode, 'rules');
  assert.equal(contexts.player.draft[0].name, 'Bera');
});

test('cada contexto expone solo los campos de su responsabilidad', () => {
  const contexts = createSessionContexts(createSessionState());
  assert.deepEqual(Object.keys(contexts.combat).slice(0, 5), [
    'state', 'selected', 'repairAllowed', 'repairAction', 'restAction'
  ]);
  assert.ok(Object.hasOwn(contexts.combat, 'echoRealTarget'));
  assert.deepEqual(Object.keys(contexts.damage), [
    'state', 'starTarget58', 'echoRealTarget', 'evImpact', 'evPeriodic', 'wildPeriodic', 'normContext', 'baChallengeAttacker', 'evSuppressStructureCharge',
    'echoAttacker', 'echoMagic', 'turretActive58', 'source40', 'action24'
  ]);
  assert.deepEqual(Object.keys(contexts.enemyAI), ['state']);
  assert.deepEqual(Object.keys(contexts.persistence), ['state', 'slot', 'expedition', 'creating']);
  assert.deepEqual(Object.keys(contexts.presentation), [
    'state', 'desktop', 'mode', 'selected', 'draft', 'creating', 'slot', 'expedition', 'campTab', 'lastMode'
  ]);
  assert.deepEqual(Object.keys(contexts.player), ['state', 'draft', 'loading', 'echo', 'rawVision']);
  assert.deepEqual(Object.keys(contexts.periodic), ['state', 'wildPoisonKiller', 'wildPeriodic', 'evSuppressStructureCharge']);
  assert.equal(Object.getOwnPropertyDescriptor(contexts.damage, 'state').set, undefined);
  assert.equal(Object.getOwnPropertyDescriptor(contexts.enemyAI, 'state').set, undefined);
  assert.equal(typeof Object.getOwnPropertyDescriptor(contexts.persistence, 'state').set, 'function');
  assert.equal(Object.getOwnPropertyDescriptor(contexts.persistence, 'slot').set, undefined);
  assert.equal(Object.getOwnPropertyDescriptor(contexts.presentation, 'lastMode').set, undefined);
  assert.equal(typeof Object.getOwnPropertyDescriptor(contexts.periodic, 'wildPeriodic').set, 'function');
});


test('la supresion de Resonancia se comparte sin comunicar sesiones', () => {
  const first = createSessionContexts(createSessionState());
  const second = createSessionContexts(createSessionState());

  assert.equal(first.damage.evSuppressStructureCharge, false);
  assert.equal(second.damage.evSuppressStructureCharge, false);

  first.periodic.evSuppressStructureCharge = true;

  assert.equal(first.damage.evSuppressStructureCharge, true);
  assert.equal(second.damage.evSuppressStructureCharge, false);

  first.periodic.evSuppressStructureCharge = false;

  assert.equal(first.damage.evSuppressStructureCharge, false);

  for (const context of ['enemyAI', 'persistence', 'presentation', 'player']) {
    assert.equal(
      Object.hasOwn(first[context], 'evSuppressStructureCharge'),
      false
    );
  }
});
