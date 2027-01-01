// Controles del laboratorio: eligen, reproducen, importan y exportan efectos.
import { C } from '../data/class-catalog.mjs';
import { S } from '../data/abilities.mjs';
import { createGameEffects, skillSources } from './catalog.mjs';
import { components } from './components.mjs';
import { shapeTiles } from './fields.mjs';
import { createLabStage } from './lab-scene.mjs';
import { palettes } from './palettes.mjs';
import { UNIT_STATES } from './states.mjs';

const element = id => document.getElementById(id);
const registry = createGameEffects();
const classNames = { ...Object.fromEntries(Object.entries(C).map(([id, value]) => [id, value.name])), universal: 'Comunes' };
const skillName = id => S[id]?.[0] ?? id;

function options(select, entries) {
  select.replaceChildren(...entries.map(([value, text]) => new Option(text, value)));
}

function familiesOf(effect) {
  const steps = [...(effect.cast ?? []), ...(effect.travel ? [effect.travel] : []), ...(effect.impact ?? [])];
  return new Set(steps.map(step => components[step.component].family));
}

const status = element('status');
let stage;

function selectedEffect() {
  const effect = registry.resolve(element('skill').value);
  const size = Number(element('size').value);
  const scaled = step => ({ ...step, size: Math.min(3, (step.size ?? components[step.component].params.size ?? 0.4) * size) });
  return {
    ...effect,
    palette: element('palette').value || effect.palette,
    cast: (effect.cast ?? []).map(scaled),
    impact: (effect.impact ?? []).map(scaled),
    ...(effect.travel && { travel: scaled(effect.travel) })
  };
}

function refreshSkills() {
  const source = skillSources[element('class').value];
  const family = element('family').value;
  const custom = registry.ids().filter(id => registry.ownerOf(id) === 'custom');
  const ids = [...Object.keys(source), ...custom].filter(id => !family || familiesOf(registry.get(id)).has(family));
  options(element('skill'), ids.map(id => [id, skillName(id)]));
  describe();
}

function describe() {
  const id = element('skill').value;
  const effect = registry.get(id);
  const labels = { specific: 'Específico documentado', composed: 'Composición de componentes',
    generic: 'Respaldo genérico', pending: 'Pendiente' };
  element('coverage').textContent = effect
    ? `${labels[effect.coverage]} · ${id}${effect.note ? ` · ${effect.note}` : ''}`
    : 'Sin habilidades en esta familia.';
  element('json').value = effect ? registry.exportJSON([id]) : '';
}

async function prepare() {
  const cls = element('class').value;
  await stage.setCaster(cls === 'universal' ? 'barbaro' : cls);
  element('anchor-list').replaceChildren(...stage.anchorNames().map(name => {
    const item = document.createElement('li');
    item.textContent = name;
    return item;
  }));
  stage.showAnchors(element('anchors').checked);
}

function play() {
  if (!element('skill').value) return;
  element('pause').setAttribute('aria-pressed', 'false');
  const effect = selectedEffect();
  // Los apoyos personales caen sobre el ejecutor; las áreas propias siguen mostrando al rival.
  const self = ['acTeleport', 'teleport'].includes(effect.id) || (S[element('skill').value]?.[1] === 'self'
    && (effect.impact ?? []).every(step => components[step.component].family === 'apoyo'));
  stage.play(effect, self ? 'caster' : 'target');
  status.textContent = `${skillName(element('skill').value)} en reproducción`;
}

function showPreview() {
  const shape = element('shape').value;
  const state = element('state').value;
  const origin = shape === 'line' || shape === 'cone' ? { x: -2, y: 0 } : { x: 2, y: 0 };
  const tiles = shape ? shapeTiles(shape, origin, shape === 'square' || shape === 'circle' ? 1 : 4) : [];
  stage.preview({ state, tiles, palette: element('palette').value || registry.get(element('skill').value)?.palette });
}

async function start() {
  options(element('class'), Object.keys(skillSources).map(id => [id, classNames[id]]));
  options(element('family'), [['', 'Todas'], ...[...new Set(Object.values(components).map(value => value.family))]
    .map(family => [family, family])]);
  options(element('palette'), [['', 'Original'], ...Object.keys(palettes).map(name => [name, name])]);
  options(element('state'), [['', 'Ninguno'], ...UNIT_STATES.map(state => [state.id, state.label])]);
  const provisional = registry.ids().filter(id => ['generic', 'pending'].includes(registry.coverageOf(id)));
  element('provisional').querySelector('ul').replaceChildren(...provisional.map(id => {
    const item = document.createElement('li');
    item.textContent = `${skillName(id)} (${id})`;
    return item;
  }));
  stage = createLabStage(element('viewport'));
  refreshSkills();
  await prepare();

  element('class').onchange = async () => {
    refreshSkills();
    await prepare();
    showPreview();
  };
  element('family').onchange = refreshSkills;
  element('skill').onchange = () => {
    describe();
    showPreview();
  };
  element('play').onclick = play;
  element('pause').onclick = () => {
    const paused = element('pause').getAttribute('aria-pressed') !== 'true';
    element('pause').setAttribute('aria-pressed', String(paused));
    stage.pause(paused);
    status.textContent = paused ? 'En pausa' : 'Reanudado';
  };
  element('restart').onclick = async () => {
    await stage.reset();
    play();
  };
  for (const id of ['shape', 'state', 'palette']) element(id).onchange = showPreview;
  element('quality').onchange = element('reduced').onchange = () => {
    stage.configure({ quality: element('quality').value, reduced: element('reduced').checked });
    showPreview();
  };
  element('anchors').onchange = () => stage.showAnchors(element('anchors').checked);
  element('export').onclick = () => {
    describe();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([element('json').value], { type: 'application/json' }));
    link.download = `efecto-${element('skill').value}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  };
  element('import').onclick = () => {
    try {
      const ids = registry.importJSON(element('json').value);
      const added = ids.find(id => registry.ownerOf(id) === 'custom');
      if (added) {
        element('family').value = '';
        refreshSkills();
        element('skill').value = added;
        showPreview();
      }
      describe();
      status.textContent = `Importado: ${ids.join(', ')}`;
    } catch (error) {
      status.textContent = `No se importó nada: ${error.message}`;
    }
  };
  status.textContent = 'Listo';
}

start().catch(error => {
  status.textContent = `No se pudo abrir el laboratorio: ${error.message}`;
});
