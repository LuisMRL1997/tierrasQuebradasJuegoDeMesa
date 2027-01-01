import { ARM } from '../data/armor.mjs';

// La durabilidad positiva prevalece sobre una bandera residual de guardados
// anteriores (el descanso ya reparaba la durabilidad, pero no la bandera).
export const isArmorBroken = unit => !!unit.armorBroken && !(unit.armorDur > 0);

// Al perder Versatilidad o Pericia, no se conserva una capacidad que ya no existe.
export function clampBrokenArmorResources(unit, getStats, catalog=ARM) {
  if (!getStats || !unit.id?.startsWith('p') || !isArmorBroken(unit) ||
      !catalog[unit.gear?.armor]?.attrs) return;
  const stats = getStats(unit);
  for (const resource of ['hp','fv','saves'])
    if (Number.isFinite(unit[resource]) && Number.isFinite(stats[resource]))
      unit[resource] = Math.min(unit[resource],stats[resource]);
}

// Las acciones de la ronda se asignan antes del turno individual. Si se rompe
// la ultraligera antes de que su dueño actúe, pierde la acción ya concedida.
export function breakArmor(unit, catalog=ARM) {
  if (!unit.armorBroken && unit.id?.startsWith('p') &&
      catalog[unit.gear?.armor]?.actions === 1)
    unit.actions = Math.max(0, (unit.actions || 0) - 1);
  unit.armorDur = 0;
  unit.armor = 0;
  unit.armorBroken = true;
}
