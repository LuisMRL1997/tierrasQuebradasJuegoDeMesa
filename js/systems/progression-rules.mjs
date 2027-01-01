// Consulta y validación de los metadatos de progresión. No conoce habilidades concretas.
import { BUILD_CATEGORIES } from '../data/progression-categories.mjs';
import { conditionErrors } from './build-conditions.mjs';

export const RELATIONS = Object.freeze(['synergies', 'affinity', 'incompatibleWith', 'redundantWith', 'obsoletedBy']);
const KINDS = { skill: 'skills', talent: 'talents' };
const EMPTY = Object.freeze({});

export function createProgressionRules(metadata = {}) {
  const entry = (kind, key) => {
    const table = metadata[KINDS[kind]] ?? EMPTY;
    return Object.hasOwn(table, key) ? table[key] : EMPTY;
  };
  const categories = (kind, key) => entry(kind, key).categories ?? [];
  const requiredLevel = (kind, key, rank = 1) =>
    (kind === 'skill' ? entry(kind, key).levels?.[rank - 1] : entry(kind, key).level) ?? 1;
  const levelMet = (player, kind, key, rank) => (player.level ?? 1) >= requiredLevel(kind, key, rank);
  const keys = kind => Object.keys(metadata[KINDS[kind]] ?? EMPTY);
  return Object.freeze({ entry, categories, requiredLevel, levelMet, keys });
}

export function progressionMetadataErrors(metadata, { skills, talents }) {
  const known = {
    skills: key => Object.hasOwn(skills, key),
    talents: key => Object.hasOwn(talents, key),
    categories: key => Object.hasOwn(BUILD_CATEGORIES, key)
  };
  const isLevel = level => Number.isInteger(level) && level >= 1;
  const errors = [];
  for (const [kind, table] of Object.entries(KINDS)) {
    for (const [key, data] of Object.entries(metadata[table] ?? {})) {
      const path = `${table}.${key}`;
      if (!known[table](key)) errors.push(`${path}: no existe en el catálogo`);
      const allowed = ['categories', kind === 'skill' ? 'levels' : 'level', ...RELATIONS];
      for (const field of Object.keys(data)) {
        if (!allowed.includes(field)) errors.push(`${path}: campo desconocido «${field}»`);
      }
      for (const category of data.categories ?? []) {
        if (!known.categories(category)) errors.push(`${path}: categoría desconocida «${category}»`);
      }
      if (data.levels !== undefined && !(Array.isArray(data.levels) && data.levels.every(isLevel))) {
        errors.push(`${path}: «levels» es una lista de niveles`);
      }
      if (data.categories?.includes('initialOffense') && data.levels?.[0] > 1) {
        errors.push(`${path}: una ofensiva inicial debe poder aprenderse a nivel 1`);
      }
      if (data.categories?.includes('initialSupport') && data.levels?.[0] > 1) {
        errors.push(`${path}: una habilidad de apoyo inicial debe poder aprenderse a nivel 1`);
      }
      if (data.level !== undefined && !isLevel(data.level)) errors.push(`${path}: «level» no válido`);
      for (const relation of RELATIONS) {
        (data[relation] ?? []).forEach((rule, i) =>
          errors.push(...conditionErrors(rule?.when, known, `${path}.${relation}[${i}]`)));
      }
    }
  }
  return errors;
}
