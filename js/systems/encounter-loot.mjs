// Botín propio de un encuentro de región. Se anota como la recompensa habitual, una vez por combate.
import { rollLoot } from '../campaign/loot-roll.mjs';
import { addRelic } from './relics.mjs';

export function grantEncounterLoot(state, encounterId, random) {
  const table = state.encounterReward?.loot;
  state.rewardedEncounters ??= {};
  if (!table || state.rewardedEncounters[encounterId]) return;
  const drop = rollLoot(table, random);
  const reward = { category: drop.category, key: drop.key };
  if (drop.category === 'relic') reward.unitId = addRelic(state, drop.key).id;
  if (drop.category === 'book') {
    state.books ??= {};
    state.books[drop.key] = (state.books[drop.key] ?? 0) + 1;
  }
  state.rewardedEncounters[encounterId] = reward;
}
