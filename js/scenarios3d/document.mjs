// Operaciones del editor sobre un mapa, con deshacer y rehacer. No toca el DOM.
import { resolveEntry } from './collision.mjs';
import { validateMap } from './schema.mjs';

export const EDITABLE = Object.freeze([
  'objects', 'terrain', 'colliders', 'spawns', 'npcs', 'interactions', 'transitions', 'combatZones', 'pois', 'connections'
]);
const HISTORY = 80;
const TURNABLE = ['objects', 'spawns', 'npcs', 'pois'];

export const tidy = value => Math.round(value * 1000) / 1000 + 0;

export function centreOf(items) {
  const middle = axis => (Math.min(...items.map(item => item[axis])) + Math.max(...items.map(item => item[axis]))) / 2;
  return { x: middle('x'), z: middle('z') };
}

// Las referencias son índices: tras un cambio solo siguen valiendo las que apuntan al mismo elemento.
export const keptRefs = (before, after, refs) => refs.filter(({ key, index }) =>
  before[key][index]?.id !== undefined && before[key][index].id === after[key][index]?.id);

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
    removeMany(refs) {
      change(draft => {
        const ordered = [...refs].sort((a, b) => b.index - a.index);
        for (const { key, index } of ordered) {
          const [removed] = draft[key].splice(index, 1);
          if (key === 'interactions') {
            for (const npc of draft.npcs) if (npc.interaction === removed.id) delete npc.interaction;
          }
        }
      });
    },
    // Desplaza, gira o amplía varias piezas a la vez alrededor del centro del grupo, en un solo paso.
    transform(refs, { dx = 0, dz = 0, turn = 0, factor = 1 }) {
      change(draft => {
        const items = refs.map(ref => locate(draft, ref));
        const centre = centreOf(items);
        const angle = turn * Math.PI / 180;
        const floor = Math.min(...items.map(item => item.y ?? 0));
        items.forEach((item, position) => {
          const x = (item.x - centre.x) * factor;
          const z = (item.z - centre.z) * factor;
          item.x = tidy(centre.x + Math.cos(angle) * x + Math.sin(angle) * z + dx);
          item.z = tidy(centre.z - Math.sin(angle) * x + Math.cos(angle) * z + dz);
          if (turn && TURNABLE.includes(refs[position].key)) item.rotation = ((item.rotation ?? 0) + turn) % 360;
          if (factor !== 1) {
            item.scale = tidy((item.scale ?? 1) * factor);
            const height = item.y ?? 0;
            const raised = tidy(floor + (height - floor) * factor);
            if (raised !== height) item.y = raised;
          }
        });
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
