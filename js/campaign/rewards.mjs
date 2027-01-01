// Recompensas fijas de misión y venta de botín: se resuelven una sola vez y quedan en la partida.
import { QUESTS } from '../data/quests.mjs';
import { ITEMS } from '../data/items.mjs';
import { REL } from '../data/relics.mjs';
import { SALE_VALUES } from '../data/loot-tables.mjs';
import { SERPENT_DAGGER_ID } from '../data/weapons.mjs';
import { addRelic } from '../systems/relics.mjs';
import { unassignedLoot } from './spoils.mjs';

export const SOLD = 'sold';

const rewardKey = reward => (reward.kind === 'gear' ? `weapon:${SERPENT_DAGGER_ID}` : reward.book ?? reward.relic);

export function grantQuestRewards(game, exploration = game.exploration) {
  let granted = false;
  for (const [id, status] of Object.entries(exploration?.quests ?? {})) {
    const reward = QUESTS[id]?.reward;
    const entry = `quest:${id}`;
    if (status !== 'done' || !reward || game.spoils?.[entry]) continue;
    const key = rewardKey(reward);
    if (reward.kind === 'book') game.books = { ...game.books, [key]: (game.books?.[key] ?? 0) + 1 };
    if (reward.kind === 'relic') game.relicInventory ??= [];
    const relic = reward.kind === 'relic' ? addRelic(game, key) : null;
    const coins = reward.coins ?? 0;
    if (coins) game.gold = (game.gold ?? 0) + coins;
    game.spoils ??= {};
    game.spoils[entry] = {
      quest: id, xp: 0, coins, level: Math.max(...game.party.map(unit => unit.level)), seen: false,
      loot: coins ? [] : [{ id: `${entry}:0`, category: reward.kind, key, relicId: relic?.id ?? null, owner: null }]
    };
    granted = true;
  }
  return granted;
}

export function saleValue(item) {
  if (item.category === 'relic') return Math.floor((REL[item.key].price ?? 0) / 2) || SALE_VALUES.relic;
  if (item.category === 'book') return SALE_VALUES.book;
  return SALE_VALUES[item.key.split(':')[0]];
}

// El dinero entra en el fondo común; online se reparte entre las bolsas al confirmar la orden.
export function sellLoot(game, lootId) {
  const item = unassignedLoot(game).find(entry => entry.id === lootId);
  if (!item) return false;
  if (item.category === 'relic') game.relicInventory = game.relicInventory.filter(entry => entry.id !== item.relicId);
  if (item.category === 'book') game.books[item.key]--;
  game.gold += saleValue(item);
  item.owner = SOLD;
  return true;
}

// Vender al comerciante un consumible de la mochila, a mitad de precio.
export const itemSaleValue = key => Math.max(1, Math.floor(ITEMS[key].price / 2));

export function sellItem(game, heroId, key) {
  const unit = game.party.find(entry => entry.id === heroId);
  if (!unit || !ITEMS[key]?.price || !(unit.inventory?.[key] > 0)) return false;
  unit.inventory[key]--;
  game.gold += itemSaleValue(key);
  return true;
}
