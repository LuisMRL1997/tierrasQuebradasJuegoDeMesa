// Diario: lo que este grupo sabe de cada misión, deducido del estado de exploración. Puro.
import { QUESTS } from '../data/quests.mjs';
import { questProgress, questReady } from './quest-progress.mjs';

export const JOURNAL_GROUPS = Object.freeze(['active', 'available', 'done']);

// De una misión se sabe algo cuando está anotada o cuando alguien ha hablado con quien la encarga.
// `maps` son los escenarios visitados de cualquier región, que dicen qué conversación tiene cada PNJ.
function heard(state, quest, maps) {
  const map = maps.find(item => item.id === quest.giver.map);
  const npc = map?.npcs.find(item => item.id === quest.giver.npc);
  return Boolean(npc) && state.used.some(key => key === `${map.id}/${npc.interaction}`
    || key.endsWith(`/${map.id}/${npc.interaction}`));
}

function group(state, id, maps) {
  if (state.quests[id] === 'done') return 'done';
  if (state.quests[id] === 'accepted') return 'active';
  return heard(state, QUESTS[id], maps) ? 'available' : null;
}

function objective(state, id, status, giver) {
  if (status === 'done') return 'Completada.';
  if (status === 'available') return `Habla con ${giver} para aceptar el encargo.`;
  const progress = questProgress(state, id);
  if (!progress) return QUESTS[id].goal ?? QUESTS[id].summary;
  const count = `${progress.done}/${progress.total} ${progress.unit}`;
  return questReady(state, id) ? `${count}. Vuelve con ${giver} para entregarla.` : `${count}.`;
}

export function questJournal(state, maps) {
  return Object.entries(QUESTS).flatMap(([id, quest]) => {
    const status = group(state, id, maps);
    if (!status) return [];
    const giver = maps.find(item => item.id === quest.giver.map)?.npcs
      .find(item => item.id === quest.giver.npc)?.name ?? 'quien la encargó';
    return [{
      id, status, kind: quest.kind, title: quest.title, summary: quest.summary,
      ready: questReady(state, id), progress: status === 'active' ? questProgress(state, id) : null,
      objective: objective(state, id, status, giver)
    }];
  });
}
