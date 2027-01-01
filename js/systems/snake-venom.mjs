// Veneno de serpiente: prende en armaduras rotas y hiere al final del turno del afectado.
export const armorIsBroken = unit => !!unit.armorBroken || (unit.durCap57 > 0 && !unit.armorDur);

export function applySnakeVenom(target, { alive, log }) {
  if (!alive(target) || target.snakeVenom || !armorIsBroken(target)) return false;
  target.snakeVenom = true;
  log(target.name + ' queda envenenado.');
  return true;
}

export function tickSnakeVenom(unit, { alive, damage, log }) {
  if (!unit?.snakeVenom || !alive(unit)) return false;
  log(unit.name + ' · Veneno de serpiente: ' + damage(unit, 1, unit.armor || 0) + ' de daño.');
  return true;
}
