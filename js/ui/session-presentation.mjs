import {
  initializeNavigation,
  renderCampContext,
  renderLibrary,
  renderCreator
} from './navigation.mjs';

export function createSessionPresentation(dependencies) {
  const {
    $, document, platform, getDesktop, setDesktop, getState, setState,
    getMode, setMode, getCreating, setCreating, getDraft, setDraft,
    getSlot, setSlot, getExpedition, setExpedition, getCampTab, setCampTab,
    getSelected, setSelected, getLastMode, makeId, maps, portraits, escape,
    openCampaign, importCampaign, resetBattle, resetCreator, clearReport,
    report, render, setup, camp, getCreatorOptions, makeApprentice,
    save, rules
  } = dependencies;

  function campContext() {
    const desktop = getDesktop();
    return renderCampContext({
      $, document, desktop, state: getState(), getState,
      expedition: getExpedition(), campTab: getCampTab(), setCampTab,
      camp, render
    });
  }

  function showLibrary(view = 'archive') {
    const desktop = getDesktop();
    setMode('setup');
    setCreating(false);
    setState(null);
    setSlot(null);
    desktop.overview = true;
    desktop.battle.reset();
    renderLibrary({
      $, view, back: desktop.homeMenu ? () => setup() : null, archive: showLibrary,
      desktop, maps, portraits, escape,
      create: () => {
        clearReport();
        setCreating(true);
        setSlot(makeId());
        setExpedition('Expedición de Cazal');
        setDraft([makeApprentice()]);
        resetCreator();
        showCreator();
      },
      open: campaign => {
        try {
          setState(openCampaign(campaign.id));
          setSlot(campaign.id);
          setExpedition(campaign.title);
          setSelected('move');
          setCampTab('party');
          resetBattle();
          clearReport();
          render();
        } catch {
          showLibrary();
          report('No se pudo abrir esta campaña.');
        }
      },
      importGame: (candidate, name) => {
        const { game, id } = importCampaign(candidate, name);
        setSlot(id);
        setState(game);
        setExpedition(name);
        setSelected('move');
        setCampTab('party');
        resetBattle();
        clearReport();
        render();
      }
    });
  }

  function showCreator() {
    setMode('setup');
    for (const player of getDraft()) dependencies.normalizePlayer(player);
    renderCreator({ $, desktop: getDesktop(), ...getCreatorOptions() });
  }

  function mount(services) {
    setDesktop(services);
    initializeNavigation({
      $, desktop: services,
      getMode, getLastMode,
      isCreating: getCreating,
      getState,
      setCreating,
      setup, render, rules, save,
      confirm: platform.confirm
    });
  }

  return Object.freeze({ campContext, showLibrary, showCreator, makeApprentice, mount });
}
