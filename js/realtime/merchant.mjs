import { ITEMS } from '../data/items.mjs';
import { REL } from '../data/relics.mjs';

export function merchantOffers(stall) {
  const kind = stall?.sells;
  if (kind === 'relics') return stall.stock.map(key => ({ kind, key, name: REL[key].name, price: REL[key].price }));
  if (kind === 'throwables') return [];
  return (stall?.stock ?? ['bread', 'potion', 'water']).map(key => ({ kind: 'item', key, ...ITEMS[key] }));
}

export function trade(game, progress, offer, action) {
  if (!offer || offer.kind === 'throwables' || !Number.isSafeInteger(offer.price) || offer.price <= 0) return 'Este producto no está disponible.';
  if (action === 'repair') {
    if (game.hero.durability === game.hero.maxDurability) return 'La armadura no necesita reparación.';
    if (!game.changeCoins(-offer.price)) return 'No tienes suficientes monedas.';
    game.hero.durability = game.hero.maxDurability;
    return 'Armadura reparada.';
  }
  if (action === 'sell') {
    if (offer.kind !== 'item' || !game.inventory[offer.key]) return 'No tienes ese producto.';
    game.inventory[offer.key]--;
    game.changeCoins(Math.max(1, Math.floor(offer.price / 2)));
    return `Has vendido: ${offer.name}.`;
  }
  if (offer.kind === 'relics' && progress.loot.some(loot => loot.category === 'relic' && loot.key === offer.key)) {
    return 'Ya tienes esa reliquia.';
  }
  if (!game.changeCoins(-offer.price)) return 'No tienes suficientes monedas.';
  if (offer.kind === 'relics') progress.loot.push({ category: 'relic', key: offer.key });
  else game.inventory[offer.key] = (game.inventory[offer.key] ?? 0) + 1;
  return `Has comprado: ${offer.name}.`;
}
