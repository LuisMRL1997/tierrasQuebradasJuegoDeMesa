// Minimapa: ventana del plano centrada en el personaje, con botones para ampliarlo y ocultarlo.
import { viewWindow } from '../exploration/map-geometry.mjs';
import { drawFigure, drawGround, drawMarker, svg } from './map-drawing.mjs';

const SPAN = 26;
const EDGE = 0.07;

export function createMinimap(document, host, { expand, journal, toggle }) {
  const element = (tag, attributes = {}, text = '') => {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    node.textContent = text;
    return node;
  };
  const button = (id, text, label, action) => {
    const node = element('button', { id, type: 'button', 'aria-label': label, title: label }, text);
    node.addEventListener('click', action);
    return node;
  };
  const root = element('aside', { class: 'minimap', 'aria-label': 'Minimapa' });
  const frame = button('minimap-view', '', 'Ampliar el mapa (M)', expand);
  const canvas = svg(document, 'svg', { 'aria-hidden': 'true' });
  const ground = svg(document, 'g');
  const marks = svg(document, 'g');
  canvas.append(ground, marks);
  frame.append(canvas);
  const bar = element('div', { class: 'minimap-bar' });
  const show = button('minimap-show', 'Minimapa', 'Mostrar el minimapa (N)', toggle);
  const hide = button('minimap-hide', '✕', 'Ocultar el minimapa (N)', toggle);
  bar.append(show, button('map-open', 'Mapa', 'Mapa regional (M)', expand),
    button('journal-open', 'Diario', 'Diario de misiones (J)', journal), hide);
  const caption = element('p', { class: 'minimap-objective' });
  root.append(frame, bar, caption);
  host.append(root);
  let drawn = null;
  let drawnWindows = null;

  return {
    element: root,
    draw({ plan, windows, self, mates, markers, objective, hidden }) {
      root.classList.toggle('collapsed', hidden);
      frame.hidden = hidden;
      hide.hidden = hidden;
      show.hidden = !hidden;
      caption.textContent = objective;
      caption.hidden = hidden || !objective;
      if (hidden) return;
      if (drawn !== plan || drawnWindows !== windows) {
        ground.replaceChildren(drawGround(document, plan, windows));
        drawn = plan;
        drawnWindows = windows;
        root.dataset.scenario = plan.id;
      }
      const window = viewWindow(plan, self, SPAN);
      const unit = window.size / 30;
      canvas.setAttribute('viewBox', `${window.x} ${window.z} ${window.size} ${window.size}`);
      // Un objetivo fuera de la ventana se queda en el borde, señalando hacia dónde está.
      const margin = window.size * EDGE;
      const clamp = (value, start) => Math.max(start + margin, Math.min(start + window.size - margin, value));
      const placed = markers.map(marker => {
        if (!marker.tracked) return marker;
        const x = clamp(marker.x, window.x);
        const z = clamp(marker.z, window.z);
        return { ...marker, x, z, edge: x !== marker.x || z !== marker.z };
      });
      marks.replaceChildren(
        ...placed.map(marker => drawMarker(document, marker, unit)),
        ...mates.map(mate => drawFigure(document, mate, unit)),
        drawFigure(document, { ...self, own: true }, unit)
      );
    }
  };
}
