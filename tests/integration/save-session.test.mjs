import test from 'node:test';
import assert from 'node:assert/strict';
import { SaveRepository } from '../../js/storage/saves.mjs';
import { createSaveSession, LEGACY_SAVE_KEY, serializeCampaign } from '../../js/systems/save-session.mjs';

const fixture = { stage: 0, phase: 'battle', party: [{ name: 'Ada', cls: 'barbaro', portrait: 1 }] };

function setup() {
  const events = [];
  const data = new Map();
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem(key, value) {
      events.push('write:' + key);
      if (storage.full) throw Error('QuotaExceededError');
      data.set(key, value);
    }
  };
  const repo = new SaveRepository(storage);
  const context = { state: structuredClone(fixture), slot: 'one', expedition: 'Primera', desktopActive: false, creating: false };
  const deps = {
    getSession: () => context,
    getRepository: () => repo,
    getStorage: () => storage,
    makeId: () => 'imported',
    maps: [{}],
    initState: game => {
      events.push('init');
      return { ...game, initialized: true };
    },
    validImport: game => {
      events.push('validate');
      return game.valid === true;
    },
    syncPartyAura: () => events.push('aura'),
    ecoRestore: () => events.push('eco'),
    resolveResonance: () => events.push('resonance'),
    checkLinks: () => events.push('links'),
    report: message => events.push(message)
  };
  return { context, repo, storage, data, events, deps, session: createSaveSession(deps) };
}

test('el guardado heredado conserva la clave, el JSON y el orden de preparación', () => {
  const { session, context, events, data } = setup();
  assert.equal(session.save(), true);
  assert.deepEqual(events, ['aura', 'eco', 'resonance', 'links', 'write:' + LEGACY_SAVE_KEY]);
  assert.equal(data.get(LEGACY_SAVE_KEY), JSON.stringify(context.state));
  assert.deepEqual(session.load(), { ...context.state, initialized: true });
  assert.equal(events.at(-1), 'init');
  assert.equal(events.includes('validate'), false);
  assert.equal(serializeCampaign(context.state), JSON.stringify(fixture, null, 2));
});

test('la carga conserva sus requisitos históricos y no inicializa datos ilegibles', () => {
  const { session, context, data, events } = setup();
  assert.equal(session.load(), null);
  for (const raw of ['{', '{}', JSON.stringify({ ...fixture, stage: 1 })]) {
    data.set(LEGACY_SAVE_KEY, raw);
    assert.equal(session.load(), null);
  }
  assert.deepEqual(events, []);
  context.desktopActive = true;
  context.creating = true;
  assert.equal(session.load(), null);
});

test('la sesión consulta la campaña vigente y el creador no lee partidas anteriores', () => {
  const { session, context, repo } = setup();
  context.desktopActive = true;
  assert.equal(session.save(), true);
  context.slot = 'two';
  context.expedition = 'Segunda';
  context.state = { ...fixture, round: 9 };
  assert.equal(session.save(), true);
  assert.deepEqual(repo.read('one'), fixture);
  assert.equal(repo.read('two').round, 9);
  context.creating = true;
  assert.equal(session.load(), null);
  context.creating = false;
  assert.equal(session.load().round, 9);
  assert.deepEqual(session.openCampaign('one'), { ...fixture, initialized: true });
  assert.equal(context.slot, 'two');
  assert.equal(context.state.round, 9);
});

test('importar valida antes de escribir y solo devuelve el resultado tras un guardado correcto', () => {
  const { session, context, repo, events, storage } = setup();
  context.desktopActive = true;
  const active = context.state;
  assert.throws(() => session.importCampaign(fixture, 'Copia'), /no es una partida compatible/);
  assert.deepEqual(events, ['validate']);
  const candidate = { ...fixture, valid: true };
  const result = session.importCampaign(candidate, 'Copia');
  assert.deepEqual(events.slice(1), ['validate', 'init', 'write:tq:campaign:imported']);
  assert.deepEqual(result, { id: 'imported', game: { ...candidate, initialized: true } });
  assert.deepEqual(repo.read(result.id), result.game);
  storage.full = true;
  assert.throws(() => session.importCampaign({ ...candidate, round: 3 }, 'Otra'), /no se pudo guardar/);
  assert.deepEqual(repo.read(result.id), result.game);
  assert.equal(context.state, active);
});

test('el guardado informa del fallo sin ocultar errores de preparación ni sobrescribir datos', () => {
  const { session, context, storage, repo, events, deps } = setup();
  context.desktopActive = true;
  context.slot = null;
  assert.equal(session.save(), false);
  assert.deepEqual(events, ['aura', 'eco', 'resonance', 'links']);
  context.slot = 'one';
  assert.equal(session.save(), true);
  context.state = { ...fixture, round: 10 };
  storage.full = true;
  assert.equal(session.save(), false);
  assert.match(events.at(-1), /No se pudo guardar/);
  assert.deepEqual(repo.read('one'), fixture);
  const broken = createSaveSession({ ...deps, syncPartyAura: () => { throw Error('aura'); } });
  assert.throws(() => broken.save(), /aura/);
});
