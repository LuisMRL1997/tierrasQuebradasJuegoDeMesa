import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createSharedFight } from '../../js/exploration/shared-fight.mjs';

function setup(open) {
  const state = { phase: 'battle', returns: 0, reports: [] };
  const fight = createSharedFight({
    open, active: () => state.phase === 'battle', leave: () => {},
    back: () => state.returns++, report: error => state.reports.push(error.message)
  });
  return { state, fight };
}

test('al cerrarse la pantalla del combate compartido se vuelve al mapa', async () => {
  const { state, fight } = setup(async () => {});
  await fight.open();
  assert.equal(state.returns, 1);
  assert.equal(fight.holds(), false);
});

test('si la pantalla falla con el combate ya terminado, se vuelve al mapa sin aviso', async () => {
  const { state, fight } = setup(async () => {
    state.phase = 'victory';
    throw Error('sin combate');
  });
  await fight.open();
  assert.equal(state.returns, 1);
  assert.deepEqual(state.reports, []);
});

test('si falla con el combate en curso, se vuelve al mapa cuando otro jugador lo termina', async () => {
  const { state, fight } = setup(async () => { throw Error('sin pantalla'); });
  await fight.open();
  assert.deepEqual(state.reports, ['sin pantalla']);
  assert.equal(fight.holds(), true);
  assert.equal(state.returns, 0);
  state.phase = 'victory';
  fight.holds();
  assert.equal(state.returns, 1);
  assert.equal(fight.holds(), false);
});

test('la pantalla recargada se cierra si el combate termina antes o durante la carga', async () => {
  globalThis.window = {};
  globalThis.document = {
    documentElement: { dataset: {} }, querySelectorAll: () => [],
    defaultView: { MutationObserver: class { observe() {} } }
  };
  const nativeFetch = globalThis.fetch;
  try {
    await import('../../js/exploration/online-combat.mjs');
    const game = { phase: 'victory', exploration: { scenario: 'cueva-natural', combat: null } };
    const api = { view: () => ({ snapshot: { game } }), heroId: () => 'h0' };
    await window.tqOnlineCombat.start(api);

    game.phase = 'battle';
    game.exploration.combat = { encounter: 'ninguno' };
    globalThis.fetch = async url => {
      game.phase = 'victory';
      const text = await readFile(new URL(url, new URL('../../', import.meta.url)), 'utf8');
      return { ok: true, text: async () => text, json: async () => JSON.parse(text) };
    };
    await window.tqOnlineCombat.start(api);
    assert.equal(game.phase, 'victory', 'el mapa llegó a cargarse');
  } finally {
    globalThis.fetch = nativeFetch;
    delete globalThis.window;
    delete globalThis.document;
  }
});
