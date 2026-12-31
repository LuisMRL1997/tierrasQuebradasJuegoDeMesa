// Nombre visible de una pieza del botín de un combate.
import { ARM } from '../data/armor.mjs';
import { BOOKS } from '../data/books.mjs';
import { REL } from '../data/relics.mjs';
import { ACCESSORIES } from '../data/unique-gear.mjs';
import { WEAP } from '../data/weapons.mjs';

export function gearName(gearKey) {
  const [kind, id] = gearKey.split(':');
  if (kind === 'weapon') return WEAP[id]?.[0];
  return (kind === 'armor' ? ARM[id] : ACCESSORIES[id])?.name;
}

export function lootName({ category, key }) {
  const name = category === 'gear' ? gearName(key) : (category === 'relic' ? REL : BOOKS)[key]?.name;
  return name ?? key;
}
