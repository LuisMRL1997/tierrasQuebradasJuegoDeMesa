export const TURN_SECONDS = 12;
export const COMBAT_COOLDOWN = 120;
export const turns = count => count * TURN_SECONDS;
export const RAT_PRINCE_SUMMON_COOLDOWN = turns(5);

export function catalogCooldown(description, fallback) {
  if (/una vez por combate/i.test(description ?? '')) return COMBAT_COOLDOWN;
  if (/una vez por turno/i.test(description ?? '')) return turns(1);
  return fallback;
}
