// Panel de personajes y tienda al explorar. Reutiliza las vistas del refugio; no calcula reglas.
import { itemSaleValue, sellItem, sellLoot } from '../campaign/rewards.mjs';
import { groupExperience, partialExperience, XP_PER_LEVEL } from '../campaign/experience.mjs';
import { ITEMS } from '../data/items.mjs';
import { assignLoot, giveItem, giveRelic, unassignedLoot } from '../campaign/spoils.mjs';
import { sellGear, toggleAccessory } from '../campaign/unique-gear-actions.mjs';
import { ATTR, S } from '../data/catalogs.mjs';
import { gearName } from '../campaign/loot-names.mjs';
import { ACCESSORIES } from '../data/unique-gear.mjs';
import { createInventoryTab } from './manage-inventory.mjs';
import { manageHints } from '../tutorial/lessons.mjs';
import { showTutorial } from '../tutorial/view.mjs';

export const MANAGE_TABS = Object.freeze([
  ['gear', 'Equipamiento'], ['stats', 'Estadísticas'], ['known', 'Habilidades aprendidas'],
  ['learn', 'Aprendizaje de habilidades'], ['talents', 'Talentos'], ['traits', 'Rasgos'],
  ['relics', 'Reliquias'], ['inventory', 'Inventario']
]);

