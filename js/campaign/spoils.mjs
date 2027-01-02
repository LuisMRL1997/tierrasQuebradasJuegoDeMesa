// Botín y experiencia de cada victoria en campaña, anotados una sola vez en la partida.
import { groupLevel, XP_PER_LEVEL } from './experience.mjs';
import { grantGear } from '../systems/unique-gear.mjs';

export { groupExperience } from './experience.mjs';

export function collectSpoils(game, { encounterId, goldBefore }) {
  game.spoils ??= {};
  if (game.spoils[encounterId]) return false;
  const reward = game.rewardedEncounters?.[encounterId];
  const experience = game.campaignExperience?.encounterId === encounterId ? game.campaignExperience : null;
  const practice = game.practice || game.isPractice || game.training;
  game.spoils[encounterId] = {
    xp: experience?.xp ?? (practice || game.campaignExperience ? 0 : XP_PER_LEVEL),
    level: groupLevel(game),
    ...(experience ? { levels: experience.levels } : {}),
    // Los combates guardados sin el oro de partida no permiten saber cuánto se ganó.
    coins: goldBefore === undefined ? null : Math.max(0, game.gold - goldBefore),
    loot: reward ? [{
      id: `${encounterId}:0`, category: reward.category, key: reward.key,
      relicId: reward.category === 'relic' ? reward.unitId : null, owner: null
    }] : [],
    seen: false
  };
  return true;
}

export const pendingReport = game =>
  Object.entries(game?.spoils ?? {}).find(([, entry]) => !entry.seen) ?? null;

const holder = (game, relicId) => game.party.find(unit => unit.gear?.relics?.includes(relicId));

const openLoot = game =>
  Object.values(game?.spoils ?? {}).flatMap(entry => entry.loot).filter(item => !item.owner);

export const unassignedLoot = game =>
  openLoot(game).filter(item => !(item.relicId && holder(game, item.relicId)));

// Reclamar la reliquia por otra vía cierra su reparto, aunque después se desequipe.
export function closeRelicLoot(game, relicId, unitId) {
  for (const item of openLoot(game)) if (item.relicId === relicId) item.owner = unitId;
}

// No pueden quedar más libros por repartir que ejemplares en la bolsa común.
export function reconcileBookLoot(game, key, unitId) {
  const pending = openLoot(game).filter(item => item.category === 'book' && item.key === key);
  for (const item of pending.slice(0, Math.max(0, pending.length - (game.books?.[key] ?? 0)))) item.owner = unitId;
}

// La reliquia queda reservada a su dueño; el libro pasa de la bolsa común a la suya.
export function assignLoot(game, lootId, unitId) {
  const item = unassignedLoot(game).find(entry => entry.id === lootId);
  const unit = game.party.find(entry => entry.id === unitId);
  if (!item || !unit) return false;
  if (item.category === 'relic') {
    const record = game.relicInventory.find(entry => entry.id === item.relicId);
    if (record) record.owner = unit.id;
  } else if (item.category === 'gear') {
    grantGear(unit, item.key);
  } else if (game.books?.[item.key] > 0) {
    game.books[item.key]--;
    unit.books ??= {};
    unit.books[item.key] = (unit.books[item.key] ?? 0) + 1;
  }
  item.owner = unit.id;
  return true;
}

// Cambia de inventario una reliquia sin equipar o una unidad de un consumible.
export function giveRelic(game, relicId, unitId) {
  const record = game.relicInventory.find(entry => entry.id === relicId);
  if (!record || holder(game, relicId) || !game.party.some(unit => unit.id === unitId)) return false;
  record.owner = unitId;
  closeRelicLoot(game, relicId, unitId);
  return true;
}

export function giveItem(game, fromId, toId, key) {
  const from = game.party.find(unit => unit.id === fromId);
  const to = game.party.find(unit => unit.id === toId);
  if (!from || !to || from === to || !(from.inventory?.[key] > 0)) return false;
  from.inventory[key]--;
  if (from.extraAmmo?.[key] > 0) {
    from.extraAmmo[key]--;
    to.extraAmmo = { ...to.extraAmmo, [key]: (to.extraAmmo?.[key] ?? 0) + 1 };
  }
  to.inventory[key] = (to.inventory[key] ?? 0) + 1;
  return true;
}
