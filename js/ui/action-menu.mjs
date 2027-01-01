// Menú de cuatro botones: pinta una página, conserva dónde está el jugador y atiende sus atajos.
import { MENU_TITLES, keyIntent, menuEntries, paginate } from './action-menu-model.mjs';

const escapeHtml = value => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function renderCard(entry, slot, editable) {
  const data = entry.kind === 'folder' ? `data-menu-folder="${entry.path}"` : `data-action-card="${escapeHtml(entry.key)}"`;
  const note = entry.reason ? `<small class="am-card__reason">${escapeHtml(entry.reason)}</small>` : '';
  const star = editable && (entry.kind === 'skill' && !entry.icon || entry.kind === 'ammo')
    ? `<button type="button" class="am-star ${entry.favorite ? 'is-favorite' : ''}" data-menu-star="${slot}" aria-pressed="${entry.favorite}" aria-label="${entry.favorite ? 'Quitar de favoritas' : 'Marcar favorita'}: ${escapeHtml(entry.title)}">${entry.favorite ? '★' : '☆'}<kbd>F</kbd></button>` : '';
  const order = editable && entry.kind === 'ammo' && entry.favorite
    ? `<span class="am-order"><button type="button" data-menu-move="ammoUp" data-menu-slot="${slot}" aria-label="Subir prioridad">▲</button><button type="button" data-menu-move="ammoDown" data-menu-slot="${slot}" aria-label="Bajar prioridad">▼</button></span>` : '';
  return `<div class="am-slot">
    <button type="button" class="am-card ${entry.active ? 'is-selected' : ''}" data-menu-option="${slot}" ${data} ${entry.disabled ? 'aria-disabled="true"' : ''}>
      <kbd>${slot + 1}</kbd>
      <strong>${entry.icon ? `<span aria-hidden="true">${entry.icon}</span> ` : ''}${escapeHtml(entry.title)}</strong>
      ${entry.cost ? `<small>${escapeHtml(entry.cost)}</small>` : ''}
      ${entry.meta ? `<small>${escapeHtml(entry.meta)}</small>` : ''}${entry.next ? '<small class="am-card__next">Siguiente lanzamiento</small>' : ''}${note}
    </button>${star}${order}
  </div>`;
}

export function renderActionMenu({ path, page, entries, confirm, selected, cancellable, editable = true, shortcuts = [] }) {
  const view = paginate(entries, page);
  const pager = view.pages > 1
    ? `<nav class="am-pager" aria-label="Páginas">
        <button type="button" data-menu-page="-1" ${view.page ? '' : 'disabled'} aria-label="Página anterior">‹ <kbd>A</kbd></button>
        <span>${view.page + 1} / ${view.pages}</span>
        <button type="button" data-menu-page="1" ${view.page < view.pages - 1 ? '' : 'disabled'} aria-label="Página siguiente"><kbd>D</kbd> ›</button>
      </nav>` : '';
  return `<div class="am" data-menu-path="${path}">
    <div class="am-head">
      <h2 id="battleActionsTitle">${MENU_TITLES[path]}</h2>
      ${cancellable ? '<button type="button" class="am-cancel" data-menu-cancel aria-label="Cancelar (Esc)" title="Cancelar (Esc)">✕</button>' : ''}
      <label class="am-confirm"><input type="checkbox" data-menu-confirm ${confirm ? 'checked' : ''}> Confirmar acciones</label>
    </div>
    ${!path && shortcuts.length ? `<section class="am-shortcuts" aria-label="Acceso rápido">
      ${shortcuts.map((entry, slot) => `<div class="am-shortcut">
        <button type="button" class="btn-secondary am-quick" data-quick-skill="${slot}" ${entry.disabled ? 'aria-disabled="true"' : ''}>
          <strong>${entry.favorite ? '★ ' : ''}${escapeHtml(entry.title.split(' · ')[0])}</strong>
          ${entry.cost ? `<small>${escapeHtml(entry.cost)}</small>` : ''}
          ${entry.reason ? `<small class="am-card__reason">${escapeHtml(entry.reason)}</small>` : ''}
        </button>
        <details><summary aria-label="Detalles de ${escapeHtml(entry.title)}">ⓘ</summary><p>${escapeHtml(entry.meta)}</p></details>
      </div>`).join('')}
    </section>` : ''}
    ${selected ? `<p class="am-selected" role="status">${escapeHtml(selected)}: elige un objetivo en el tablero.</p>` : ''}
    <div class="am-grid">${view.visible.map((entry, slot) => renderCard(entry, slot, editable)).join('') || '<p class="bp-empty">No hay nada en esta sección.</p>'}</div>
    ${pager}
  </div>`;
}

