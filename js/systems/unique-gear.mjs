// Propiedad y equipo de las piezas únicas: un héroe solo puede usar las que tiene anotadas.
import { UNIQUE_ARMOR } from '../data/armor.mjs';
import { ACCESSORIES, ACCESSORY_SLOTS } from '../data/unique-gear.mjs';
import { UNIQUE_WEAPONS } from '../data/weapons.mjs';

const GEAR_KEYS = new Set([
  ...[...UNIQUE_WEAPONS].map(id => 'weapon:' + id),
  ...[...UNIQUE_ARMOR].map(id => 'armor:' + id),
  ...Object.keys(ACCESSORIES).map(key => 'accessory:' + key)
]);

export const isGearKey = key => GEAR_KEYS.has(key);

export const validUniqueGear = unit => unit.uniqueGear === undefined ||
  (Array.isArray(unit.uniqueGear) && unit.uniqueGear.every(isGearKey));

export const ownsGear = (unit, gearKey) => !!unit?.uniqueGear?.includes(gearKey);

export function equippedAccessories(unit) {
  return ACCESSORY_SLOTS.map(slot => ACCESSORIES[unit?.gear?.[slot]]).filter(Boolean);
}

export const accessoryTotal = (unit, stat) =>
  equippedAccessories(unit).reduce((total, item) => total + (item[stat] ?? 0), 0);

// Los accesorios no comparten ranura con nada, así que se equipan al recibirlos.
export function grantGear(unit, gearKey) {
  unit.uniqueGear ??= [];
  if (!unit.uniqueGear.includes(gearKey)) unit.uniqueGear.push(gearKey);
  const [kind, key] = gearKey.split(':');
  if (kind === 'accessory') {
    unit.gear ??= { armor: 1, relics: [], weaponLevels: {}, armorLevels: {} };
    unit.gear[ACCESSORIES[key].slot] = key;
  }
}

export function validAccessories(unit) {
  return ACCESSORY_SLOTS.every(slot => {
    const key = unit.gear?.[slot];
    return key === undefined || (ACCESSORIES[key]?.slot === slot && ownsGear(unit, 'accessory:' + key));
  });
}
