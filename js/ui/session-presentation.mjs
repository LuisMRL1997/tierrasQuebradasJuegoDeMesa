import {
  initializeNavigation,
  renderCampContext,
  renderLibrary,
  renderCreator
} from './navigation.mjs';

export function createSessionPresentation(dependencies) {
  const {
    $, document, platform, session, makeId, maps, portraits, escape,
    openCampaign, importCampaign, resetBattle, resetCreator, clearReport,
    report, render, setup, camp, getCreatorOptions, makeApprentice,
    save, rules, onSetupShown
  } = dependencies;

  function campContext() {
    const desktop = session.desktop;
    return renderCampContext({
      $, document, desktop, state: session.state, getState: () => session.state,
      expedition: session.expedition, campTab: session.campTab,
      setCampTab: value => { session.campTab = value; },
      camp, render
    });
  }

  function showLibrary(view = 'archive') {
    const desktop = session.desktop;
    session.mode = 'setup';
    session.creating = false;
    session.state = null;
    session.slot = null;
    desktop.overview = true;
    desktop.battle.reset();
    const create = () => {
      clearReport();
      session.creating = true;
      session.slot = makeId();
      session.expedition = 'Expedición de Cazal';
      session.draft = [makeApprentice()];
      resetCreator();
      showCreator();
    };
    if (desktop.adventure?.create) {
      desktop.adventure.create = false;
      create();
      return;
    }
    // Un combate empezado explorando se retoma en su escenario.
    const resume = slot => {
      if (desktop.adventure && session.state.phase === 'battle' && session.state.exploration?.combat) {
        desktop.adventure.enter(slot);
      } else render();
    };
    renderLibrary({
      $, view, back: desktop.homeMenu ? () => setup() : null, archive: showLibrary,
      desktop, maps, portraits, escape,
      create,
      open: campaign => {
        try {
          session.state = openCampaign(campaign.id);
          session.slot = campaign.id;
          session.expedition = campaign.title;
          session.selected = 'move';
          session.campTab = 'party';
          resetBattle();
          clearReport();
          resume(campaign.id);
        } catch {
          showLibrary();
          report('No se pudo abrir esta campaña.');
        }
      },
      importGame: (candidate, name) => {
        const { game, id } = importCampaign(candidate, name);
        session.slot = id;
        session.state = game;
        session.expedition = name;
        session.selected = 'move';
        session.campTab = 'party';
        resetBattle();
        clearReport();
        resume(id);
      }
    });
    onSetupShown?.();
  }

  function showCreator() {
    session.mode = 'setup';
    for (const player of session.draft) dependencies.normalizePlayer(player);
    renderCreator({ $, desktop: session.desktop, ...getCreatorOptions() });
    onSetupShown?.();
  }

  function mount(services) {
    session.desktop = services;
    initializeNavigation({
      $, desktop: services,
      getMode: () => session.mode,
      getLastMode: () => session.lastMode,
      isCreating: () => session.creating,
      getState: () => session.state,
      setCreating: value => { session.creating = value; },
      setup, render, rules, save,
      confirm: platform.confirm
    });
  }

  return Object.freeze({ campContext, showLibrary, showCreator, makeApprentice, mount });
}
