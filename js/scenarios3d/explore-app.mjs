import { createExploration } from './exploration.mjs';
import { loadMap, loadRegistry, mapsFor } from './registry.mjs';
import { createView } from './view.mjs';

const $ = id => document.getElementById(id);
const view = createView($('viewport'));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const exploration = createExploration({
  view, loadMap,
  ui: { title: $('map-name'), status: $('status'), dialog: $('dialog'), action: $('action'), stick: $('stick') }
});

$('effects').value = reduced ? 'reduced' : 'full';
view.setEffects($('effects').value);
$('effects').addEventListener('change', () => view.setEffects($('effects').value));
$('zoom-in').addEventListener('click', () => view.setZoom(view.zoom - 2));
$('zoom-out').addEventListener('click', () => view.setZoom(view.zoom + 2));

async function start() {
  const registry = await loadRegistry();
  const maps = mapsFor(registry, 'exploration');
  for (const [category, label] of Object.entries(registry.categories)) {
    const group = document.createElement('optgroup');
    group.label = label;
    group.append(...maps.filter(([, entry]) => entry.category === category)
      .map(([id, entry]) => new Option(entry.label, id)));
    if (group.children.length) $('map-select').append(group);
  }
  const requested = new URLSearchParams(location.search).get('map');
  const first = maps.some(([id]) => id === requested) ? requested : registry.campaigns.cazal.start;
  $('map-select').value = first;
  await exploration.enter(await loadMap(first));
}

$('map-select').addEventListener('change', async () => {
  try {
    await exploration.enter(await loadMap($('map-select').value));
    $('map-select').blur();
  } catch (error) {
    $('status').textContent = error.message;
  }
});
exploration.start();
start().catch(error => { $('status').textContent = error.message; });
window.scenarioExplorer = exploration;
