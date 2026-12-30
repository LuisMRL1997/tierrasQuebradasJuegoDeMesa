// Botín y experiencia de cada victoria en campaña, anotados una sola vez en la partida.

// Cada victoria sigue valiendo un nivel: la experiencia solo lo expresa en puntos.
export const XP_PER_LEVEL = 100;

export const groupExperience = game => XP_PER_LEVEL * (Math.max(...game.party.map(unit => unit.level)) - 1);

export function collectSpoils(game, { encounterId, goldBefore }) {
  game.spoils ??= {};
  if (game.spoils[encounterId]) return false;
  const reward = game.rewardedEncounters?.[encounterId];
  game.spoils[encounterId] = {
    xp: XP_PER_LEVEL,
    level: Math.max(...game.party.map(unit => unit.level)),
    coins: Math.max(0, game.gold - goldBefore),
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

// Una reliquia que alguien ya se puso no espera reparto.
export const unassignedLoot = game =>
  Object.values(game?.spoils ?? {}).flatMap(entry => entry.loot)
    .filter(item => !item.owner && !(item.relicId && holder(game, item.relicId)));

// La reliquia queda reservada a su dueño; el libro pasa de la bolsa común a la suya.
export function assignLoot(game, lootId, unitId) {
  const item = unassignedLoot(game).find(entry => entry.id === lootId);
  const unit = game.party.find(entry => entry.id === unitId);
  if (!item || !unit) return false;
  if (item.category === 'relic') {
    const record = game.relicInventory.find(entry => entry.id === item.relicId);
    if (record) record.owner = unit.id;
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
  return true;
}

export function giveItem(game, fromId, toId, key) {
  const from = game.party.find(unit => unit.id === fromId);
  const to = game.party.find(unit => unit.id === toId);
  if (!from || !to || from === to || !(from.inventory?.[key] > 0)) return false;
  from.inventory[key]--;
  to.inventory[key] = (to.inventory[key] ?? 0) + 1;
  return true;
}
