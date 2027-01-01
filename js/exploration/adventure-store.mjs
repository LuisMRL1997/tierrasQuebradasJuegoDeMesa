// Guardado de la exploración: viaja dentro del registro de la campaña local, junto a la partida.
// El grupo de demostración no crea campaña hasta su primer combate.
import { grantQuestRewards } from '../campaign/rewards.mjs';
import { collectSpoils } from '../campaign/spoils.mjs';
import { DEMO_CAMPAIGN, battleOutcome } from './campaign.mjs';
import { parseState, STORAGE_KEY } from './state.mjs';

export function createAdventureStore(getStorage, repository) {
  const keyOf = group => `${STORAGE_KEY}:${group}`;
  const slotOf = group => (group === 'demo' ? DEMO_CAMPAIGN : group);
  const game = group => {
    try { return repository.read(slotOf(group)); } catch { return null; }
  };
  const write = (group, next) => {
    const title = repository.list().find(cover => cover.id === slotOf(group))?.title ?? 'Expedición';
    repository.write(slotOf(group), next, title);
  };
  const api = {
    slotOf,
    game,
    lastGroup() { try { return JSON.parse(getStorage().getItem(STORAGE_KEY))?.group ?? null; } catch { return null; } },
    load(group) {
      const embedded = game(group)?.exploration;
      const text = embedded ? JSON.stringify(embedded) : getStorage().getItem(keyOf(group));
      if (!text) return null;
      const state = parseState(text);
      // Fuera de una campaña no hay victorias reales: las de práctica de versiones anteriores no cuentan.
      return embedded ? state : { ...state, encounters: [] };
    },
    save(group, state) {
      const campaign = game(group);
      // Recorrer una expedición clásica derrotada no la convierte: su refugio aún permite reintentar.
      if (campaign && (campaign.exploration || campaign.phase !== 'lost')) {
        const next = { ...campaign, exploration: state };
        const granted = grantQuestRewards(next, state);
        write(group, next);
        return granted;
        getStorage().removeItem(keyOf(group));
      } else getStorage().setItem(keyOf(group), JSON.stringify(state));
      getStorage().setItem(STORAGE_KEY, JSON.stringify({ group }));
    },
    // Cambia la partida sin tocar la aventura guardada dentro de ella.
    update(group, next) { write(group, { ...next, exploration: game(group)?.exploration ?? next.exploration }); },
    // Reiniciar solo borra la aventura; una campaña real conserva su progreso.
    clear(group) {
      getStorage().removeItem(keyOf(group));
      if (group === 'demo') repository.remove(DEMO_CAMPAIGN);
      else if (game(group)?.exploration) {
        const { exploration, ...rest } = game(group);
        write(group, rest);
      }
    },
    // Las bajas duran hasta que el siguiente encuentro restablece al grupo, según el motor.
    fallen(group) {
      const campaign = game(group);
      if (!['victory', 'won'].includes(campaign?.phase)) return new Set();
      return new Set(campaign.party.flatMap((unit, index) => (unit.hp > 0 ? [] : [`p${index + 1}`])));
    },
    // Desenlace del combate anotado por la exploración en la campaña.
    outcome(group) {
      const campaign = game(group);
      const combat = campaign?.exploration?.combat;
      const result = combat?.encounterId ? battleOutcome(campaign, combat) : null;
      // El botín se anota antes de desligar el combate: una recarga no lo pierde ni lo repite.
      if (result?.won && campaign.encounterId === combat.encounterId && collectSpoils(campaign, combat)) write(group, campaign);
      // Solo la campaña conoce el combate que se anotó al empezar.
      return result?.pending ? { ...result, combat } : result;
    }
  };
  return api;
}
