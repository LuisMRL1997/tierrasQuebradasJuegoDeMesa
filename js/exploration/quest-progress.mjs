// Avance de las misiones deducido del estado de exploración. Puro.
import { QUESTS } from '../data/quests.mjs';

export function questProgress(state, id) {
  const objective = QUESTS[id]?.objective;
  if (!objective) return null;
  const done = objective.ids.filter(item => state[objective.kind].includes(item)).length;
  return { done, total: objective.ids.length, unit: objective.unit };
}

export function questReady(state, id) {
  const progress = questProgress(state, id);
  return state.quests[id] === 'accepted' && progress !== null && progress.done === progress.total;
}
