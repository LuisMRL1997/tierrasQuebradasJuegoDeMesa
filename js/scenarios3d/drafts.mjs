// Borradores del editor en el dispositivo, separados de las campañas guardadas.
import { parseMap, serializeMap } from './schema.mjs';

const PREFIX = 'tq:map-draft:';
export const PREFABS_KEY = 'tq:map-prefabs';

export function createDraftStore(storage) {
  return {
    list() {
      return Array.from({ length: storage.length }, (_, index) => storage.key(index))
        .filter(key => key.startsWith(PREFIX)).map(key => key.slice(PREFIX.length)).sort();
    },
    save(map) {
      storage.setItem(PREFIX + map.id, serializeMap(map));
    },
    load(id) {
      const text = storage.getItem(PREFIX + id);
      if (text === null) throw new Error(`No hay borrador «${id}».`);
      return parseMap(text);
    },
    remove(id) {
      storage.removeItem(PREFIX + id);
    }
  };
}
