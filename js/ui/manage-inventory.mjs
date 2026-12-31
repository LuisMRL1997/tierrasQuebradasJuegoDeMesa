// Pestaña de inventario: consumibles, libros, reliquias propias y botín pendiente de repartir.
import { lootName } from '../campaign/loot-names.mjs';

export function createInventoryTab({document, views, domain, catalogs, getState, commit, actions}) {
  const {esc} = views;
  const {BOOKS, ITEMS, REL, THROW_ITEMS} = catalogs;
  const others = (state, unit) => state.party.filter(item => item.id !== unit.id);
  const options = units => units.map(item => `<option value="${item.id}">${esc(item.name)}</option>`).join('');
  const row = (label, controls) => `<div class="flex between campsection"><span>${label}</span><span class="flex">${controls}</span></div>`;
  const transfer = (state, unit, attribute, label) => (state.party.length < 2 ? ''
    : `<select ${attribute} aria-label="Entregar ${esc(label)} a"><option value="">Entregar a…</option>${options(others(state, unit))}</select>`);

  function html(unit) {
    const state = getState();
    const loot = actions.unassignedLoot(state).map(item => {
      const name = lootName(item);
      return row(esc(name), `<select data-loot="${esc(item.id)}" aria-label="Quién recibe ${esc(name)}"><option value="">Dar a…</option>${options(state.party)}<option value="sell">Rechazar y vender</option></select>`);
    }).join('');
    const items = Object.entries(unit.inventory ?? {})
      .filter(([key, count]) => count > 0 && ITEMS[key] && !Object.hasOwn(THROW_ITEMS, key))
      .map(([key, count]) => row(`${esc(ITEMS[key].name)} ×${count}`,
        transfer(state, unit, `data-give-item="${key}"`, ITEMS[key].name))).join('');
    const books = Object.keys(BOOKS)
      .map(key => [key, (state.books?.[key] ?? 0) + (unit.books?.[key] ?? 0)]).filter(([, count]) => count > 0)
      .map(([key, count]) => row(`${esc(BOOKS[key].name)} ×${count}`,
        `<button type="button" data-read="${key}">Consumir</button>`)).join('');
    const relics = state.relicInventory
      .filter(item => item.owner === unit.id || (!item.owner && !state.party.some(q => q.gear.relics.includes(item.id))))
      .map(item => row(`${esc(REL[item.key].name)}${item.owner ? '' : ' · bolsa común'}`,
        state.party.some(q => q.gear.relics.includes(item.id)) ? 'Equipada'
          : `${item.owner ? '' : `<button type="button" data-take="${esc(item.id)}">Guardar</button>`}${transfer(state, unit, `data-give-relic="${esc(item.id)}"`, REL[item.key].name)}`)).join('');
    const section = (title, content, empty) => `<h3>${title}</h3>${content || `<p class="muted">${empty}</p>`}`;
    return `<section class="panel">${loot ? section('Botín sin repartir', loot, '') : ''}`
      + section('Consumibles', items, 'Sin consumibles.')
      + section('Libros', books, 'Sin libros.')
      + section('Reliquias', relics, 'Sin reliquias en su inventario.') + '</section>';
  }

  function bind(unit) {
    const on = (attribute, event, action) => document.querySelectorAll(`[${attribute}]`).forEach(element => {
      element[event] = () => {
        if (action(element.getAttribute(attribute), element.value)) commit();
      };
    });
    on('data-loot', 'onchange', (id, to) => actions.assignLoot(getState(), id, to));
    on('data-give-item', 'onchange', (key, to) => actions.giveItem(getState(), unit.id, to, key));
    on('data-give-relic', 'onchange', (id, to) => actions.giveRelic(getState(), id, to));
    on('data-take', 'onclick', id => actions.giveRelic(getState(), id, unit.id));
    on('data-read', 'onclick', key => {
      if (!window.confirm(`¿Consumir ${BOOKS[key].name} para ${unit.name}?\n${domain.bookResult(unit, key)}`)) return false;
      const used = domain.addBook(unit, key);
      if (used) domain.progressionClamp(unit);
      return used;
    });
  }

  return {html, bind};
}
