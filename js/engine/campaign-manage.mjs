// Economía y gestión de la campaña compartida: cada jugador solo cambia lo de su héroe.
import { awardLoot, creditWallets, tallyVotes } from '../campaign/distribution.mjs';
import { sellItem, sellLoot } from '../campaign/rewards.mjs';
import { sellGear, toggleAccessory } from '../campaign/unique-gear-actions.mjs';
import { assignLoot, giveItem, giveRelic, unassignedLoot } from '../campaign/spoils.mjs';
import { ARM, UNIQUE_ARMOR } from '../data/armor.mjs';
import { ITEMS } from '../data/items.mjs';
import { THROW_ITEMS } from '../data/throwables.mjs';
import { WEAP } from '../data/weapons.mjs';
import { chooseTraitOption } from '../systems/traits.mjs';

// Argumentos de cada operación; todos son textos cortos.
const OPERATIONS = Object.freeze({
  skill: 2, talent: 1, discard: 2, attribute: 1, offhand: 1, equip: 2, equipRelic: 1, unequipRelic: 1,
  book: 1, accessory: 1, sellGear: 1, sellItem: 1, giveItem: 2, giveRelic: 2, buy: 2, buyBag: 1, buyRelic: 1, rest: 0, lootVote: 2, traitVote: 1
});

// El botín de monedas se reparte en cuanto entra: el fondo común queda siempre vacío.
export function shareCoins(game) {
  const heroes = game.party.map(unit => unit.id);
  game.wallets = creditWallets(game.wallets ?? {}, game.gold, heroes);
  game.gold = 0;
}

export function createCampaignManage({ domain, random, near }) {
  const voters = game => game.party.map(unit => unit.id);

  // Las operaciones de compra trabajan sobre el oro de la partida: se les presta la bolsa del comprador.
  function spend(game, hero, purchase) {
    game.gold = game.wallets[hero.id];
    game.buyFor = hero.id;
    const bought = purchase();
    game.wallets = { ...game.wallets, [hero.id]: game.gold };
    game.gold = 0;
    return !!bought;
  }

  function settleLoot(game) {
    const members = voters(game);
    for (const item of unassignedLoot(game)) {
      const votes = game.lootVotes?.[item.id] ?? {};
      if (members.some(member => !votes[member])) continue;
      const winner = awardLoot({ items: [item], votes: game.lootVotes, members: [...members, 'sell'], voters: members, random })[item.id];
      const settled = winner === 'sell' ? sellLoot(game, item.id) : winner && assignLoot(game, item.id, winner);
      if (settled) delete game.lootVotes[item.id];
    }
  }

  const operations = {
    skill: (game, hero, key, delta) => ['1', '-1'].includes(delta) && domain.skillPool(hero).includes(key) &&
      domain.characterOperations.changeSkill(hero, key, delta, false),
    talent: (game, hero, key) => domain.characterOperations.changeTalent(hero, key, false),
    discard: (game, hero, kind, key) => domain.characterOperations.changeDiscard(hero, kind, key),
    attribute: (game, hero, index) => /^\d$/.test(index) && domain.allocateUpgradePoint(hero, Number(index), () => {}),
    offhand: (game, hero, value) => (domain.characterOperations.changeOffhand(hero, value), true),
    equip: (game, hero, slot, value) => ['weapon', 'armor', 'offhand'].includes(slot) &&
      (slot === 'offhand' || Object.hasOwn(slot === 'weapon' ? WEAP : ARM, value)) &&
      (slot !== 'armor' || UNIQUE_ARMOR.has(Number(value)) || game.stock.armor.includes(Number(value))) &&
      domain.characterOperations.changeEquipment(hero, slot, value, false),
    // Una reliquia sin dueño todavía está en reparto: nadie puede tomarla antes del voto.
    equipRelic: (game, hero, id) => game.relicInventory.some(item => item.id === id && item.owner === hero.id) &&
      domain.equipRelic(hero, id),
    unequipRelic: (game, hero, id) => domain.unequipRelic(hero, id),
    accessory: (game, hero, key) => toggleAccessory(game, hero.id, key),
    sellGear: (game, hero, gearKey) => sellGear(game, hero.id, gearKey),
    sellItem: (game, hero, key) => near(game, hero, 'merchant') && spend(game, hero, () => sellItem(game, hero.id, key)),
    book(game, hero, key) {
      if (!(hero.books?.[key] > 0)) return false;
      const used = domain.addBook(hero, key);
      if (used) domain.progressionClamp(hero);
      return used;
    },
    giveItem: (game, hero, key, to) => giveItem(game, hero.id, to, key),
    giveRelic: (game, hero, id, to) => game.relicInventory.some(item => item.id === id && item.owner === hero.id) &&
      giveRelic(game, id, to),
    buy(game, hero, kind, key) {
      const catalog = { item: ITEMS, armor: ARM }[kind];
      // Los arrojadizos no se venden sueltos: tienen precio cero y van en zurrones.
      if (!near(game, hero, 'merchant', { kind, key }) || !catalog || !Object.hasOwn(catalog, key) || Object.hasOwn(THROW_ITEMS, key)) return false;
      return spend(game, hero, () => domain.campOperations.buy(game, kind, key));
    },
    buyBag: (game, hero, key) => near(game, hero, 'merchant', { kind: 'bag', key }) &&
      spend(game, hero, () => domain.campOperations.buyAmmoBag(game, key)),
    buyRelic(game, hero, key) {
      if (!near(game, hero, 'merchant', { kind: 'relic', key })) return false;
      const bought = spend(game, hero, () => domain.campOperations.buyStoreRelic(game, key));
      if (bought) game.relicInventory.at(-1).owner = hero.id;
      return bought;
    },
    rest(game, hero) {
      if (!near(game, hero, 'rest')) return false;
      for (const unit of game.party) {
        const wasBroken = unit.armorBroken;
        if (wasBroken) unit.armorBroken = false;
        const stats = domain.getStats(unit);
        Object.assign(unit, { hp: stats.hp, fv: stats.fv, armorDur: stats.dur });
        if (wasBroken) unit.armor = stats.armor;
      }
      return true;
    },
    lootVote(game, hero, lootId, to) {
      if (!unassignedLoot(game).some(item => item.id === lootId) || ![...voters(game), 'sell'].includes(to)) return false;
      game.lootVotes ??= {};
      game.lootVotes[lootId] = { ...game.lootVotes[lootId], [hero.id]: to };
      settleLoot(game);
      return true;
    },
    traitVote(game, hero, key) {
      const choice = game.traitChoices?.[0];
      if (!choice?.options.includes(key)) return false;
      game.traitVotes = { ...game.traitVotes, [hero.id]: key };
      const members = voters(game);
      if (members.every(member => game.traitVotes[member])) {
        chooseTraitOption(game, 0, tallyVotes(choice.options, game.traitVotes, members, random));
        game.traitVotes = {};
      }
      return true;
    }
  };

  function apply(game, heroId, name, args) {
    if (!Object.hasOwn(OPERATIONS, name) || !Array.isArray(args) || args.length !== OPERATIONS[name] ||
        !args.every(value => typeof value === 'string' && value.length <= 40)) return 'INVALID_COMMAND';
    const hero = game.party.find(unit => unit.id === heroId);
    return operations[name](game, hero, ...args) ? null : 'ILLEGAL_ACTION';
  }

  return Object.freeze({ apply });
}
