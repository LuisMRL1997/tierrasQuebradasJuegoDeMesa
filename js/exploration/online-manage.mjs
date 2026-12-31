// Personajes y comerciante de la campaña compartida: las vistas del refugio envían cada cambio al servidor.
import { unassignedLoot } from '../campaign/spoils.mjs';
import { BOOKS } from '../data/books.mjs';
import { ITEMS } from '../data/items.mjs';
import { REL } from '../data/relics.mjs';
import { THROW_ITEMS } from '../data/throwables.mjs';
import { createManagePanel } from '../ui/manage-panel.mjs';
import { mountOnlineSession } from './online-session.mjs';
import { watchHeroPortraits } from '../ui/hero-portraits.mjs';
import { installAudio } from '../audio/index.mjs';

// request: { api, mode: 'characters' | 'shop' }
function start({ api, mode, stock = null }) {
  const hero = api.heroId();
  // Las órdenes rechazadas devuelven false a la vista; el estado confirmado llega del servidor.
  const send = (op, ...args) => {
    api.send({ kind: 'manage', op, args: args.map(String) }).then(result => {
      if (!result.accepted) document.querySelector('#manage-status').textContent = 'El servidor no admite ese cambio.';
      refresh();
    });
    return false;
  };
  const only = (unit, op, ...args) => (unit.id === hero ? send(op, ...args) : false);
  const session = mountOnlineSession(domain => {
    const replace = (target, methods) => Object.defineProperties(target, Object.fromEntries(Object.entries(methods)
      .map(([name, value]) => [name, { value, enumerable: true, configurable: true }])));
    const copy = source => Object.defineProperties({}, Object.getOwnPropertyDescriptors(source));
    const campOperations = domain.campOperations;
    return replace(domain, {
      characterOperations: replace(copy(domain.characterOperations), {
        changeSkill: (unit, key, delta) => only(unit, 'skill', key, delta),
        changeTalent: (unit, key) => only(unit, 'talent', key),
        changeDiscard: (unit, kind, key) => only(unit, 'discard', kind, key),
        changeOffhand: (unit, value) => only(unit, 'offhand', value),
        changeEquipment: (unit, slot, value) => only(unit, 'equip', slot, value)
      }),
      campOperations: replace(copy(campOperations), {
        purchaseTarget: game => game.party.find(unit => unit.id === hero),
        buy: (game, kind, key) => send('buy', kind, key),
        buyAmmoBag: (game, key) => send('buyBag', key),
        buyStoreRelic: (game, key) => send('buyRelic', key)
      }),
      allocateUpgradePoint: (unit, index) => only(unit, 'attribute', index),
      equipRelic: (unit, id) => (only(unit, 'equipRelic', id), true),
      unequipRelic: (unit, id) => (only(unit, 'unequipRelic', id), true),
      addBook: (unit, key) => only(unit, 'book', key),
      upgradeGear: () => false,
      save: () => true
    });
  });
  const { ports, panels } = session;
  let panel = null;
  let seq = -1;
  let resolve;

  function refresh(force = true) {
    const snapshot = api.view().snapshot;
    if (!panel || !snapshot?.game || (!force && snapshot.seq === seq)) return;
    seq = snapshot.seq;
    const state = structuredClone(snapshot.game);
    state.gold = state.wallets?.[hero] ?? 0;
    state.buyFor = hero;
    // El servidor entrega cada compra al héroe de quien la paga.
    state.buyOnly = hero;
    // Un libro de la bolsa común sigue en reparto: solo se lee el propio.
    state.books = {};
    const view = ports.sessionState;
    state.relicTarget = view.state?.relicTarget ?? hero;
    view.state = state;
    panel.render();
    markVotes(state);
  }

  function markVotes(state) {
    const names = Object.fromEntries(state.party.map(unit => [unit.id, unit.name]));
    document.querySelectorAll('[data-loot]').forEach(select => {
      const votes = state.lootVotes?.[select.dataset.loot] ?? {};
      select.value = votes[hero] ?? '';
      select.options[0].textContent = 'Votar por…';
      const note = document.createElement('small');
      note.textContent = Object.entries(votes).map(([voter, to]) => `${names[voter]} → ${names[to] ?? 'vender'}`).join(' · ') || 'Sin votos';
      select.after(note);
    });
  }

  return new Promise(done => {
    ports.sessionState.state = structuredClone(api.view().snapshot.game);
    const unsubscribe = api.subscribe(() => refresh(false));
    resolve = () => {
      unsubscribe();
      done();
    };
    panel = createManagePanel({
      document, views: panels, domain: ports.domain, mode, initial: hero, stock,
      catalogs: { BOOKS, ITEMS, REL, THROW_ITEMS },
      getState: () => ports.sessionState.state,
      save: () => true,
      close: resolve,
      online: {
        hero,
        lootVote: (game, id, to) => !!to && send('lootVote', id, to),
        traitVote: key => send('traitVote', key),
        gear: {
          toggle: (game, id, key) => id === hero && send('accessory', key),
          sell: (game, id, key) => id === hero && send('sellGear', key),
          sellItem: (game, id, key) => id === hero && send('sellItem', key)
        },
        actions: {
          giveItem: (game, from, to, key) => !!to && from === hero && send('giveItem', key, to),
          giveRelic: (game, id, to) => !!to && send('giveRelic', id, to),
          unassignedLoot
        }
      }
    });
    panels.use(() => panel.render());
    refresh();
  });
}

window.tqOnlineManage = { start };
installAudio(window, { button: true });
watchHeroPortraits(document);
