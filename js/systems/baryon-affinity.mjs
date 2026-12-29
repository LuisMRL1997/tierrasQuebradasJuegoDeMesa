// Bonificaciones permanentes derivadas de los talentos de especialización.
// Los índices corresponden al catálogo ATTR (no a los puntos asignados).
export const SPECIALIZATION_ATTRIBUTE = Object.freeze({
  fire: 8,
  water: 2,
  air: 1,
  earth: 4,
  wild: 0,
  frost: 7,
  electric: 3,
  normality: 5,
  distortion: 5
});

export function specializationAttributeBonus(hero, index = 6) {
  if (hero?.cls !== 'conjurador' || hero.ecoBorrowing) return 0;
  const talents = new Set(hero.talents || []);
  const rank = talents.has('cjAdapt3') ? 3 :
    talents.has('cjAdapt2') ? 2 : talents.has('cjAdapt') ? 1 : 0;
  const multiplier = index === 6 ? [1, 2, 2, 3][rank] : [1, 1, 2, 2][rank];
  const count = Object.entries(SPECIALIZATION_ATTRIBUTE).filter(([key, attribute]) =>
    talents.has(key) && (index === 6 || index === attribute)).length;
  return count * multiplier;
}
