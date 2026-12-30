// Relación entre la exploración y la campaña guardada. Las reglas de avance son las del refugio.

export const DEMO_CAMPAIGN = 'exploracion-demo';

// Capítulo que la campaña tiene pendiente de jugar.
export const pendingStage = game => (['victory', 'won'].includes(game.phase) ? game.stage + 1 : game.stage);

export function encounterBlock(game, stage, hasPendingTalents) {
  if (game.phase === 'battle') return 'La campaña tiene otro combate en curso. Termínalo antes.';
  if (game.phase === 'won' || pendingStage(game) > stage) return 'Tu campaña ya superó este combate.';
  if (pendingStage(game) < stage) return 'Tu campaña todavía no ha llegado a este combate.';
  if (hasPendingTalents) return 'Hay talentos sin asignar: repártelos en el refugio antes de combatir.';
  return null;
}

// Antes de entrar en combate. done: la campaña ya lo dejó atrás y se anota sin repetir recompensas.
// Sin campaña todavía (demostración) se parte del primer capítulo.
export function checkEncounter(game, stage) {
  const current = game ?? { phase: 'camp', stage: 0 };
  const message = encounterBlock(current, stage, false);
  if (!message) return null;
  return { message, done: current.phase === 'won' || (current.phase !== 'battle' && pendingStage(current) > stage) };
}

// Desenlace de un combate ya anotado en la campaña. null: el combate no llegó a empezar.
export function battleOutcome(game, combat) {
  const resolved = game.resolvedEncounters?.includes(combat.encounterId);
  if (game.phase === 'battle' && game.encounterId === combat.encounterId) return { pending: true };
  if (!resolved) return null;
  const won = game.stage > combat.stage || ['victory', 'won'].includes(game.phase);
  // Las posiciones finales solo valen si no se ha jugado otro combate después.
  const units = game.encounterId === combat.encounterId ? game.party.map(({ x, y, hp }) => ({ x, y, hp })) : null;
  return { pending: false, won, units };
}
