import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionPresentation } from '../../js/ui/session-presentation.mjs';

function fixture() {
  const calls = [];
  const context = {
    state: null,
    mode: 'battle',
    creating: false,
    draft: [],
    slot: null,
    expedition: '',
    campTab: 'shop',
    selected: 'hit',
    desktop: {
      overview: false,
      homeMenu: null,
      battle: { reset: () => calls.push('battle.reset') },
      creator: {
        reset: () => calls.push('creator.reset'),
        show: options => calls.push(['creator.show', options])
      },
      shell: {
        report: message => calls.push(['report', message]),
        show: (...args) => calls.push(['shell.show', ...args])
      },
      library: options => { libraryOptions = options; }
    }
  };
  let libraryOptions;
  const presentation = createSessionPresentation({
    $: () => ({}),
    document: {},
    platform: { confirm: () => true },
    getDesktop: () => context.desktop,
    setDesktop: value => { context.desktop = value; },
    getState: () => context.state,
    setState: value => { context.state = value; },
    getMode: () => context.mode,
    setMode: value => { context.mode = value; },
    getCreating: () => context.creating,
    setCreating: value => { context.creating = value; },
    getDraft: () => context.draft,
    setDraft: value => { context.draft = value; },
    getSlot: () => context.slot,
    setSlot: value => { context.slot = value; },
    getExpedition: () => context.expedition,
    setExpedition: value => { context.expedition = value; },
    getCampTab: () => context.campTab,
    setCampTab: value => { context.campTab = value; },
    getSelected: () => context.selected,
    setSelected: value => { context.selected = value; },
    getLastMode: () => 'setup',
    makeId: () => 'campaign-2',
    maps: [],
    portraits: [],
    escape: value => value,
    openCampaign: id => ({ id }),
    importCampaign: (candidate, name) => ({ game: candidate, id: 'imported-1', name }),
    resetBattle: () => calls.push('battle.reset'),
    resetCreator: () => calls.push('creator.reset'),
    clearReport: () => calls.push(['report', '']),
    report: message => calls.push(['report', message]),
    render: () => calls.push('render'),
    setup: () => calls.push('setup'),
    camp: () => calls.push('camp'),
    makeApprentice: () => ({ name: 'Aprendiz' }),
    normalizePlayer: player => calls.push(['normalize', player]),
    getCreatorOptions: () => ({}),
    save: () => true,
    rules: () => calls.push('rules')
  });
  const show = presentation.showLibrary;
  return { calls, context, presentation, get libraryOptions() { return libraryOptions; }, show };
}

test('crear una campaña inicia el creador con una sesión nueva', () => {
  const instance = fixture();
  const { calls, context, show } = instance;
  show();
  instance.libraryOptions.create();
  assert.equal(context.mode, 'setup');
  assert.equal(context.state, null);
  assert.equal(context.creating, true);
  assert.equal(context.slot, 'campaign-2');
  assert.equal(context.draft.length, 1);
  assert.equal(context.expedition, 'Expedición de Cazal');
  assert.ok(calls.includes('battle.reset'));
  assert.ok(calls.includes('creator.reset'));
});

test('el controlador expone fábricas de sesión independientes', () => {
  const first = fixture().presentation;
  const second = fixture().presentation;
  assert.notEqual(first, second);
  assert.deepEqual(first.makeApprentice(), { name: 'Aprendiz' });
});

test('abrir e importar campañas actualiza la sesión y la vista de refugio', () => {
  const instance = fixture();
  instance.show();
  instance.libraryOptions.open({ id: 'existing-1', title: 'La frontera' });
  assert.deepEqual(instance.context.state, { id: 'existing-1' });
  assert.equal(instance.context.slot, 'existing-1');
  assert.equal(instance.context.expedition, 'La frontera');
  assert.equal(instance.context.selected, 'move');
  assert.equal(instance.context.campTab, 'party');

  const imported = { phase: 'camp' };
  instance.libraryOptions.importGame(imported, 'Nueva expedición');
  assert.equal(instance.context.state, imported);
  assert.equal(instance.context.slot, 'imported-1');
  assert.equal(instance.context.expedition, 'Nueva expedición');
  assert.ok(instance.calls.filter(call => call === 'render').length >= 2);
});