export class ActionMenu {
  constructor(document) {
    this.path = '';
    this.page = 0;
    this.data = null;
    this.host = null;
    document.addEventListener?.('keydown', event => this.keydown(event, document));
  }

  reset() {
    this.path = '';
    this.page = 0;
  }

  mount(host, data) {
    this.host = host;
    this.data = data;
    this.draw();
  }

  view() {
    return paginate(menuEntries(this.path, this.data.catalog), this.page);
  }

  draw(focus) {
    const { confirm, selected, pending, catalog, editable, shortcuts } = this.data;
    this.page = this.view().page;
    this.host.innerHTML = renderActionMenu({
      path: this.path, page: this.page, entries: menuEntries(this.path, catalog), confirm, selected, editable,
      cancellable: Boolean(this.path || selected || pending()), shortcuts
    });
    const each = (selector, bind) => this.host.querySelectorAll(selector).forEach(bind);
    each('[data-quick-skill]', button => { button.onclick = () => {
      const entry = shortcuts[Number(button.dataset.quickSkill)];
      if (!entry.disabled) this.data.run(entry);
    }; });
    each('[data-menu-option]', button => { button.onclick = () => this.choose(Number(button.dataset.menuOption)); });
    each('[data-menu-star]', button => { button.onclick = () => this.favorite(Number(button.dataset.menuStar)); });
    each('[data-menu-move]', button => {
      button.onclick = () => this.data.preference({
        op: button.dataset.menuMove, value: this.view().visible[Number(button.dataset.menuSlot)].key
      });
    });
    each('[data-menu-page]', button => { button.onclick = () => this.turn(Number(button.dataset.menuPage)); });
    each('[data-menu-cancel]', button => { button.onclick = () => this.cancel(); });
    each('[data-menu-confirm]', box => { box.onchange = () => this.data.preference({ op: 'confirm', value: box.checked }); });
    if (focus !== undefined) this.host.querySelector(`[data-menu-option="${focus}"]`)?.focus({ preventScroll: true });
  }

  choose(slot) {
    const entry = this.view().visible[slot];
    if (!entry || entry.disabled) return;
    if (entry.kind === 'folder') {
      this.path = entry.path;
      this.page = 0;
      this.draw(0);
    } else if (entry.kind === 'ammo') {
      this.draw(slot);
    } else {
      this.reset();
      this.draw();
      this.data.run(entry);
    }
  }

  favorite(slot) {
    const entry = this.view().visible[slot];
    if (this.data.editable === false || !entry || !['skill', 'ammo'].includes(entry.kind) || entry.icon) return;
    this.data.preference({ op: entry.kind === 'ammo' ? 'ammoFavorite' : 'favorite', value: entry.key });
  }

  turn(delta) {
    this.page = paginate(menuEntries(this.path, this.data.catalog), this.page + delta).page;
    this.draw(0);
  }

  cancel() {
    const selected = this.data.selected || this.data.pending();
    this.reset();
    this.draw();
    if (selected) this.data.cancel();
  }

  keydown(event, document) {
    if (!this.host?.isConnected || !this.host.offsetParent || this.host.closest?.('[inert]') ||
        document.querySelector('dialog[open]')) return;
    const intent = keyIntent(event);
    if (!intent) return;
    if (intent.type === 'option') this.choose(intent.slot);
    else if (intent.type === 'page') {
      if (this.view().pages < 2) return;
      this.turn(intent.delta);
    } else if (intent.type === 'favorite') {
      const focused = document.activeElement?.closest?.('.am-slot')?.querySelector('[data-menu-option]');
      const selected = this.view().visible.findIndex(entry => entry.active);
      const slot = focused ? Number(focused.dataset.menuOption) : selected;
      if (slot < 0) return;
      this.favorite(slot);
      this.host.querySelector(`[data-menu-option="${slot}"]`)?.focus({ preventScroll: true });
    } else {
      if (!this.path && !this.data.selected && !this.data.pending()) return;
      this.cancel();
    }
    event.preventDefault();
    event.stopPropagation();
  }
}
