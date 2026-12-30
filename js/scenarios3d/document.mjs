// Operaciones del editor sobre un mapa, con deshacer y rehacer. No toca el DOM.
import { resolveEntry } from './collision.mjs';
import { validateMap } from './schema.mjs';

export const EDITABLE = Object.freeze([
  'objects', 'terrain', 'colliders', 'spawns', 'npcs', 'interactions', 'transitions', 'combatZones'
]);
const HISTORY = 80;

export function blankMap() {
  return validateMap({
    version: 1, id: 'mapa-nuevo', name: 'Mapa nuevo', size: { width: 16, depth: 12 },
    spawns: [{ id: 'inicio', x: 0, z: 0 }]
  });
}

export function createMapDocument(initial = blankMap()) {
  let map = validateMap(initial);
  const past = [];
  const future = [];

  // Cada cambio se valida entero: uno no válido lanza y deja el mapa como estaba.
  function change(mutate) {
    const draft = structuredClone(map);
    const result = mutate(draft);
    const next = validateMap(draft);
    past.push(map);
    if (past.length > HISTORY) past.shift();
    future.length = 0;
    map = next;
    return result;
  }

  function nextId(draft, key, base) {
    const taken = new Set(draft[key].map(item => item.id));
    let index = 1;
    while (taken.has(`${base}-${index}`)) index++;
    return `${base}-${index}`;
  }

  const locate = (draft, ref) => draft[ref.key][ref.index];

  return {
    get map() { return map; },
    get canUndo() { return past.length > 0; },
    get canRedo() { return future.length > 0; },
    get: ref => (ref ? map[ref.key][ref.index] : undefined),
    change,
    load(next) {
      const valid = validateMap(next);
      change(draft => {
        delete draft.combat;
        Object.assign(draft, valid);
      });
    },
    add(key, item) {
      return change(draft => {
        const entry = { ...item };
        if (key !== 'terrain') entry.id = nextId(draft, key, (item.type ?? key).replace(/_/g, '-').toLowerCase());
        draft[key].push(entry);
        return { key, index: draft[key].length - 1 };
      });
    },
    update(ref, patch) {
      change(draft => {
        const item = locate(draft, ref);
        for (const [name, value] of Object.entries(patch)) {
          if (value === undefined) delete item[name];
          else item[name] = value;
        }
      });
    },
    remove(ref) {
      change(draft => {
        const [removed] = draft[ref.key].splice(ref.index, 1);
        if (ref.key === 'interactions') {
          for (const npc of draft.npcs) if (npc.interaction === removed.id) delete npc.interaction;
        }
      });
    },
    duplicate(ref) {
      const item = map[ref.key][ref.index];
      return this.add(ref.key, { ...structuredClone(item), x: item.x + 0.5, z: item.z + 0.5 });
    },
    sizeOf(object) {
      return object.size ?? [...resolveEntry(map, object.type).size];
    },
    undo() {
      if (!past.length) return false;
      future.push(map);
      map = past.pop();
      return true;
    },
    redo() {
      if (!future.length) return false;
      past.push(map);
      map = future.pop();
      return true;
    }
  };
}
