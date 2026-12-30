// Guardado de la exploración: cada grupo conserva su aventura y se recuerda el último que jugó.
import { endCombat, parseState, STORAGE_KEY } from './state.mjs';

export function createAdventureStore(getStorage) {
  const keyOf = group => `${STORAGE_KEY}:${group}`;
  return {
    lastGroup() {
      try {
        return JSON.parse(getStorage().getItem(STORAGE_KEY))?.group ?? null;
      } catch {
        return null;
      }
    },
    load(group) {
      const text = getStorage().getItem(keyOf(group));
      // Un combate interrumpido por recargar la página queda pendiente.
      return text ? endCombat(parseState(text), false) : null;
    },
    save(group, state) {
      getStorage().setItem(keyOf(group), JSON.stringify(state));
      getStorage().setItem(STORAGE_KEY, JSON.stringify({ group }));
    },
    clear(group) {
      getStorage().removeItem(keyOf(group));
    }
  };
}
