// Fichas guardadas por el usuario en el visor; lo almacenado se trata como texto no fiable.
import { normalizeCreatureConfig } from "../creatures3d/schema.mjs";
import { normalizeMonsterConfig } from "./schema.mjs";

export const presetStorageKey = "tq3d:presets";

export const normalizeModelConfig = input => input !== null && typeof input === "object" && Object.hasOwn(input, "base")
  ? normalizeMonsterConfig(input) : normalizeCreatureConfig(input);

export function createPresetStore(storage) {
  function list() {
    let stored;
    try {
      stored = JSON.parse(storage.getItem(presetStorageKey) ?? "[]");
    } catch {
      return [];
    }
    return (Array.isArray(stored) ? stored : []).flatMap(input => {
      try {
        return [normalizeModelConfig(input)];
      } catch {
        return [];
      }
    });
  }

  function save(input) {
    const config = normalizeModelConfig(input);
    const others = list().filter(item => item.id !== config.id);
    storage.setItem(presetStorageKey, JSON.stringify([...others, config]));
    return config;
  }

  return { list, save };
}
