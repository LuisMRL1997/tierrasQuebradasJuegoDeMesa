import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bindNavigation,
  renderCreator
} from '../../js/ui/navigation.mjs';

function fixture() {
  const elements = {
    '#rulesBtn': {},
    '#homeBtn': {},
    '#closeRules': {}
  };

  const calls = [];

  const context = {
    mode: 'combat',
    lastMode: 'combat',
    creating: false,
    state: {},
    confirmed: true,
    saved: true
  };

  const desktop = {
    shell: {
      page: 2,
      go: page => calls.push(['go', page]),
      show: (...args) => calls.push(['show', ...args])
    }
  };

  bindNavigation({
    $: selector => elements[selector],
    desktop,
    getMode: () => context.mode,
    getLastMode: () => context.lastMode,
    isCreating: () => context.creating,
    getState: () => context.state,
    setCreating: value => {
      context.creating = value;
    },
    setup: () => calls.push(['setup']),
    render: () => calls.push(['render']),
    rules: () => {
      context.lastMode = context.mode;
      context.mode = 'rules';
      calls.push(['rules']);
    },
    save: () => {
      calls.push(['save']);
      return context.saved;
    },
    confirm: () => {
      calls.push(['confirm']);
      return context.confirmed;
    }
  });

  return { elements, calls, context, desktop };
}

test('el manual conserva la pantalla y pagina de retorno', () => {
  for (const mode of ['combat', 'setup']) {
    const { elements, calls, context } = fixture();

    context.mode = mode;
    elements['#rulesBtn'].onclick();

    assert.equal(context.mode, 'rules');
    assert.deepEqual(calls[0], ['rules']);
    assert.equal(calls[1][0], 'show');
    assert.equal(calls[1][1], 'rules');

    elements['#closeRules'].onclick();

    assert.deepEqual(calls.slice(-2), [
      [mode === 'setup' ? 'setup' : 'render'],
      ['go', 2]
    ]);
  }
});

test('volver al archivo respeta la confirmacion y el guardado', () => {
  const { elements, calls, context } = fixture();

  context.creating = true;
  context.confirmed = false;

  elements['#homeBtn'].onclick();

  assert.deepEqual(calls, [['confirm']]);
  assert.equal(context.creating, true);

  calls.length = 0;
  context.confirmed = true;
  context.saved = false;

  elements['#homeBtn'].onclick();

  assert.deepEqual(calls, [['confirm'], ['save']]);
  assert.equal(context.creating, true);

  calls.length = 0;
  context.saved = true;

  elements['#homeBtn'].onclick();

  assert.deepEqual(calls, [
    ['confirm'],
    ['save'],
    ['setup']
  ]);

  assert.equal(context.creating, false);
});

test('el creador conserva las opciones y la navegacion entre pasos', () => {
  const root = {};
  const party = [{}];
  const calls = [];
  let options;

  const desktop = {
    creator: {
      hero: 1,
      show: value => {
        options = value;
      }
    },
    shell: {
      show: (...args) => calls.push(args)
    }
  };

  const prev = () => {};
  const next = () => {};
  const start = () => {};

  renderCreator({
    $: () => root,
    desktop,
    party,
    title: 'Expedicion',
    start
  });

  assert.equal(options.root, root);
  assert.equal(options.party, party);
  assert.equal(options.title, 'Expedicion');
  assert.equal(options.start, start);

  options.navigation('Atributos', prev, next);

  assert.equal(calls[0][0], 'creator:1Atributos');
  assert.equal(calls[0][2].length, 2);
  assert.equal(calls[0][2][0][1], prev);
  assert.equal(calls[0][2][1][1], next);

  options.navigation('Inicio', null, next);
  assert.equal(calls[1][2].length, 1);
  assert.equal(calls[1][2][0][1], next);

  options.navigation('Final', prev, null);
  assert.equal(calls[2][2].length, 1);
  assert.equal(calls[2][2][0][1], prev);
});
