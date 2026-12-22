import { REL, REWARD_RELIC_KEYS } from '../data/relics.mjs';
import { BOOKS } from '../data/books.mjs';
import { REWARD_CHANCES } from '../data/rewards.mjs';
import { addRelic } from './relics.mjs';

export function chooseRandom(items, random = Math.random) {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))];
}

export function selectCombatReward({ random = Math.random, chances = REWARD_CHANCES, relicKeys = REWARD_RELIC_KEYS, books = BOOKS } = {}) {
  const roll = random() * 100;
  if (roll < chances.relic) {
    return { category: 'relic', key: chooseRandom(relicKeys, random) };
  }
  if (roll < chances.relic + chances.attributeBook) {
    const keys = Object.keys(books).filter(k => !books[k].talent);
    return { category: 'book', key: chooseRandom(keys, random) };
  }
  return { category: 'book', key: 'talent' };
}

export function rewardDetail(category, key, unit, { relicCatalog = REL, bookCatalog = BOOKS } = {}) {
  const item = category === 'relic' ? relicCatalog[key] : bookCatalog[key];
  return {
    category,
    key,
    name: item.name,
    icon: item.icon,
    desc: item.desc,
    stats: item.desc,
    unitId: unit?.id || null
  };
}

export function awardCombatReward(state, encounterId, {
  random = Math.random,
  chances = REWARD_CHANCES,
  relicKeys = REWARD_RELIC_KEYS,
  books = BOOKS,
  relicCatalog = REL
} = {}) {
  if (state.practice || state.isPractice || state.training) return null;
  state.rewardedEncounters ??= {};
  if (state.rewardedEncounters[encounterId]) return state.rewardedEncounters[encounterId];
  const selection = selectCombatReward({ random, chances, relicKeys, books });
  let reward;
  if (selection.category === 'relic') {
    const unit = addRelic(state, selection.key, relicCatalog);
    reward = rewardDetail('relic', selection.key, unit, { relicCatalog, bookCatalog: books });
  } else {
    state.books[selection.key] = (state.books[selection.key] || 0) + 1;
    reward = rewardDetail('book', selection.key, undefined, { relicCatalog, bookCatalog: books });
  }
  state.rewardedEncounters[encounterId] = reward;
  state.lastReward = reward;
  return reward;
}

export function initializeRewardState(x) {
  x.resolvedEncounters = Array.isArray(x.resolvedEncounters) ? x.resolvedEncounters : [];
  x.encounterId = Number.isInteger(x.encounterId) && x.encounterId > 0 ? x.encounterId : 1;
  x.nextEncounterId = Number.isInteger(x.nextEncounterId) && x.nextEncounterId > x.encounterId ? x.nextEncounterId : x.encounterId + 1;
}
