// Consultas del motor que necesita el explorador, sin vista ni almacenamiento.
import { createGameSession } from '../engine/create-game-session.mjs';

export function createCampaignRules() {
  let ports;
  createGameSession({ getStorage: () => ({ getItem: () => null, setItem() {} }), confirm: () => false }, options => {
    ports = options;
    return { mount() {}, render() {} };
  });
  const { sessionState, domain } = ports;
  const use = game => { sessionState.state = structuredClone(game); return sessionState.state; };
  return {
    // Descansar es voluntario: devuelve la partida con el grupo repuesto.
    rest(game) {
      const state = use(game);
      if (state.phase === 'battle') throw new Error('No se puede descansar durante un combate.');
      if (state.phase === 'lost') throw new Error('La campaña ha terminado.');
      for (const unit of state.party) {
        const wasBroken = unit.armorBroken;
        if (wasBroken) unit.armorBroken = false;
        const stats = domain.getStats(unit);
        Object.assign(unit, { hp: stats.hp, fv: stats.fv, armorDur: stats.dur });
        if (wasBroken) unit.armor = stats.armor;
      }
      return state;
    },
    queries(game) {
      const state = use(game);
      return {
        hasPendingTalents: subset => domain.campOperations.hasPendingTalents(
          { party: state.party.filter(unit => subset.party.some(item => item.id === unit.id)) }),
        skillPoints: unit => domain.wisdomFree(state.party.find(item => item.id === unit.id))
      };
    }
  };
}
