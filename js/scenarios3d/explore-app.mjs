import { createExploration } from './exploration.mjs';
import { BUILTIN_MAPS, loadMap } from './maps.mjs';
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

const requested = new URLSearchParams(location.search).get('map');
const first = Object.hasOwn(BUILTIN_MAPS, requested ?? '') ? requested : 'albrecht-office';
exploration.start();
loadMap(first).then(map => exploration.enter(map))
  .catch(error => { $('status').textContent = error.message; });
window.scenarioExplorer = exploration;
