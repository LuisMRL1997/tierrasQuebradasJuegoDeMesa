// Conjuntos de piezas reutilizables. Se colocan como copias normales: el mapa no depende de la biblioteca.
import { catalog } from './catalog/index.mjs';
import { adoptDefinitions } from './definitions.mjs';
import { centreOf, tidy } from './document.mjs';
import { validateMap } from './schema.mjs';

const ID = /^[a-z0-9]+(?:[_-][a-z0-9]+)*$/;
const KEYS = ['id', 'name', 'variantOf', 'objects', 'materials', 'models', 'colors'];
const fail = (id, message) => { throw new Error(`prefab «${id}»: ${message}`); };

export function capturePrefab(map, indices, id, name = id) {
  const chosen = indices.map(index => map.objects[index]);
  if (!chosen.length) fail(id, 'selecciona al menos una pieza.');
  const centre = centreOf(chosen);
  const objects = chosen.map(({ id: _, layer, level, group, x, z, ...rest }) =>
    ({ ...structuredClone(rest), x: tidy(x - centre.x), z: tidy(z - centre.z) }));
  const used = (source, names) => Object.fromEntries(Object.entries(source).filter(([key]) => names.has(key)));
  const materials = used(map.materials, new Set(chosen.flatMap(object => Object.values(object.finishes ?? {}))));
  const models = used(map.models, new Set(chosen.map(object => object.type)));
  return {
    id, name, objects,
    ...(Object.keys(materials).length && { materials: structuredClone(materials) }),
    ...(Object.keys(models).length && { models: structuredClone(models) })
  };
}

// Una variante hereda las piezas de su base y puede cambiar colores, materiales o las piezas enteras.
export function resolvePrefab(library, id) {
  const prefab = library.find(item => item.id === id);
  if (!prefab) fail(id, 'no existe.');
  if (!prefab.variantOf) return prefab;
  const base = library.find(item => item.id === prefab.variantOf);
  if (!base || base.variantOf) fail(id, `su base «${prefab.variantOf}» no existe o es otra variante.`);
  return { ...base, ...prefab, objects: prefab.objects ?? base.objects };
}

const tinted = (object, colors) => {
  if (!colors) return object;
  const slots = new Set(catalog[object.type]?.parts(object.size ?? catalog[object.type].size, object.options).map(part => part.material));
  const own = Object.entries(colors).filter(([slot]) => slots.has(slot));
  return own.length ? { ...object, colors: { ...object.colors, ...Object.fromEntries(own) } } : object;
};

function freeId(taken, base) {
  let index = 1;
  while (taken.has(`${base}-${index}`)) index++;
  return `${base}-${index}`;
}

// Añade las piezas a un borrador de mapa y devuelve sus índices.
export function placePrefab(draft, prefab, { x, z, rotation = 0, scale = 1, layer } = {}) {
  const angle = rotation * Math.PI / 180;
  const ids = new Set(draft.objects.map(object => object.id));
  const group = freeId(new Set(draft.objects.map(object => object.group)), prefab.id);
  return prefab.objects.map(source => {
    const object = structuredClone(tinted(source, prefab.colors));
    const id = freeId(ids, object.type.replace(/_/g, '-').toLowerCase());
    adoptDefinitions(draft, prefab, object);
    ids.add(id);
    const localX = object.x * scale;
    const localZ = object.z * scale;
    Object.assign(object, {
      id, group,
      x: tidy(x + Math.cos(angle) * localX + Math.sin(angle) * localZ),
      z: tidy(z - Math.sin(angle) * localX + Math.cos(angle) * localZ)
    });
    if (rotation) object.rotation = ((object.rotation ?? 0) + rotation) % 360;
    if (scale !== 1) object.scale = tidy((object.scale ?? 1) * scale);
    if (object.y) object.y = tidy(object.y * scale);
    if (layer) object.layer = layer;
    return draft.objects.push(object) - 1;
  });
}

export function validatePrefabs(input) {
  if (input?.version !== 1 || !Array.isArray(input.prefabs)) throw new Error('prefabs: se espera version 1 y la lista prefabs.');
  const library = input.prefabs;
  const seen = new Set();
  for (const prefab of library) {
    if (!ID.test(prefab?.id ?? '')) fail(prefab?.id, 'identificador no válido.');
    if (seen.has(prefab.id)) fail(prefab.id, 'identificador repetido.');
    seen.add(prefab.id);
    for (const key of Object.keys(prefab)) if (!KEYS.includes(key)) fail(prefab.id, `campo desconocido «${key}».`);
    if (typeof prefab.name !== 'string' || !prefab.name.trim()) fail(prefab.id, 'falta «name».');
  }
  for (const { id } of library) {
    const resolved = resolvePrefab(library, id);
    if (!Array.isArray(resolved.objects) || !resolved.objects.length) fail(id, 'no tiene piezas.');
    // La vista previa carga todas las definiciones, también las que ninguna pieza usa.
    const draft = { version: 1, id: 'prueba', name: 'Prueba', size: { width: 100, depth: 100 }, objects: [], spawns: [{ id: 'a', x: 0, z: 0 }] };
    for (const key of ['materials', 'models']) {
      if (resolved[key] !== undefined) draft[key] = structuredClone(resolved[key]);
    }
    try {
      placePrefab(draft, resolved, { x: 0, z: 0 });
      validateMap(draft);
    } catch (error) {
      fail(id, error.message);
    }
  }
  return { version: 1, prefabs: library };
}
