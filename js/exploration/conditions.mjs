// Condiciones y efectos declarativos de diálogos, puertas e interacciones. Puros sobre el estado.
import { questReady } from './quest-progress.mjs';

const ID = '[a-z0-9]+(?:[_-][a-z0-9]+)*';
export const QUEST_STATUS = Object.freeze(['accepted', 'done']);
const STATUS = QUEST_STATUS.join('|');
export const CONDITION = new RegExp(`^!?(?:(?:flag|item|encounter|ready):${ID}|quest:${ID}:(?:${STATUS}))$`);
// «unlock» admite el identificador de la transición o «mapa/transicion».
export const EFFECT = new RegExp(`^(?:(?:set|give):${ID}|unlock:${ID}(?:/${ID})?|quest:${ID}:(?:${STATUS}))$`);

function holds(state, condition) {
  const negated = condition.startsWith('!');
  const [kind, id, status] = condition.slice(negated ? 1 : 0).split(':');
  const found = {
    flag: () => state.flags.includes(id),
    item: () => state.items.includes(id),
    encounter: () => state.encounters.includes(id),
    quest: () => state.quests[id] === status,
    ready: () => questReady(state, id)
  }[kind]();
  return found !== negated;
}

export const meets = (state, conditions = []) => conditions.every(condition => holds(state, condition));

const added = (list, value) => (list.includes(value) ? list : [...list, value]);

export function applyEffects(state, effects = []) {
  return effects.reduce((next, effect) => {
    const [kind, id, status] = effect.split(':');
    if (kind === 'set') return { ...next, flags: added(next.flags, id) };
    if (kind === 'give') return { ...next, items: added(next.items, id) };
    if (kind === 'unlock') return { ...next, unlocked: added(next.unlocked, id) };
    // Una misión terminada no vuelve a abrirse.
    if (next.quests[id] === 'done') return next;
    return { ...next, quests: { ...next.quests, [id]: status } };
  }, state);
}
