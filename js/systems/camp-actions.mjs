// Operaciones del mercader y preparación del grupo, sin acceder al DOM.
export function createCampActions(api) {
  const {ITEMS, ARM, REL, WEAP, AMMO_BAGS} = api;

  function purchaseTarget(game) {
    return game.party.find(p => p.id === game.buyFor) || game.party[0];
  }

  function bagLevel(p, key) {
    const value = p.ammoBags?.[key];
    return Number.isInteger(value) ? Math.max(0, Math.min(value, AMMO_BAGS[key].counts.length - 1)) : 0;
  }

  function bagsUnlocked(game) {
    return !!game && (game.stage > 0 || ['victory', 'won'].includes(game.phase));
  }

  function buy(game, kind, key) {
    const item = kind === 'item' ? ITEMS[key] : kind === 'armor' ? ARM[+key] : REL[key];
    if (game.gold < item.price) return false;
    if (kind === 'item') {
      const p = purchaseTarget(game);
      p.inventory[key] = (p.inventory[key] || 0) + 1;
    } else {
      const value = kind === 'armor' ? +key : key;
      if (game.stock[kind].includes(value)) return false;
      game.stock[kind].push(value);
    }
    game.gold -= item.price;
    return true;
  }

  function buyAmmoBag(game, key) {
    // La bolsa de piedras sigue en el catálogo por las partidas que ya la compraron.
    if (key === 'stone' || !Object.hasOwn(AMMO_BAGS, key) || !bagsUnlocked(game) || !['camp', 'victory', 'lost'].includes(game.phase)) return null;
    const p = purchaseTarget(game);
    const level = bagLevel(p, key);
    const price = AMMO_BAGS[key].prices[level];
    if (price === undefined || game.gold < price) return null;
    p.ammoBags ??= {};
    p.ammoBags[key] = level + 1;
    game.gold -= price;
    return {p, level: level + 1};
  }

  function buyStoreRelic(game, key) {
    const relic = REL[key];
    if (!relic?.store || game.gold < relic.price || !['camp', 'victory', 'won', 'lost'].includes(game.phase)) return false;
    game.gold -= relic.price;
    api.addRelic(game, key);
    return true;
  }

  // Los selectores históricos siguen siendo compatibles con sus reglas originales.
  function selectLegacyEquipment(game, p, slot, value) {
    if (slot === 'weapon' && api.canWeapon(p, +value)) {
      p.weapon = +value;
      if (WEAP[p.weapon][3] === 2) p.offhand = 'none';
    } else if (slot === 'armor' && game.stock.armor.includes(+value) && api.canArmor(p, +value)) {
      p.gear.armor = +value;
    } else if (slot.startsWith('relic:')) {
      const index = +slot.split(':')[1];
      if (index < api.relicCap(p) && game.stock.relic.includes(value) && (!p.gear.relics.includes(value) || value === 'none' || p.gear.relics[index] === value)) {
        while (p.gear.relics.length <= index) p.gear.relics.push('none');
        p.gear.relics[index] = value;
      }
    }
  }

  function hasPendingTalents(game) {
    return game.party.some(p => p.tp > 0 && api.talentOptions(p).some(key => api.canTalent(p, key)));
  }

  // Atributos y talentos son obligatorios; los puntos de habilidad pueden reservarse.
  function hasPendingAllocations(game) {
    return hasPendingTalents(game) || game.party.some(p => p.upgrade > 0);
  }

  // allowPending: al explorar, las decisiones pendientes no detienen la marcha.
  function advanceMission(game, {allowPending = false} = {}) {
    if (game.phase === 'won') return 'archive';
    // En la campaña explorada, perder un encuentro la termina; la expedición clásica admite reintento.
    if (game.phase === 'lost' && game.exploration) return 'over';
    if (!allowPending && hasPendingAllocations(game)) return null;
    if (!['camp','lost'].includes(game.phase)) game.stage++;
    return 'encounter';
  }

  function canTrain(game) {
    return !hasPendingAllocations(game) && !game.party.some(p => p.level >= 100);
  }

  return {purchaseTarget, bagLevel, bagsUnlocked, buy, buyAmmoBag, buyStoreRelic, selectLegacyEquipment, hasPendingTalents, hasPendingAllocations, advanceMission, canTrain};
}
