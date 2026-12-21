import { TRAITS } from '../data/traits.mjs';
import { PLAYER_PROGRESSION_RULES } from '../data/player-progression.mjs';

const TRAIT_INTERVAL = PLAYER_PROGRESSION_RULES.traitChoiceInterval;

export function traitAttribute(p, i, party, traits, catalog = TRAITS) {
  if (!party?.some(q => q === p || (p?.id && q.id === p.id))) return 0;
  return (traits || []).reduce((n, k) => n + (catalog[k]?.attrs?.[i] || 0), 0);
}

export function traitCounts(traits) {
  const counts = {};
  for (const k of traits || []) counts[k] = (counts[k] || 0) + 1;
  return counts;
}

export function traitTotalBonuses(counts, attrCount, catalog = TRAITS) {
  const total = Array(attrCount).fill(0);
  for (const [key, count] of Object.entries(counts)) {
    for (const [i, n] of Object.entries(catalog[key].attrs)) total[+i] += n * count;
  }
  return total;
}

export function makeTraitChoice(level, { catalog = TRAITS, random = Math.random } = {}) {
  const options = Object.keys(catalog);
  for (let i = 0; i < 3; i++) {
    const j = i + Math.floor(random() * (options.length - i));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { level, options: options.slice(0, 3) };
}

export function updateTraitChoices(state, { catalog = TRAITS, random = Math.random, interval = TRAIT_INTERVAL } = {}) {
  const level = Math.max(1, ...(state.party || []).map(p => p.level || 1));
  const earned = Math.floor(level / interval);
  while (state.traitChoicesGranted < earned) {
    const count = ++state.traitChoicesGranted;
    state.traitChoices.push(makeTraitChoice(count * interval, { catalog, random }));
  }
}

export function chooseTraitOption(state, index, key) {
  const choice = state.traitChoices?.[+index];
  if (!choice || !choice.options.includes(key)) return false;
  state.traits.push(key);
  state.traitChoices.splice(+index, 1);
  return true;
}

export function initializeTraitState(x, catalog = TRAITS, interval = TRAIT_INTERVAL) {
  x.traits = Array.isArray(x.traits) ? x.traits.filter(k => Object.hasOwn(catalog, k)) : [];
  x.traitChoices = Array.isArray(x.traitChoices) ? x.traitChoices : [];
  const maxLevel = Math.max(1, ...(x.party || []).map(p => p.level || 1));
  if (!Number.isInteger(x.traitChoicesGranted)) x.traitChoicesGranted = Math.floor(maxLevel / interval);
}

export function validateTraitIds(traits, catalog = TRAITS) {
  return Array.isArray(traits) && traits.every(k => Object.hasOwn(catalog, k));
}

export function validateTraitChoices(choices, catalog = TRAITS) {
  return Array.isArray(choices) && choices.every(c =>
    Number.isInteger(c?.level) &&
    Array.isArray(c.options) &&
    c.options.length === 3 &&
    new Set(c.options).size === 3 &&
    c.options.every(k => Object.hasOwn(catalog, k))
  );
}