export function createManagePanel({document, views, domain, catalogs, mode, initial, getState, save, close, stock = null,
  // Partida compartida: { hero, lootVote(id, to), traitVote(key) }. Solo se edita el héroe propio.
  online = null}) {
  const $ = selector => document.querySelector(selector);
  const {esc} = views;
  const shop = mode === 'shop';
  let tab = 'gear';
  let selected = initial;
  const commit = () => { save(); render(); };
  const inventory = createInventoryTab({
    document, views, domain, catalogs, getState, commit,
    actions: {assignLoot: online?.lootVote
      ?? ((game, id, to) => (to === 'sell' ? sellLoot(game, id) : assignLoot(game, id, to))), giveItem, giveRelic, unassignedLoot, ...online?.actions}
  });

  // Las fichas ajenas se pueden consultar, no tocar.
  function lock(unit) {
    if (!online || unit.id === online.hero) return;
    document.querySelectorAll('#campbody :is(button, select, input):not([data-loot], [data-trait-choice], #relicTarget)')
      .forEach(element => { element.disabled = true; });
  }

  // Se vende de la mochila de quien está comprando.
  function renderSales() {
    const game = getState();
    const seller = game.party.find(entry => entry.id === game.buyFor) ?? game.party[0];
    const owned = Object.keys(ITEMS).filter(key => ITEMS[key].price && seller.inventory?.[key] > 0);
    const body = document.querySelector('#campbody');
    body.insertAdjacentHTML('beforeend', `<h2>Vender</h2><div class="shopgrid">${owned.map(key =>
      `<div class="shopitem"><h3>${esc(ITEMS[key].name)} ×${seller.inventory[key]}</h3>`
      + `<button type="button" data-sell-item="${key}">Vender por ◈ ${itemSaleValue(key)}</button></div>`).join('')
      || '<p class="muted">No hay nada que vender.</p>'}</div>`);
    const sell = online?.gear.sellItem ?? sellItem;
    body.querySelectorAll('[data-sell-item]').forEach(button => button.onclick = () => {
      if (sell(getState(), seller.id, button.dataset.sellItem)) commit();
    });
  }

  function uniques(unit) {
    return (unit.uniqueGear ?? []).map(gearKey => {
      const [kind, value] = gearKey.split(':');
      const worn = kind === 'accessory' && unit.gear?.[ACCESSORIES[value].slot] === value;
      return `<div class="alloc-row"><div><strong>${esc(gearName(gearKey))}</strong></div>${kind === 'accessory'
        ? `<button type="button" data-accessory="${esc(value)}">${worn ? 'Quitar' : 'Equipar'}</button>` : ''}`
        + `<button type="button" data-sell-gear="${esc(gearKey)}">Vender</button></div>`;
    }).join('');
  }

  function stats(unit, state) {
    const partial = partialExperience(state);
    return `<section class="panel"><p>Nivel ${unit.level} · ${unit.upgrade || 0} punto(s) por asignar</p>
      <p>${groupExperience(state)} XP acumulados · Faltan ${XP_PER_LEVEL - partial} XP para el siguiente nivel.</p>
      <progress aria-label="Experiencia para el siguiente nivel" max="${XP_PER_LEVEL}" value="${partial}"></progress>${ATTR.map((name, i) =>
      `<div class="alloc-row"><div><strong>${esc(name)}</strong></div><b>${views.attrLabel(unit, i)}</b><button type="button" data-up="${unit.id},${i}" aria-label="Aumentar ${esc(name)}" ${unit.upgrade ? '' : 'disabled'}>+</button></div>`
    ).join('')}${views.previewStats(unit)}</section>`;
  }

  function known(unit) {
    const skills = domain.skillPool(unit).filter(key => domain.rank(unit, key) > 0);
    return `<section class="panel">${skills.map(key =>
      `<div class="campsection"><h3>${esc(S[key][0])} · rango ${domain.rank(unit, key)}</h3><p>${domain.skillDescription(unit, key)}</p></div>`
    ).join('') || '<p class="muted">Todavía no ha aprendido habilidades.</p>'}</section>`;
  }

  const bodies = {
    gear: unit => `<section class="panel">${views.equipmentPicker(unit, unit.id, false)}<div class="campsection">${views.gearControls(unit)}</div>${uniques(unit)}</section>`,
    stats,
    known,
    learn: unit => `<section class="panel">${views.wisdomUI(unit, unit.id, false)}</section>`,
    talents: unit => `<section class="panel"><p>${unit.tp || 0} punto(s) de talento</p>${views.talentUI(unit, unit.id, false)}</section>`,
    inventory: inventory.html
  };

  function bind(unit) {
    const gear = online?.gear ?? { toggle: toggleAccessory, sell: sellGear };
    document.querySelectorAll('[data-accessory]').forEach(button => button.onclick = () => {
      if (gear.toggle(getState(), unit.id, button.dataset.accessory)) commit();
    });
    document.querySelectorAll('[data-sell-gear]').forEach(button => button.onclick = () => {
      if (gear.sell(getState(), unit.id, button.dataset.sellGear)) commit();
    });
    views.bindEquipmentExtra(false);
    views.bindWisdom(false);
    views.bindTalents(false);
    document.querySelectorAll('[data-up]').forEach(button => button.onclick = () => {
      domain.allocateUpgradePoint(unit, +button.dataset.up.split(',')[1], commit);
    });
    document.querySelectorAll('[data-gearup]').forEach(button => button.onclick = () => {
      domain.upgradeGear(unit, button.dataset.gearup.split(',')[1]);
      commit();
    });
    document.querySelectorAll('[data-open-relics]').forEach(button => button.onclick = () => {
      tab = 'relics';
      render();
    });
    if (tab === 'inventory') inventory.bind(unit);
  }

  function render() {
    const state = getState();
    const unit = state.party.find(item => item.id === selected) ?? state.party[0];
    selected = unit.id;
    const title = shop ? 'Comerciante' : 'Personajes';
    $('#app').innerHTML = `<div class="manage-bar"><h1>${title}</h1><span class="gold">◈ ${state.gold} <small>${online ? 'tu bolsa' : 'fondo común'}</small></span>`
      + (shop ? '' : `<label>Personaje <select id="manage-character">${state.party.map(item =>
        `<option value="${item.id}" ${item.id === unit.id ? 'selected' : ''}>${esc(item.name)}</option>`).join('')}</select></label>`)
      + `<button type="button" id="manage-close">Volver a explorar</button></div>`
      + (shop ? '' : `<div class="manage-tabs" role="tablist">${MANAGE_TABS.map(([key, label]) =>
        `<button type="button" role="tab" data-manage-tab="${key}" aria-selected="${key === tab}">${label}</button>`).join('')}</div>`)
      + '<div id="campbody"></div>';
    $('#manage-close').onclick = close;
    if (shop) {
      return views.renderShop(stock ?? null, renderSales);
    }
    showTutorial($('#app'), !online || unit.id === online.hero ? manageHints : []);
    $('#manage-character').onchange = event => { selected = event.target.value; render(); };
    document.querySelectorAll('[data-manage-tab]').forEach(button => button.onclick = () => {
      tab = button.dataset.manageTab;
      render();
      $(`[data-manage-tab="${tab}"]`).focus({preventScroll: true});
    });
    if (tab === 'traits') {
      views.renderProgression('traits');
      if (!online) return;
      const mine = state.traitVotes?.[online.hero];
      document.querySelectorAll('[data-trait-choice]').forEach(button => {
        const key = button.dataset.traitChoice.split(',')[1];
        button.textContent = key === mine ? 'Tu voto' : 'Votar';
        button.setAttribute('aria-pressed', String(key === mine));
        button.onclick = () => online.traitVote(key);
      });
      return;
    }
    if (tab === 'relics') {
      state.relicTarget = unit.id;
      views.renderProgression('relics');
      // El selector propio de las reliquias y el del panel señalan al mismo personaje.
      const select = $('#relicTarget');
      const own = select.onchange;
      select.onchange = event => { selected = event.target.value; own(event); render(); };
      return lock(unit);
    }
    $('#campbody').innerHTML = bodies[tab](unit, state);
    bind(unit);
    lock(unit);
  }

  return {render};
}
