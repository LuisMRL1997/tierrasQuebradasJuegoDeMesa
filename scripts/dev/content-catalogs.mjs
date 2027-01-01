import { progressionMetadataErrors } from '../../js/systems/progression-rules.mjs';
import { previousTalentRank } from '../../js/systems/character-talents.mjs';

const has = (table, key) => Object.hasOwn(table, key);
const level = (metadata, kind, key) => kind === 'skills'
  ? metadata.skills[key]?.levels?.[0] ?? 1
  : metadata.talents[key]?.level ?? 1;

export function duplicateKeys(keys) {
  const seen = new Set();
  return [...new Set(keys.filter(key => {
    if (seen.has(key)) return true;
    seen.add(key);
    return false;
  }))];
}

export function validateCatalogs(data) {
  const { C, ADV, ULT, S, TAL, TAL_ORDER, CLASS_TALENTS, metadata, prerequisites,
    skillSources, talentSources, WEAP, WREQ, ARM, OFFHAND, WEAPON_FAMILY, ENEMY_AMMO, DUELIST_FAMILIES, THROW_ITEMS } = data;
  const errors = progressionMetadataErrors(metadata, { skills: S, talents: TAL });
  const missing = (table, key, path) => {
    if (!has(table, key) || table[key] === undefined) errors.push(path + ': referencia inexistente «' + key + '».');
  };
  for (const [cls, info] of Object.entries(C)) {
    const skills = [...info.skills, ...(ADV[cls] ?? [])];
    for (const key of skills) missing(S, key, cls + '.skills');
    for (const key of CLASS_TALENTS[cls] ?? []) missing(TAL, key, cls + '.talents');
    for (const key of duplicateKeys(info.skills)) errors.push(cls + '.skills: duplicado ' + key);
    for (const key of duplicateKeys(CLASS_TALENTS[cls] ?? [])) errors.push(cls + '.talents: duplicado ' + key);
  }
  for (const key of ULT) missing(S, key, 'ULT');
  for (const key of TAL_ORDER) missing(TAL, key, 'TAL_ORDER');
  for (const [label, keys] of [
    ['orden de talentos', TAL_ORDER], ['origen de habilidades', skillSources], ['origen de talentos', talentSources]
  ]) {
    for (const key of duplicateKeys(keys)) errors.push(label + ': identificador duplicado ' + key);
  }
  for (const [key, entry] of Object.entries(metadata.skills)) {
    if (Array.isArray(entry.levels) && entry.levels.some((value, i, levels) => i > 0 && value < levels[i - 1])) {
      errors.push('skills.' + key + ': los rangos superiores no pueden desbloquearse antes de los anteriores.');
    }
  }
  for (const [key, required] of Object.entries(prerequisites)) {
    missing(S, key, 'prerequisites');
    missing(S, required, 'prerequisites.' + key);
    const visited = new Set([key]);
    let cursor = required;
    while (cursor !== undefined) {
      if (visited.has(cursor)) {
        errors.push('prerequisites.' + key + ': ciclo de requisitos.');
        break;
      }
      visited.add(cursor);
      cursor = prerequisites[cursor];
    }
    if (level(metadata, 'skills', required) > level(metadata, 'skills', key)) {
      errors.push('prerequisites.' + key + ': el requisito se desbloquea después de la habilidad.');
    }
  }
  for (const key of Object.keys(metadata.talents)) {
    const previous = previousTalentRank(key);
    if (previous && has(TAL, previous) && level(metadata, 'talents', previous) > level(metadata, 'talents', key)) {
      errors.push('talents.' + key + ': su rango anterior exige un nivel superior.');
    }
  }
  if (WEAP.length !== WREQ.length || Object.keys(WEAPON_FAMILY).length !== WEAP.length) {
    errors.push('Armas: catálogo, requisitos y familias tienen tamaños distintos.');
  }
  const validCost = value => Number.isInteger(value) && value >= 0;
  for (const [index, item] of WEAP.entries()) {
    if (!Array.isArray(item) || typeof item[0] !== 'string' || !validCost(WREQ[index]) ||
        !validCost(WEAPON_FAMILY[index])) errors.push('WEAP.' + index + ': arma, coste o familia inválidos.');
  }
  for (const [index, item] of ARM.entries()) {
    if (!item || typeof item.name !== 'string' || !validCost(item.req)) errors.push('ARM.' + index + ': armadura o coste inválidos.');
  }
  for (const [key, item] of Object.entries(OFFHAND)) {
    if (!validCost(item.req)) errors.push('OFFHAND.' + key + ': coste inválido.');
  }
  for (const key of ENEMY_AMMO) missing(THROW_ITEMS, key, 'ENEMY_AMMO');
  const families = new Set(Object.values(WEAPON_FAMILY));
  for (const key of DUELIST_FAMILIES) {
    if (!families.has(key)) errors.push('DUELIST_FAMILIES: familia inexistente ' + key);
  }
  return errors;
}
