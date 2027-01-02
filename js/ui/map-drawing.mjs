// Dibujo SVG del plano: el fondo se crea una vez por escenario y encima van las marcas. Sin reglas.
const NS = 'http://www.w3.org/2000/svg';
const GLYPHS = { merchant: '$', rest: '☾', npc: '!', access: '▲', main: '★', side: '◆' };
let clipCount = 0;

export function svg(document, name, attributes = {}) {
  const element = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

export function drawGround(document, plan, windows = null) {
  const layer = svg(document, 'g', { class: 'map-ground' });
  const rect = (className, item, extra = {}) => svg(document, 'rect', {
    class: className, x: item.x - item.width / 2, y: item.z - item.depth / 2, width: item.width, height: item.depth, ...extra
  });
  layer.append(
    rect(`map-area terrain-${plan.ground}`, { x: 0, z: 0, width: plan.width, depth: plan.depth }),
    ...plan.areas.map(area => rect(`map-area terrain-${area.type}`, area)),
    ...plan.blocks.map(block => rect('map-block', block,
      block.angle ? { transform: `rotate(${-block.angle} ${block.x} ${block.z})` } : {}))
  );
  if (!windows) return layer;
  const id = `map-survey-${++clipCount}`;
  const clip = svg(document, 'clipPath', { id });
  clip.append(...windows.map(bounds => svg(document, 'rect', bounds)));
  layer.setAttribute('clip-path', `url(#${id})`);
  const ground = svg(document, 'g');
  ground.append(rect('map-unexplored', { x: 0, z: 0, width: plan.width, depth: plan.depth }), clip, layer);
  return ground;
}

// Las marcas miden lo mismo en pantalla sea cual sea el tamaño del plano: `unit` son metros por marca.
export function drawMarker(document, { kind, x, z, label, quest, offer, locked, tracked, edge }, unit) {
  const marker = svg(document, 'g', {
    class: ['map-marker', `marker-${kind}`, offer && `offer-${offer}`, locked && 'locked', tracked && 'tracked', edge && 'edge']
      .filter(Boolean).join(' '),
    transform: `translate(${x} ${z}) scale(${unit})`, 'data-kind': kind, ...(quest && { 'data-quest': quest })
  });
  const title = svg(document, 'title');
  title.textContent = label;
  const glyph = svg(document, 'text', { 'text-anchor': 'middle', 'dominant-baseline': 'central' });
  glyph.textContent = GLYPHS[kind];
  marker.append(title, svg(document, 'circle', { r: 1 }), glyph);
  return marker;
}

// Flecha hacia donde mira la figura; la rotación del juego es antihoraria en el plano.
export function drawFigure(document, { x, z, rotation = 0, label, own }, unit) {
  const figure = svg(document, 'g', {
    class: own ? 'map-self' : 'map-mate', 'data-x': x.toFixed(1), 'data-z': z.toFixed(1),
    transform: `translate(${x} ${z}) rotate(${-rotation}) scale(${unit})`
  });
  const title = svg(document, 'title');
  title.textContent = label;
  figure.append(title, svg(document, 'path', { d: 'M0 1.4 L1 -1 L0 -.4 L-1 -1 Z' }));
  return figure;
}
