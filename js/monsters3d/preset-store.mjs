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
    const stored = list();
    const sameName = stored.find(item => item.name === config.name
      && (item.id === config.id || item.id.startsWith(`${config.id}_`)));
    let id = sameName?.id ?? config.id;
    for (let copy = 2; !sameName && stored.some(item => item.id === id); copy++) {
      const suffix = `_${copy}`;
      id = `${config.id.slice(0, 64 - suffix.length).replace(/_$/, "")}${suffix}`;
    }
    const saved = normalizeModelConfig({ ...config, id });
    storage.setItem(presetStorageKey, JSON.stringify([...stored.filter(item => item.id !== id), saved]));
    return saved;
  }

  return { list, save };
}
