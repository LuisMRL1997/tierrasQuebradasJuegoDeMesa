// Materiales y modelos propios que acompañan a una pieza copiada a otro mapa.
const MAX_ID = 64;
const canonical = value => JSON.stringify(value, (_, part) => (part && typeof part === 'object' && !Array.isArray(part)
  ? Object.fromEntries(Object.entries(part).sort()) : part));

// Un nombre ocupado por una definición distinta no se reutiliza: la copia recibe el siguiente libre.
function adopt(target, name, definition) {
  const wanted = canonical(definition);
  let chosen = name;
  for (let index = 2; Object.hasOwn(target, chosen) && canonical(target[chosen]) !== wanted; index++) {
    const suffix = `-${index}`;
    chosen = name.slice(0, MAX_ID - suffix.length).replace(/[_-]$/, '') + suffix;
  }
  target[chosen] ??= structuredClone(definition);
  return chosen;
}

export function adoptDefinitions(draft, source, object) {
  for (const [slot, name] of Object.entries(object.finishes ?? {})) {
    const definition = source.materials?.[name];
    if (definition) object.finishes[slot] = adopt(draft.materials ??= {}, name, definition);
  }
  const model = source.models?.[object.type];
  if (model) object.type = adopt(draft.models ??= {}, object.type, model);
}
