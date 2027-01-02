export const SAVE_KEY = 'tq:realtime:cazal:1';

export function createRealtimeStore(storage) {
  return {
    load() {
      const raw = storage.getItem(SAVE_KEY);
      if (raw === null) return {};
      const state = JSON.parse(raw);
      if (!state || !Array.isArray(state.defeated) || !state.defeated.every(id => typeof id === 'string')
        || !Number.isSafeInteger(state.coins) || state.coins < 0) throw new Error('Partida experimental no válida.');
      return state;
    },
    save(state) { storage.setItem(SAVE_KEY, JSON.stringify(state)); },
    reset() { storage.removeItem(SAVE_KEY); }
  };
}
