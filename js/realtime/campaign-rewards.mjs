import { awardExperience, validExperience } from '../campaign/experience.mjs';
import { rollLoot } from '../campaign/loot-roll.mjs';
import { BOOKS } from '../data/books.mjs';
import { ARM } from '../data/armor.mjs';
import { ITEMS } from '../data/items.mjs';
import { OFFHAND } from '../data/offhands.mjs';
import { THROW_ITEMS } from '../data/throwables.mjs';
import { CONTAINER_TYPES } from '../data/loot-tables.mjs';
import { QUESTS } from '../data/quests.mjs';
import { REL } from '../data/relics.mjs';
import { WEAP } from '../data/weapons.mjs';
import { ACCESSORIES } from '../data/unique-gear.mjs';
import { applyEffects } from '../exploration/conditions.mjs';
import { containerKey, containerType, searchedFlag } from '../exploration/region-encounters.mjs';
import { available } from '../exploration/story.mjs';

const catalogOrder = ['fuerza', 'agilidad', 'intelecto', 'astucia', 'aguante', 'espiritu',
  'versatilidad', 'suerte', 'maestria', 'pericia'];
const count = value => Number.isSafeInteger(value) && value >= 0;
export const newProgress = () => ({ level: 1, upgrade: 0, tp: 0, bonuses: {}, loot: [], searched: [], talents: [] });

export function validProgress(progress) {
  return Boolean(progress && count(progress.level) && progress.level >= 1 && count(progress.upgrade) && count(progress.tp)
    && (progress.equipmentOwnership === undefined || progress.equipmentOwnership === true)
    && validExperience(progress.experience)
    && progress.bonuses && Object.entries(progress.bonuses).every(([id, value]) => catalogOrder.includes(id) && count(value))
    && Array.isArray(progress.loot) && progress.loot.every(item => item && ['relic', 'gear'].includes(item.category) && typeof item.key === 'string')
    && Array.isArray(progress.talents) && progress.talents.every(id => typeof id === 'string')
    && Array.isArray(progress.searched) && progress.searched.every(id => typeof id === 'string'));
}

export function awardVictory(progress, state, id, reward) {
  if (state.encounters.includes(id)) return { state, experience: null };
  const game = { party: [progress], campaignExperience: progress.experience };
  const experience = awardExperience(game, (progress.experience?.encounterId ?? 0) + 1, reward.xp);
  progress.experience = game.campaignExperience;
  return { state: { ...state, encounters: [...state.encounters, id] }, experience };
}

export function effectiveAttributes(character, progress) {
  return Object.fromEntries(catalogOrder.map(id => [id, character.attributes[id] + (progress.bonuses[id] ?? 0)]));
}

export function grantLoot(progress, game, loot) {
  if (loot.category === 'coins') {
    game.changeCoins(loot.amount);
    return `${loot.amount} monedas`;
  }
  if (loot.category === 'book') {
    const book = BOOKS[loot.key];
    if (book.talent) progress.tp++;
    else {
      const id = catalogOrder[book.attribute];
      progress.bonuses[id] = (progress.bonuses[id] ?? 0) + 1;
    }
    return book.name;
  }
  if (loot.category === 'item') {
    const key = loot.key;
    game.inventory[key] = (game.inventory[key] ?? 0) + 1;
    return ITEMS[key]?.name ?? THROW_ITEMS[key]?.name ?? key;
  }
  if (!progress.loot.some(item => item.category === loot.category && item.key === loot.key)) progress.loot.push(loot);
  return lootName(loot);
}

export function lootName({ category, key }) {
  if (category === 'relic') return REL[key]?.name ?? key;
  const [slot, value] = key.split(':');
  if (slot === 'weapon') return WEAP[value]?.[0] ?? key;
  if (slot === 'armor') return ARM[value]?.name ?? key;
  if (slot === 'offhand') return OFFHAND[value]?.name ?? key;
  return ACCESSORIES[value]?.name ?? key;
}

export function takeSecret(progress, state, map, item, game, random = Math.random) {
  const type = containerType(map.id, item.id);
  if (!type || !available(state, map, item)) return null;
  const id = containerKey(map.id, item.id);
  if (progress.searched.includes(id)) return { state, text: 'Ya no queda nada dentro.' };
  const loot = rollLoot(CONTAINER_TYPES[type].table, random);
  const text = `Has encontrado: ${grantLoot(progress, game, loot)}.`;
  progress.searched.push(id);
  return { state: applyEffects(state, [`set:${searchedFlag(item.id)}`, ...(item.effects ?? [])]), text };
}

export function rewardQuests(progress, before, after, game) {
  const labels = [];
  for (const [id, status] of Object.entries(after.quests)) {
    const reward = QUESTS[id]?.reward;
    if (status !== 'done' || before.quests[id] === 'done' || !reward) continue;
    const loot = reward.kind === 'coins' ? { category: 'coins', amount: reward.coins }
      : reward.kind === 'book' ? { category: 'book', key: reward.book }
        : reward.kind === 'relic' ? { category: 'relic', key: reward.relic }
          : { category: 'gear', key: `weapon:${WEAP.findIndex(([name]) => name === reward.weapon)}` };
    labels.push(grantLoot(progress, game, loot));
  }
  return labels;
}
