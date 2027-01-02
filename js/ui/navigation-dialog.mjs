// Ventana con el mapa regional, el diario de misiones y los descubrimientos. Presenta lo que recibe; no decide qué se sabe.
import { drawFigure, drawGround, drawMarker, svg } from './map-drawing.mjs';

const GROUPS = [['active', 'Activas'], ['available', 'Disponibles'], ['done', 'Completadas']];
const KINDS = { main: 'Principal', side: 'Secundaria' };
const EMPTY = {
  active: 'No hay misiones activas.', available: 'No sabéis de ningún encargo pendiente.',
  done: 'Todavía no habéis completado ninguna.'
};
const LEGEND = [
  ['main', '★ Misión principal'], ['side', '◆ Misión secundaria'], ['merchant', '$ Comerciante'],
  ['npc', '! Persona relevante'], ['rest', '☾ Descanso'], ['access', '▲ Acceso']
];

export function createNavigationDialog(document, { select, track, closed }) {
  const element = (tag, attributes = {}, text = '') => {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    node.textContent = text;
    return node;
  };
  const button = (text, attributes, action) => {
    const node = element('button', { type: 'button', ...attributes }, text);
    node.addEventListener('click', action);
    return node;
  };
  const dialog = element('dialog', { id: 'navigation', 'aria-label': 'Mapa y diario' });
  const head = element('div', { class: 'navigation-head' });
  const tabs = {
    map: button('Mapa regional', { id: 'tab-map' }, () => choose('map')),
    journal: button('Diario de misiones', { id: 'tab-journal' }, () => choose('journal')),
    discoveries: button('Descubrimientos', { id: 'tab-discoveries' }, () => choose('discoveries'))
  };
  head.append(tabs.map, tabs.journal, tabs.discoveries, button('Cerrar', { id: 'navigation-close' }, () => dialog.close()));
  const body = element('div', { class: 'navigation-body' });
  dialog.append(head, body);
  document.body.append(dialog);
  const window = document.defaultView;
  // La conversación de detrás también escucha Escape: con la ventana abierta, la pulsación es solo suya.
  function keepEscape(event) {
    if (dialog.open && event.key === 'Escape') event.stopPropagation();
  }
  window.addEventListener('keydown', keepEscape, true);
  let tab = 'map';
  let model = null;

  function choose(next) {
    tab = next;
    render();
    tabs[tab].focus();
  }

  function mapView() {
    const { scenarios, plan, windows, markers, figures } = model;
    const places = element('nav', { class: 'map-scenarios', 'aria-label': 'Escenarios conocidos' });
    places.append(...scenarios.map(item => button(item.here ? `${item.name} · aquí` : item.name,
      { 'data-scenario': item.id, 'aria-pressed': String(item.id === plan?.id) }, () => select(item.id))));
    if (!plan) return [places, element('p', {}, 'Cargando el plano…')];
    const canvas = svg(document, 'svg', {
      class: 'regional-map', role: 'img', 'data-scenario': plan.id, 'aria-label': `Plano de ${plan.name}`,
      viewBox: `${-plan.width / 2} ${-plan.depth / 2} ${plan.width} ${plan.depth}`
    });
    const unit = Math.max(plan.width, plan.depth) / 55;
    canvas.append(drawGround(document, plan, windows), ...markers.map(marker => drawMarker(document, marker, unit)),
      ...figures.map(figure => drawFigure(document, figure, unit)));
    const legend = element('ul', { class: 'map-legend' });
    legend.append(...LEGEND.map(([kind, text]) => element('li', { class: `legend-${kind}` }, text)));
    // La misma información en texto: las marcas pequeñas no se leen con el dedo ni con lector de pantalla.
    const list = element('ul', { class: 'map-places', 'aria-label': 'Lugares conocidos' });
    const names = new Map();
    for (const marker of markers) {
      const text = `${marker.label}${marker.locked ? ' (cerrado)' : ''}`;
      names.set(text, { kind: marker.kind, count: (names.get(text)?.count ?? 0) + 1 });
    }
    list.append(...[...names].map(([text, { kind, count }]) => element('li', { class: `legend-${kind}` },
      count > 1 ? `${text} ×${count}` : text)));
    if (!markers.length) list.append(element('li', {}, 'No hay lugares conocidos en este escenario.'));
    return [places, canvas, legend, list];
  }

  function journalView() {
    const { journal, tracked } = model;
    return GROUPS.map(([status, label]) => {
      const section = element('section', { class: 'journal-group', 'data-status': status });
      section.append(element('h2', {}, label));
      const entries = journal.filter(entry => entry.status === status)
        .sort((a, b) => Number(b.kind === 'main') - Number(a.kind === 'main'));
      if (!entries.length) section.append(element('p', {}, EMPTY[status]));
      for (const entry of entries) {
        const card = element('article', { class: `quest quest-${entry.kind}`, 'data-quest': entry.id });
        card.append(element('h3', {}, entry.title), element('p', { class: 'quest-kind' }, `Misión ${KINDS[entry.kind].toLowerCase()}`),
          element('p', {}, entry.summary), element('p', { class: 'quest-objective' }, entry.objective));
        if (status !== 'done') {
          const following = tracked === entry.id;
          card.append(button(following ? 'Dejar de seguir' : 'Seguir',
            { 'data-track': entry.id, 'aria-pressed': String(following) }, () => track(following ? null : entry.id)));
          card.append(element('p', { class: 'quest-place' }, entry.place));
        }
        section.append(card);
      }
      return section;
    });
  }

  function discoveriesView() {
    const entries = model.discoveries ?? [];
    if (!entries.length) return [element('p', {}, 'Todavía no hay lugares anotados.')];
    const available = new Set(model.scenarios.map(item => item.id));
    return entries.map(entry => {
      const section = element('section', { class: 'discovery-entry', 'data-discovery-place': entry.id });
      const heading = element('div', { class: 'discovery-entry-head' });
      const name = element('div');
      name.append(element('p', { class: 'discovery-entry-kind' }, entry.kind === 'dungeon' ? 'Mazmorra visitada' : 'Lugar visitado'),
        element('h2', {}, entry.name));
      heading.append(name);
      if (available.has(entry.id)) {
        heading.append(button('Ver plano', {
          'data-discovery-map': entry.id, 'aria-label': `Ver plano de ${entry.name}`
        }, () => {
          select(entry.id);
          choose('map');
        }));
      }
      section.append(heading);
      if (entry.findings.length) {
        const list = element('ul', { class: 'discovery-findings' });
        for (const finding of entry.findings) {
          const item = element('li', { 'data-discovery': finding.id });
          item.append(element('span', { class: `discovery-tag discovery-tag-${finding.kind}` },
            finding.kind === 'clue' ? 'Pista' : 'Secreto'), element('span', {}, finding.name));
          list.append(item);
        }
        section.append(list);
      }
      return section;
    });
  }

  function render() {
    if (!dialog.open || !model) return;
    for (const [name, node] of Object.entries(tabs)) node.setAttribute('aria-pressed', String(name === tab));
    const focused = dialog.contains(document.activeElement) ? document.activeElement : null;
    const key = ['data-track', 'data-scenario', 'data-discovery-map'].find(name => focused?.hasAttribute(name));
    const value = key && focused.getAttribute(key);
    const scroll = body.scrollTop;
    const views = { map: mapView, journal: journalView, discoveries: discoveriesView };
    body.replaceChildren(...views[tab]());
    body.scrollTop = scroll;
    // Redibujar no debe dejar sin foco a quien navega con teclado.
    if (key) body.querySelector(`[${key}="${value}"]`)?.focus();
  }

  dialog.addEventListener('close', () => {
    body.replaceChildren();
    closed();
  });

  return {
    get open() { return dialog.open; },
    get tab() { return tab; },
    show(next, data) {
      tab = next;
      model = data;
      if (!dialog.open) dialog.showModal();
      render();
      tabs[tab].focus();
    },
    update(data) {
      model = data;
      render();
    },
    close() { if (dialog.open) dialog.close(); },
    dispose() {
      this.close();
      window.removeEventListener('keydown', keepEscape, true);
      dialog.remove();
    }
  };
}
