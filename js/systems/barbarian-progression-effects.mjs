// Rangos de Frenesí y mejoras de talentos: compartidos por reglas y descripciones.
export const frenzyRank = p => p.baFrenzyState?.rank ?? 1;
export const frenzyDexterity = (rank, ira) => 2 * rank + (ira === 6 ? 2 : 0);
export const frenzyProtection = (rank, ira) => Math.ceil(rank / 2) + (ira === 6 ? 1 : 0);
export const furyBoostDamage = p => p.baFuryBoost ? (p.baFuryBoostRank ?? 1) + 2 : 0;
export const frenzyShoutDamage = p => p.baFrenzyState?.type === 'baFrenzyWar' ? Math.ceil(frenzyRank(p) / 2) : 0;
export const voiceRange = rank => Math.min(2, rank);
export const rushRange = rank => 2 * Math.min(2, rank);

// Los guardados antiguos usan booleanos para los contadores de un solo uso.
export const useCount = value => value === true ? 1 : Number(value || 0);
export function grantRewardAction(p, current) {
  if (current === p) p.actions++;
  else p.baPendingAction = useCount(p.baPendingAction) + 1;
}

export function protectFromChallenged(p, enemy, damage) {
  if (damage <= 0 || p.cls !== 'barbaro' || p.baFrenzyState?.type !== 'baFrenzyChallenge' ||
      frenzyRank(p) < 2 || p.baFrenzyGuardUsed || enemy?.baChallenge?.id !== p.id) return damage;
  p.baFrenzyGuardUsed = true;
  return damage - 1;
}
