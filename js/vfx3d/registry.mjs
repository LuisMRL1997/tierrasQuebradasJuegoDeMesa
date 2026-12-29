// Registro de efectos por identificador estable, con respaldo genérico explícito.
import { validateEffect } from './schema.mjs';

export function createEffectRegistry({ sources = {}, fallbacks = {} } = {}) {
  const effects = new Map();
  const owners = new Map();

  function register(effect, owner = 'custom', { replace = false } = {}) {
    validateEffect(effect);
    if (effects.has(effect.id) && !replace) throw new Error(`Efecto duplicado: ${effect.id}.`);
    effects.set(effect.id, Object.freeze(structuredClone(effect)));
    owners.set(effect.id, owner);
  }

  for (const [owner, catalog] of Object.entries(sources)) {
    for (const [id, effect] of Object.entries(catalog)) register({ id, ...effect }, owner);
  }
  for (const [id, effect] of Object.entries(fallbacks)) register({ id, ...effect }, 'fallback');

  const get = id => effects.get(id) ?? null;

  return {
    register,
    get,
    ownerOf: id => owners.get(id) ?? null,
    ids: () => [...effects.keys()],
    resolve: (skillId, fallback = 'generic:cast') => get(skillId) ?? get(fallback),
    coverageOf: skillId => get(skillId)?.coverage ?? 'generic',
    // Todo o nada: un JSON importado con un error no registra ningún efecto.
    importJSON(text) {
      const data = JSON.parse(text);
      const list = Array.isArray(data) ? data : [data];
      list.forEach(validateEffect);
      for (const effect of list) register(effect, owners.get(effect.id) ?? 'custom', { replace: true });
      return list.map(effect => effect.id);
    },
    exportJSON: ids => JSON.stringify(ids.map(get).filter(Boolean), null, 2)
  };
}
