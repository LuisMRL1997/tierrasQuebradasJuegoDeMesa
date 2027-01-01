import { ARCHETYPE_SYNERGIES, BUILD_ARCHETYPES } from '../data/build-archetypes.mjs';
import { ATTR } from '../data/attributes.mjs';

const kinds = ['skills', 'talents'];
const schools = ['fire', 'water', 'air', 'earth', 'wild', 'frost', 'electric', 'normality', 'distortion'];
const opposingSchool = { normality: 'distortion', distortion: 'normality' };
const familyKeys = (key, catalog) => [key, ...[2, 3, 4, 5].map(rank => key + rank)]
  .filter(id => Object.hasOwn(catalog, id));

export function archetypeErrors(definitions, catalogs, synergies = definitions === BUILD_ARCHETYPES ? ARCHETYPE_SYNERGIES : {}) {
  const errors = [];
  for (const [cls, entries] of Object.entries(definitions)) {
    const catalog = catalogs[cls];
    if (!catalog) {
      errors.push(cls + ': clase desconocida');
      continue;
    }
    const ids = new Set();
    for (const entry of entries) {
      const path = cls + '.' + entry.id;
      if (!entry.id || ids.has(entry.id)) errors.push(path + ': identificador inválido o repetido');
      ids.add(entry.id);
      if (!entry.name || !entry.description) errors.push(path + ': falta nombre o descripción');
      for (const kind of kinds) {
        const keys = entry[kind];
        if (!Array.isArray(keys)) {
          errors.push(path + ': lista inválida ' + kind);
          continue;
        }
        if (new Set(keys).size !== keys.length) errors.push(path + ': claves repetidas ' + kind);
        for (const key of keys) {
          if (!Object.hasOwn(catalog[kind], key)) errors.push(path + ': clave desconocida ' + key);
        }
      }
      if (!entry.attributes?.every(index => Number.isInteger(index) && index >= 0 && index < ATTR.length)) {
        errors.push(path + ': atributo inválido');
      }
      for (const school of entry.schools ?? []) {
        if (cls !== 'conjurador' || !schools.includes(school)) errors.push(path + ': escuela inválida ' + school);
        if (entry.schools.includes(opposingSchool[school])) errors.push(path + ': escuelas incompatibles');
      }
    }
  }
  for (const [cls, styles] of Object.entries(synergies)) {
    for (const [id, combos] of Object.entries(styles)) {
      if (!definitions[cls]?.some(entry => entry.id === id)) errors.push(cls + '.' + id + ': estilo de sinergia desconocido');
      for (const combo of combos) {
        if (!combo.explanation) errors.push(cls + '.' + id + ': sin explicación');
        for (const kind of kinds) {
          for (const key of combo[kind]) {
            if (!Object.hasOwn(catalogs[cls]?.[kind] ?? {}, key)) errors.push(cls + '.' + id + ': clave de sinergia desconocida ' + key);
          }
        }
      }
    }
  }
  return errors;
}

export function createBuildArchetypes({ rank, talents, maxRank, repertoire, skillPool,
  evaluate, definitions = BUILD_ARCHETYPES, synergies = ARCHETYPE_SYNERGIES }) {
  const ownsTalent = (player, key) => (player.talents ?? []).includes(key);
  const styles = player => definitions[player.cls] ?? [];
  const schoolStatus = (player, style) => ({
    pendingSchools: style.schools.filter(key => !ownsTalent(player, key)),
    conflictingSchools: style.schools.filter(key => ownsTalent(player, opposingSchool[key]))
  });
  function profile(player, style) {
    const matchedSkills = style.skills.filter(key => rank(player, key) > 0);
    const matchedTalents = style.talents.filter(key =>
      familyKeys(key, talents).some(id => ownsTalent(player, id)));
    const matchedSchools = style.schools.filter(key => ownsTalent(player, key));
    const matched = matchedSkills.length + matchedTalents.length + matchedSchools.length;
    const total = style.skills.length + style.talents.length + style.schools.length;
    return {
      id: style.id, name: style.name, description: style.description,
      attributes: [...style.attributes], matched, total, matchedSkills, matchedTalents, matchedSchools,
      ...schoolStatus(player, style)
    };
  }
  function profiles(player) {
    return styles(player).map(style => profile(player, style))
      .sort((a, b) => Number(Boolean(a.conflictingSchools.length)) - Number(Boolean(b.conflictingSchools.length)) ||
        b.matched - a.matched || (a.matched ? b.matched / b.total - a.matched / a.total : 0));
  }
  function suggestions(player, id) {
    const style = styles(player).find(entry => entry.id === id);
    if (!style) return null;
    const catalog = repertoire(player);
    const currentSkills = new Set(skillPool(player));
    const skills = style.skills.filter(key => catalog.skill.includes(key) && rank(player, key) < maxRank(key))
      .map(key => ({
        key, nextRank: rank(player, key) + 1, inCurrentPool: currentSkills.has(key),
        ...evaluate(player, 'skill', key)
      }));
    const nextTalent = key => familyKeys(key, talents).find(id => !ownsTalent(player, id));
    const nextTalents = style.talents.map(nextTalent)
      .filter(key => key && catalog.talent.includes(key))
      .map(key => ({ key, ...evaluate(player, 'talent', key) }));
    const combos = (synergies[player.cls]?.[id] ?? []).map(combo => {
      const missingSkills = combo.skills.filter(key => rank(player, key) === 0);
      const missingTalents = combo.talents.filter(key => !ownsTalent(player, key));
      return {
        skills: [...combo.skills], talents: [...combo.talents], explanation: combo.explanation,
        missingSkills, missingTalents, learned: missingSkills.length === 0 && missingTalents.length === 0
      };
    });
    return { ...profile(player, style), skills, talents: nextTalents, synergies: combos };
  }
  return Object.freeze({ profiles, suggestions });
}
