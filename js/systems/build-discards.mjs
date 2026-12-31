// Descartes manuales: una preferencia del personaje, sin efecto sobre lo que puede aprender.
const LISTS = { skill: 'skills', talent: 'talents' };

export function isDiscarded(player, kind, key) {
  return !!player.discarded?.[LISTS[kind]]?.includes(key);
}

export function toggleDiscard(player, kind, key) {
  if (!player || !Object.hasOwn(LISTS, kind)) return false;
  const current = player.discarded?.[LISTS[kind]] ?? [];
  player.discarded = {
    skills: [], talents: [], ...player.discarded,
    [LISTS[kind]]: current.includes(key) ? current.filter(item => item !== key) : [...current, key]
  };
  return true;
}

// `catalogs` indica qué claves de habilidad y de talento existen.
export function validDiscards(value, catalogs) {
  if (value === undefined) return true;
  return !!value && typeof value === 'object' && !Array.isArray(value) &&
    Object.entries(value).every(([list, keys]) => Object.hasOwn(catalogs, list) && Array.isArray(keys) &&
      keys.every(key => typeof key === 'string' && catalogs[list](key)));
}
