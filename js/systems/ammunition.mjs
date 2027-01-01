import { WEAPON_EFFECTS } from '../data/weapons.mjs';
// Munición arrojadiza: existencias, prioridad de uso y piedras como último recurso.
import { THROW_ITEMS, THROW_SKILLS } from '../data/throwables.mjs';

export const STONE_SKILL = 'throwStone';
export const CONJURED_SKILL = 'throwConj';
export const AMMO_SKILLS = Object.freeze([...Object.keys(THROW_SKILLS), CONJURED_SKILL]);

// Las piedras no se recogen ni se gastan: siempre queda una a mano.
export function ammoCount(p, skill) {
  if (skill === STONE_SKILL) return Infinity;
  if (skill === CONJURED_SKILL) return p.conjured?.conjknives?.length || 0;
  return p.inventory?.[THROW_SKILLS[skill]] || 0;
}

// Antes de fabricar arrojadizos: los encontrados que ya se gastaron no renacen con los nuevos.
export function forgetSpentExtra(p, key) {
  if (p.extraAmmo?.[key] > (p.inventory?.[key] ?? 0)) p.extraAmmo[key] = p.inventory?.[key] ?? 0;
}

export function consumeAmmo(p, skill) {
  if (skill === STONE_SKILL) return;
  if (skill === CONJURED_SKILL) p.conjured.conjknives.shift();
  else p.inventory[THROW_SKILLS[skill]]--;
}

export const ammoCountLabel = count => (count === Infinity ? '∞' : String(count));

export function ammoPower(p, skill) {
  return skill === CONJURED_SKILL ? p.conjured?.conjknives?.[0] ?? 2 : THROW_ITEMS[THROW_SKILLS[skill]].bonus;
}

// Bonificación común de la pistola o el arco de hielo: no se acumulan.
export const ammoEquipmentBonus = (p, weaponFamily) =>
  Math.max(Number(!!p.frostBow), WEAPON_EFFECTS[p.weapon]?.kind==='ammo' ? WEAPON_EFFECTS[p.weapon].power : Number(weaponFamily?.(p.weapon)===3));
export const ammoRangeBonus = (p, weaponFamily) => Number(!!ammoEquipmentBonus(p,weaponFamily));

// Primero el orden elegido por el jugador; después, de mayor a menor potencia.
export function ammoPriority(p, skills = AMMO_SKILLS) {
  const chosen = p.combatPrefs?.ammo ?? [];
  const position = skill => {
    const index = chosen.indexOf(skill);
    return index < 0 ? chosen.length : index;
  };
  return [...skills].sort((a, b) => position(a) - position(b) ||
    Number(a === STONE_SKILL) - Number(b === STONE_SKILL) ||
    ammoPower(p, b) - ammoPower(p, a) ||
    Number(b === CONJURED_SKILL) - Number(a === CONJURED_SKILL));
}

// Lo que dispara un artilugio con el cargador vacío.
export const stoneRound = () => ({ name: THROW_ITEMS.stone.name, power: THROW_ITEMS.stone.bonus });
