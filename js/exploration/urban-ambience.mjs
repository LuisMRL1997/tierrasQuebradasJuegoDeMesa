export function urbanAmbience(scenario, { x, z }, previous = null) {
  if (scenario !== 'cazal-streets') return null;
  const market = previous === 'market' ? 1 : 0;
  if (x >= -12 - market && x <= 7 + market && z >= -22 - market && z <= -13 + market) return 'market';
  const passage = previous === 'alley' ? 0.5 : 0;
  if (x >= 2 - passage && x <= 4 + passage && z >= -7.5 - passage && z <= -3.5 + passage) return 'alley';
  const alley = previous === 'alley' ? 1 : 0;
  if (Math.abs(z) >= 10 - alley) return 'alley';
  return null;
}
