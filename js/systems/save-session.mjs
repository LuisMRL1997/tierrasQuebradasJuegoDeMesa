import { SaveRepository, LEGACY_SAVE_KEY } from '../storage/saves.mjs';

export { LEGACY_SAVE_KEY };

export function createSaveSession({
  getSession, getRepository, getStorage, makeId, maps, initState, validImport,
  syncPartyAura, ecoRestore, resolveResonance, checkLinks, report
}) {
  const legacy = new SaveRepository(getStorage);

  function save() {
    // Estas operaciones precedían a la escritura, incluso si esta fallaba.
    syncPartyAura();
    ecoRestore();
    resolveResonance();
    checkLinks();
    try {
      const { state, slot, expedition, desktopActive } = getSession();
      if (desktopActive) {
        if (!slot) return false;
        getRepository().write(slot, state, expedition);
      } else {
        legacy.writeLegacy(state);
      }
      return true;
    } catch {
      report('No se pudo guardar. Exporta una copia antes de salir.');
      return false;
    }
  }

  function load() {
    try {
      const { desktopActive, creating, slot } = getSession();
      if (desktopActive && creating) return null;
      const game = desktopActive ? getRepository().read(slot) : legacy.readLegacy();
      // La carga local conserva sus requisitos históricos, distintos de importar.
      return game && Array.isArray(game.party) && game.stage >= 0 &&
        game.stage < maps.length ? initState(game) : null;
    } catch {
      return null;
    }
  }

  function openCampaign(id) {
    return initState(getRepository().read(id));
  }

  function importCampaign(candidate, name) {
    if (!validImport(candidate)) {
      throw Error('No se pudo importar: no es una partida compatible con esta versión.');
    }
    const game = initState(candidate);
    const id = makeId();
    try {
      getRepository().write(id, game, name);
    } catch {
      throw Error('La partida es válida, pero no se pudo guardar. Libera espacio en el navegador e inténtalo de nuevo.');
    }
    return { game, id };
  }

  return { save, load, openCampaign, importCampaign };
}

export function serializeCampaign(game) {
  return JSON.stringify(game, null, 2);
}
