import { ITEMS } from '../data/items.mjs';
import { REL } from '../data/relics.mjs';
import { AMMO_BAGS } from '../data/throwables.mjs';

export function merchantOffers(stall) {
  const kind = stall?.sells;
  if (kind === 'relics') return stall.stock.map(key => ({ kind, key, name: REL[key].name, price: REL[key].price }));
  if (kind === 'throwables') return stall.stock.filter(key => AMMO_BAGS[key]).map(key => ({
    kind, key, name: AMMO_BAGS[key].name, price: AMMO_BAGS[key].prices[0], count: AMMO_BAGS[key].counts[1]
  }));
  return (stall?.stock ?? ['bread', 'potion', 'water']).map(key => ({ kind: 'item', key, ...ITEMS[key] }));
}

export function trade(game, progress, offer, action) {
  if (!offer || !Number.isSafeInteger(offer.price) || offer.price <= 0) return 'Este producto no está disponible.';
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
  else if (offer.kind === 'throwables') game.inventory.thrown += offer.count;
  else game.inventory[offer.key] = (game.inventory[offer.key] ?? 0) + 1;
  return `Has comprado: ${offer.name}.`;
}
