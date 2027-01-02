import { AMMO_BAGS, THROW_ITEMS } from '../data/throwables.mjs';

const tomahawkOffer = { kind: 'throwables', key: 'tomahawk', name: THROW_ITEMS.tomahawk.name, price: 20, count: 1 };

export const THROW_ACTIONS = Object.fromEntries(Object.entries(THROW_ITEMS).map(([key, item]) => [item.skill, {
  name: `Lanzar ${item.name.toLowerCase()}`, type: 'projectile', range: 4 + item.range * 1.2,
  speed: 14, damage: 1, thrownBonus: item.bonus, cooldown: 0.7, weapon: true, magic: false,
  ...(key === 'stone' ? {} : { ammo: key }), ...(key === 'disc' ? { piercing: true } : {})
}]));

export function throwableOffers(stock) {
  return stock.flatMap(key => {
    if (key === 'tomahawk') return [tomahawkOffer];
    if (key === 'stone' || !Object.hasOwn(AMMO_BAGS, key)) return [];
    const bag = AMMO_BAGS[key];
    return [{ kind: 'throwables', key, name: bag.name, price: bag.prices[0], count: bag.counts.find(count => count > 0) }];
  });
}
