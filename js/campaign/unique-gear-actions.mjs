// Ponerse, quitarse o vender las piezas únicas que ya son de un personaje.
import { SALE_VALUES } from '../data/loot-tables.mjs';
import { ACCESSORIES } from '../data/unique-gear.mjs';
import { ownsGear } from '../systems/unique-gear.mjs';

export function toggleAccessory(game, heroId, key) {
  const unit = game.party.find(entry => entry.id === heroId);
  if (!unit || !ownsGear(unit, 'accessory:' + key)) return false;
  const { slot } = ACCESSORIES[key];
  if (unit.gear[slot] === key) delete unit.gear[slot];
  else unit.gear[slot] = key;
  return true;
}

// Lo equipado como arma o armadura hay que cambiarlo antes de venderlo.
export function sellGear(game, heroId, gearKey) {
  const unit = game.party.find(entry => entry.id === heroId);
  if (!unit || !ownsGear(unit, gearKey)) return false;
  const [kind, value] = gearKey.split(':');
  if (kind === 'weapon' && String(unit.weapon) === value) return false;
  if (kind === 'armor' && String(unit.gear?.armor) === value) return false;
  if (kind === 'accessory' && unit.gear?.[ACCESSORIES[value].slot] === value) delete unit.gear[ACCESSORIES[value].slot];
  unit.uniqueGear = unit.uniqueGear.filter(entry => entry !== gearKey);
  game.gold += SALE_VALUES[kind];
  return true;
}
