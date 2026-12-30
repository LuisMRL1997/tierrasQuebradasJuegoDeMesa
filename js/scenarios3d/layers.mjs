// Capas de edición y niveles verticales: agrupan piezas sin cambiar cómo se juega el mapa.
export function slug(name, taken, fallback) {
  const base = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || fallback;
  let id = base;
  for (let index = 2; taken.has(id); index++) id = `${base}-${index}`;
  return id;
}

export function addEntry(draft, list, name, extra = {}) {
  const label = name.trim();
  if (!label) throw new Error('Escribe un nombre.');
  const id = slug(label, new Set(draft[list].map(item => item.id)), 'elemento');
  draft[list].push({ id, name: label, ...extra });
  return id;
}

export function removeLayer(draft, id) {
  draft.layers = draft.layers.filter(layer => layer.id !== id);
  for (const object of draft.objects) if (object.layer === id) delete object.layer;
}

export function removeLevel(draft, id) {
  draft.levels = draft.levels.filter(level => level.id !== id);
  draft.connections = draft.connections.filter(link => link.from !== id && link.to !== id);
  for (const object of draft.objects) if (object.level === id) delete object.level;
}

const layerOf = (map, ref) => ref.key === 'objects'
  && map.layers.find(layer => layer.id === map.objects[ref.index]?.layer);

export const isHidden = (map, ref) => Boolean(layerOf(map, ref)?.hidden);
export const isEditable = (map, ref) => {
  const layer = layerOf(map, ref);
  return !layer?.hidden && !layer?.locked;
};
