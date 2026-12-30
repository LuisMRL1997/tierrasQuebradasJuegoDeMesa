import { createAdventureStore } from '../exploration/adventure-store.mjs';
import { fightInOverlay } from '../exploration/combat-overlay.mjs';
import { createEncounterRunner } from '../exploration/encounter.mjs';
import { createEventBus } from '../exploration/events.mjs';
import { campaignGroups, demoGroup } from '../exploration/party-members.mjs';
import { SaveRepository } from '../storage/saves.mjs';
import { createExploration } from './exploration.mjs';
import { loadMap, loadRegistry, mapsFor } from './registry.mjs';
import { createView } from './view.mjs';

const $ = id => document.getElementById(id);
const view = createView($('viewport'));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const events = createEventBus();
const groups = [demoGroup(), ...campaignGroups(new SaveRepository(() => window.localStorage))];
const adventures = createAdventureStore(() => window.localStorage);
let exploration = null;
let group = groups[0];
let registry = null;

function readSaved() {
  try {
    return adventures.load(group.id);
  } catch {
    $('status').textContent = 'No se pudo recuperar la aventura guardada; se empieza de nuevo.';
    return null;
  }
}

function persist(owner, state) {
  journal(state);
  try {
    adventures.save(owner, state);
  } catch {
    $('status').textContent = 'No se puede guardar la aventura en este navegador.';
  }
}

function journal(state) {
  const quests = Object.entries(state.quests)
    .map(([id, status]) => `${id.replaceAll('-', ' ')} (${status === 'done' ? 'completada' : 'aceptada'})`);
  const leader = state.participants.find(item => item.id === state.controlled);
  $('journal').textContent = [
    leader && `Controlas a ${leader.name}.`,
    quests.length && `Misiones: ${quests.join(', ')}.`,
    state.items.length && `Objetos: ${state.items.join(', ').replaceAll('-', ' ')}.`,
    state.encounters.length && `Encuentros superados: ${state.encounters.length}.`
  ].filter(Boolean).join(' ');
}

events.on('enter', ({ scenario }) => { $('map-select').value = scenario; });

const encounter = createEncounterRunner(({ definition, scenario, area, participants }) =>
  fightInOverlay(document.body, { party: group.party, stage: definition.stage, scenario, map: area, participants }));

function matches(state) {
  const ids = group.members.map(member => member.id);
  return state.participants.length === ids.length && state.participants.every(item => ids.includes(item.id));
}

async function begin(mapId, saved = null) {
  exploration?.dispose();
  const initial = saved && matches(saved) && mapsFor(registry, 'exploration').some(([id]) => id === saved.scenario)
    ? saved : null;
  const owner = group.id;
  exploration = createExploration({
    view, loadMap, events, encounter, initial, persist: state => persist(owner, state), members: group.members,
    ui: { title: $('map-name'), status: $('status'), dialog: $('dialog'), action: $('action'), stick: $('stick') }
  });
  window.scenarioExplorer = exploration;
  window.scenarioEvents = events;
  exploration.start();
  const id = initial?.scenario ?? mapId;
  await exploration.enter(await loadMap(id), undefined,
    initial && initial.participants.map(({ id: ref, x, z, rotation }) => ({ id: ref, x, z, rotation })));
  $('map-select').value = id;
  journal(exploration.story);
}

// Cambiar de escenario desde la lista conserva el progreso de la aventura.
async function jump(id) {
  await exploration.enter(await loadMap(id));
  $('map-select').value = id;
}

const guard = action => async () => {
  if (exploration?.state().fighting) return;
  try {
    await action();
    document.activeElement?.blur();
  } catch (error) {
    $('status').textContent = error.message;
  }
};

$('effects').value = reduced ? 'reduced' : 'full';
view.setEffects($('effects').value);
$('effects').addEventListener('change', () => view.setEffects($('effects').value));
$('zoom-in').addEventListener('click', () => view.setZoom(view.zoom - 2));
$('zoom-out').addEventListener('click', () => view.setZoom(view.zoom + 2));
$('rotate-left').addEventListener('click', () => exploration?.rotate(-1));
$('rotate-right').addEventListener('click', () => exploration?.rotate(1));
$('switch-member').addEventListener('click', () => exploration?.switchMember());
$('map-select').addEventListener('change', guard(() => jump($('map-select').value)));
$('party-select').addEventListener('change', guard(async () => {
  group = groups.find(item => item.id === $('party-select').value) ?? groups[0];
  await begin($('map-select').value, readSaved());
}));
$('restart').addEventListener('click', guard(async () => {
  if (!window.confirm('¿Borrar el progreso de exploración de este grupo y empezar de nuevo?')) return;
  adventures.clear(group.id);
  await begin(registry.campaigns.cazal.start);
}));

async function start() {
  registry = await loadRegistry();
  const maps = mapsFor(registry, 'exploration');
  for (const [category, label] of Object.entries(registry.categories)) {
    const options = document.createElement('optgroup');
    options.label = label;
    options.append(...maps.filter(([, entry]) => entry.category === category)
      .map(([id, entry]) => new Option(entry.label, id)));
    if (options.children.length) $('map-select').append(options);
  }
  $('party-select').append(...groups.map(item => new Option(item.label, item.id)));
  group = groups.find(item => item.id === adventures.lastGroup()) ?? groups[0];
  $('party-select').value = group.id;
  const saved = readSaved();
  const known = id => maps.some(([entry]) => entry === id);
  const requested = new URLSearchParams(location.search).get('map');
  const state = saved && known(saved.scenario) ? saved : null;
  // Un enlace a un escenario concreto manda sobre la posición guardada, no sobre el progreso.
  if (known(requested) && state && state.scenario !== requested) {
    await begin(state.scenario, state);
    await jump(requested);
  } else {
    await begin(known(requested) ? requested : registry.campaigns.cazal.start, state);
  }
}

start().catch(error => { $('status').textContent = error.message; });
