// Sonidos de la campaña abierta: solo lo que aparece en el estado confirmado al compararlo con el anterior.
import { ITEMS } from '../data/items.mjs';
import { THROW_ITEMS } from '../data/throwables.mjs';

const FOOD = new Set(['bread', 'water', 'potion', 'will']);

const itemSound = key => {
  if (Object.hasOwn(THROW_ITEMS, key)) return 'campaign.blade';
  if (FOOD.has(key)) return 'campaign.food';
  return Object.hasOwn(ITEMS, key) ? 'world.pickup' : null;
};
const total = values => Object.values(values ?? {}).reduce((sum, value) => sum + (Number(value) || 0), 0);

export function campaignSnapshot(state) {
  const exploration = state.exploration ?? {};
  const party = state.party ?? [];
  const items = {};
  for (const hero of party) {
    for (const [key, count] of Object.entries(hero.inventory ?? {})) items[key] = (items[key] ?? 0) + (Number(count) || 0);
  }
  return {
    money: (state.gold ?? 0) + total(state.wallets),
    // La experiencia de cada victoria queda anotada con su botín.
    xp: Object.values(state.spoils ?? {}).reduce((sum, entry) => sum + (entry.xp ?? 0), 0),
    items,
    relics: (state.relicInventory ?? []).length,
    containers: new Map(Object.entries(state.containers ?? {})),
    quests: new Map(Object.entries(exploration.quests ?? {})),
    objectives: (exploration.items ?? []).length,
    unlocked: (exploration.unlocked ?? []).length,
    encounters: (exploration.encounters ?? []).length,
    places: (exploration.discovered ?? []).length + (exploration.visited ?? []).length,
    fighting: !!exploration.combat,
    pings: exploration.pingCount ?? 0
  };
}

export function campaignSounds(before, after) {
  if (!before) return [];
  const found = new Set();
  if (after.pings > before.pings) found.add('campaign.ping');
  if (after.fighting && !before.fighting) found.add('campaign.encounter');
  let searched = false;
  for (const [id, record] of after.containers) {
    if (before.containers.has(id)) continue;
    searched = true;
    found.add('campaign.search');
    if (record.loot?.category === 'coins') found.add('campaign.coins');
    else found.add(itemSound(record.loot?.key) ?? 'world.pickup');
  }
  const gained = Object.keys(after.items).filter(key => after.items[key] > (before.items[key] ?? 0));
  const paid = after.money < before.money;
  if (paid && (gained.length || after.relics > before.relics)) found.add('campaign.trade');
  else if (!searched) for (const key of gained) found.add(itemSound(key));
  if (!searched && after.money > before.money) found.add('campaign.coins');
  if (!paid && after.relics > before.relics) found.add('ui.reward');
  if (after.xp > before.xp) found.add('campaign.xp');
  for (const [id, status] of after.quests) {
    if (before.quests.get(id) !== status) found.add(status === 'done' ? 'campaign.questdone' : 'campaign.quest');
  }
  if (after.objectives > before.objectives || after.encounters > before.encounters) found.add('campaign.objective');
  if (after.unlocked > before.unlocked) found.add('campaign.unlock');
  if (after.places > before.places) found.add('campaign.discover');
  found.delete(null);
  return [...found];
}

export function createCampaignObserver(play) {
  let last = null;
  let key = null;
  return {
    observe(state, { id = 'local' } = {}) {
      if (!state.exploration) return;
      const next = campaignSnapshot(state);
      // Durante el combate solo se anuncia que ha empezado; el botín se oye al volver.
      if (id === key && next.fighting) {
        if (!last.fighting) play('campaign.encounter');
        last = { ...last, fighting: true };
        return;
      }
      if (id === key) for (const sound of campaignSounds(last, next)) play(sound);
      key = id;
      last = next;
    },
    reset() {
      last = null;
      key = null;
    }
  };
}
