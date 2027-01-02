import { AMMO_BAGS, THROW_ITEMS } from '../data/throwables.mjs';

export const THROW_ACTIONS = Object.fromEntries(Object.entries(THROW_ITEMS).map(([key, item]) => [item.skill, {
  name: `Lanzar ${item.name.toLowerCase()}`, type: 'projectile', range: 4 + item.range * 1.2,
  speed: 14, damage: 1, thrownBonus: item.bonus, cooldown: 0.7, weapon: true, magic: false,
  ...(key === 'stone' ? {} : { ammo: key }), ...(key === 'disc' ? { piercing: true } : {})
}]));

export function throwableOffers(stock) {
  return stock.filter(key => key !== 'stone' && Object.hasOwn(AMMO_BAGS, key)).map(key => ({
    kind: 'throwables', key, name: AMMO_BAGS[key].name, price: AMMO_BAGS[key].prices[0],
    count: AMMO_BAGS[key].counts.find(count => count > 0)
  }));
}
