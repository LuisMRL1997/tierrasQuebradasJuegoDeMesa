// Presenta la clasificación de la build. Las reglas y los motivos llegan calculados por el motor.
import { BUILD_CATEGORIES, BUILD_STATUSES } from '../data/progression-categories.mjs';

const KIND_LABELS = { skill: 'Habilidad', talent: 'Talento' };

// Para vistas montadas sin clasificación.
export const NO_BUILD_ADVICE = Object.freeze({
  card: () => ({ attributes: '', notes: '' }),
  repertoire: () => '',
  sort: (player, kind, keys) => keys,
  sortFamilies: (player, keys) => keys
});

export function createBuildAdvice({ progression, owns, escape: e }) {
  const categoryList = categories => categories.map(key => BUILD_CATEGORIES[key]).join(' · ');

  function details(player, id, kind, key) {
    const advice = progression.evaluate(player, kind, key);
    const label = BUILD_STATUSES[advice.status];
    const lines = [
      label && `<span class="build-status">${e(label)}</span>`,
      advice.categories.length && `<span class="build-categories">${e(categoryList(advice.categories))}</span>`,
      ...advice.reasons.map(reason => `<span class="build-reason">${e(reason)}</span>`),
      ...advice.requirements.map(requirement => `<span class="build-requirement">🔒 ${e(requirement)}</span>`)
    ].filter(Boolean).join('');
    const name = progression.nameOf(kind, key);
    const action = advice.discarded ? 'Recuperar' : 'Descartar';
    return { advice, html: `${lines}<button type="button" class="build-discard" data-discard="${e(`${id},${kind},${key}`)}" aria-label="${e(`${action} ${name}`)}">${action}</button>` };
  }

  // Atributos y bloque de avisos de una tarjeta de habilidad o talento.
  function card(player, id, kind, key) {
    const { advice, html } = details(player, id, kind, key);
    return {
      attributes: `data-build="${advice.status}" data-categories="${advice.categories.join(' ')}"`,
      notes: `<div class="build-notes">${html}</div>`
    };
  }

  function repertoire(player, id) {
    const all = progression.repertoire(player);
    const entry = (kind, key) => {
      const { advice, html } = details(player, id, kind, key);
      return `<li class="build-entry" data-build="${advice.status}"><span class="build-name">${e(progression.nameOf(kind, key))}</span>` +
        `<span class="build-kind">${KIND_LABELS[kind]}${owns(player, kind, key) ? ' · Adquirido' : ''}</span>${html}</li>`;
    };
    const group = (title, kind, keys) => keys.length
      ? `<h4>${e(title)}</h4><ul>${progression.sort(player, kind, keys).map(key => entry(kind, key)).join('')}</ul>` : '';
    const skills = progression.byCategory('skill', all.skill)
      .map(([category, keys]) => `<li>${e(BUILD_CATEGORIES[category])}: ${e(keys.map(key => progression.nameOf('skill', key)).join(', '))}</li>`)
      .join('');
    return `<details class="build-repertoire" data-repertoire="${e(String(id))}">` +
      `<summary>Repertorio completo (${all.skill.length + all.talent.length})</summary>` +
      (skills ? `<ul class="build-category-index">${skills}</ul>` : '') +
      `${group('Habilidades', 'skill', all.skill)}${group('Talentos', 'talent', all.talent)}</details>`;
  }

  // Agrupa los rangos de una familia solo si comparten disponibilidad.
  // Un rango futuro nunca aparece delante de un talento desbloqueado.
  function sortFamilies(player, keys) {
    const family = new Map(), groups = new Map();
    for (const key of keys) {
      const blocked = progression.evaluate(player, 'talent', key).requirements.length > 0;
      const group = `${Number(blocked)}:${key.replace(/[2-5]$/, '')}`;
      family.set(key, group);
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push(key);
    }
    const order = [...new Set(progression.sort(player, 'talent', keys).map(key => family.get(key)))];
    return order.flatMap(group => groups.get(group));
  }

  return Object.freeze({ card, repertoire, sortFamilies, sort: progression.sort });
}
