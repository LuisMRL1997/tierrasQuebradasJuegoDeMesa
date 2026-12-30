// Copiar y pegar grupos de elementos, también entre mapas. Funciones puras sobre borradores.
import { centreOf, tidy } from './document.mjs';

export function copyItems(map, refs) {
  const items = refs.map(({ key, index }) => ({ key, item: structuredClone(map[key][index]) }));
  if (!items.length) return null;
  return {
    items, centre: centreOf(items.map(entry => entry.item)),
    materials: structuredClone(map.materials), models: structuredClone(map.models)
  };
}

function freeId(list, base) {
  const taken = new Set(list.map(item => item.id));
  const stem = base.replace(/-\d+$/, '');
  let index = 1;
  while (taken.has(`${stem}-${index}`)) index++;
  return `${stem}-${index}`;
}

export function pasteItems(draft, clip, at) {
  const has = (key, id) => draft[key].some(item => item.id === id);
  const groups = new Map();
  const refs = [];
  for (const { key, item } of clip.items) {
    const copy = structuredClone(item);
    copy.x = tidy(at.x + item.x - clip.centre.x);
    copy.z = tidy(at.z + item.z - clip.centre.z);
    if (key === 'connections' && !(has('levels', copy.from) && has('levels', copy.to))) continue;
    if (copy.id !== undefined && key !== 'terrain') copy.id = freeId(draft[key], copy.id);
    if (copy.layer && !has('layers', copy.layer)) delete copy.layer;
    if (copy.level && !has('levels', copy.level)) delete copy.level;
    if (copy.interaction && !has('interactions', copy.interaction)) delete copy.interaction;
    if (copy.group) {
      if (!groups.has(copy.group)) {
        const used = draft.objects.map(object => ({ id: object.group }));
        groups.set(copy.group, freeId(used, copy.group));
      }
      copy.group = groups.get(copy.group);
    }
    for (const name of Object.values(copy.finishes ?? {})) draft.materials[name] ??= clip.materials[name];
    if (clip.models[copy.type]) draft.models[copy.type] ??= clip.models[copy.type];
    draft[key].push(copy);
    refs.push({ key, index: draft[key].length - 1 });
  }
  return refs;
}
