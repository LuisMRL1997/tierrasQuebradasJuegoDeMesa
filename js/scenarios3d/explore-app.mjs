import { pendingDecisions } from '../campaign/progression.mjs';
import { createCampaignRules } from '../campaign/rules.mjs';
import { createAdventureStore } from '../exploration/adventure-store.mjs';
import { fightInOverlay, manageInOverlay } from '../exploration/combat-overlay.mjs';
import { createEncounterRunner } from '../exploration/encounter.mjs';
import { checkEncounter, sideBlock } from '../exploration/campaign.mjs';
import { createEventBus } from '../exploration/events.mjs';
import { createResultsPanel } from '../exploration/results-panel.mjs';
import { explorationHints } from '../tutorial/lessons.mjs';
import { showTutorial } from '../tutorial/view.mjs';
import { campaignGroups, demoGroup } from '../exploration/party-members.mjs';
import { SaveRepository } from '../storage/saves.mjs';
import { CAZAL_REGION } from '../data/regions/cazal.mjs';
import { claimPage, searchPage } from '../exploration/containers-page.mjs';
import { containerKey, containerType, merchantStock } from '../exploration/region-encounters.mjs';
import { questProgress } from '../exploration/quest-progress.mjs';
import { createExploration } from './exploration.mjs';
import { createNavigationHud } from './navigation-hud.mjs';
import { loadMap, loadRegistry, mapsFor } from './registry.mjs';
import { createView } from './view.mjs';
import { explorationPresentation } from './exploration-presentation.mjs';
import { installAudio, musicalIdentity } from '../audio/index.mjs';
import { createCampaignObserver } from '../audio/campaign-sounds.mjs';
import { connectExploration } from '../audio/exploration-sounds.mjs';
import { gameOverExits, gameOverSummary, showGameOver } from '../ui/game-over.mjs';
import { audioDialogOpen } from '../ui/audio-settings.mjs';

const $ = id => document.getElementById(id);
const view = createView($('viewport'), { presentationFor: explorationPresentation });
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const events = createEventBus();
const audio = installAudio(window, { button: true });
connectExploration(events, audio);
const progress = createCampaignObserver(id => audio.play(id));
const repository = new SaveRepository(() => window.localStorage);
const groups = [demoGroup(repository), ...campaignGroups(repository)];
const adventures = createAdventureStore(() => window.localStorage, repository);
let exploration = null;
let hud = null;
const rules = createCampaignRules();
let group = groups[0];
let registry = null;
let combatCovered = false;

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
    // Entregar una misión muestra su recompensa en cuanto se cierra la conversación.
    if (adventures.save(owner, state)) queueMicrotask(() => results.show());
    // Guardar puede entregar recompensas, que se anuncian ya con la campaña al día.
    hear(adventures.game(owner), state);
  } catch {
    $('status').textContent = 'No se puede guardar la aventura en este navegador.';
  }
}

function questLine(state, id, status) {
  const progress = status === 'accepted' && questProgress(state, id);
  const detail = progress ? `, ${progress.done}/${progress.total} ${progress.unit}` : '';
  return `${id.replaceAll('-', ' ')} (${status === 'done' ? 'completada' : 'aceptada'}${detail})`;
}

// La campaña individual y el recorrido guardan por separado; juntos forman lo que se ha confirmado.
function hear(game, state) {
  // Al nacer la campaña con el primer combate se toma como base, sin anunciar su equipo inicial.
  progress.observe({ ...game, exploration: state }, { id: `${group.id}:${game ? 'campaign' : 'walk'}` });
}

function journal(state) {
  const quests = Object.entries(state.quests).map(([id, status]) => questLine(state, id, status));
  const items = state.items.filter(item => !CAZAL_REGION.trash.interactions.includes(item));
  const leader = state.participants.find(item => item.id === state.controlled);
  const game = adventures.game(group.id);
  const down = adventures.fallen(group.id);
  const fallen = state.participants.filter(item => down.has(item.id)).map(item => item.name);
  $('journal').textContent = [
    leader && `Controlas a ${leader.name}.`,
    game && `Campaña: ${game.stage + 1}.º capítulo, ${game.gold} monedas, nivel ${Math.max(...game.party.map(p => p.level))}.`,
    fallen.length && `Caídos: ${fallen.join(', ')}.`,
    quests.length && `Misiones: ${quests.join(', ')}.`,
    items.length && `Objetos: ${items.join(', ').replaceAll('-', ' ')}.`,
    state.encounters.length && `Encuentros superados: ${state.encounters.length}.`
  ].filter(Boolean).join(' ');
  indicate(game);
  hear(game, state);
}

// El botón avisa de las decisiones pendientes sin interrumpir el recorrido.
function indicate(game) {
  const pending = game ? pendingDecisions(game, rules.queries(game)) : [];
  $('manage').classList.toggle('pending', pending.length > 0);
  $('manage').title = pending.join(' · ');
  $('manage').setAttribute('aria-label', pending.length ? 'Personajes (hay decisiones pendientes)' : 'Personajes');
}

const results = createResultsPanel({
  dialog: $('results'),
  load: () => adventures.game(group.id),
  commit: game => adventures.update(group.id, game),
  closed: () => journal(exploration.story)
});

async function manage(mode, stock = null) {
  await manageInOverlay(document.body, {
    slot: adventures.slotOf(group.id), heroes: group.heroes, mode, stock,
    // La exploración numera desde p1; la campaña, desde p0.
    character: `p${Number(exploration.story.controlled?.slice(1)) - 1}`
  });
  journal(exploration.story);
}

async function service(kind, id) {
  if (kind === 'merchant') return manage('shop', merchantStock(exploration.map.id, id));
  if (kind === 'characters') return manage('characters');
  const game = adventures.game(group.id);
  if (game) adventures.update(group.id, rules.rest(game));
  audio.play('world.rest');
  $('status').textContent = 'El grupo descansa y recupera fuerzas.';
  journal(exploration.story);
}

// Contenedores de la partida individual: el botín se anota en la campaña guardada.
function withCampaign(change) {
  const game = adventures.game(group.id);
  if (!game) throw new Error('El botín se anota en la campaña, que empieza con el primer combate.');
  const page = change(game);
  adventures.update(group.id, game);
  journal(exploration.story);
  return page;
}

const region = {
  search: (mapId, item) => withCampaign(game => searchPage(game,
    { key: containerKey(mapId, item.id), type: containerType(mapId, item.id), item }, Math.random)),
  claim: (mapId, item, hero) => withCampaign(game => claimPage(game, containerKey(mapId, item.id), item, hero))
};

events.on('enter', ({ scenario }) => { $('map-select').value = scenario; });

const encounter = createEncounterRunner({
  // Se comprueba contra la campaña para no repetir combates ni recompensas.
  check: definition => {
    if (!definition.side) return checkEncounter(adventures.game(group.id), definition.stage);
    const message = sideBlock(adventures.game(group.id) ?? {});
    return message ? { message } : null;
  },
  party: () => adventures.game(group.id)?.party ?? group.heroes ?? [],
  async fight({ definition, scenario, area, participants, encounter, exploration: state, resume }) {
    combatCovered = true;
    try {
      await fightInOverlay(document.body, {
        slot: adventures.slotOf(group.id), heroes: group.heroes, stage: definition.stage, side: !!definition.side, encounter, key: definition.id, foe: definition.foe, scenario, map: area,
        participants, exploration: state, resume
      });
    } finally {
      combatCovered = false;
    }
  },
  outcome: () => adventures.outcome(group.id)
});

function matches(state) {
  const ids = group.members.map(member => member.id);
  return state.participants.length === ids.length && state.participants.every(item => ids.includes(item.id));
}

async function begin(mapId, saved = null) {
  exploration?.dispose();
  hud?.dispose();
  const initial = saved && matches(saved) && mapsFor(registry, 'exploration').some(([id]) => id === saved.scenario)
    ? saved : null;
  const owner = group.id;
  audio.music.set('identity', musicalIdentity(adventures.game(owner)?.party?.[0] ?? group.musicHero ?? group.heroes?.[0]));
  exploration = createExploration({
    view, loadMap, events, encounter, region, initial, persist: state => persist(owner, state), members: group.members,
    guide: (scenario, kind) => showTutorial(document.body, explorationHints(scenario, kind), { host: $('viewport').parentNode }),
    fallen: () => adventures.fallen(owner), service, paused: () => $('results').open || hud?.open || adventures.game(owner)?.phase === 'lost' || audioDialogOpen(document),
    modalOpen: () => $('results').open || hud?.open, combatCovered: () => combatCovered,
    openCharacters: () => exploration.attend('characters'),
    settled: () => { conclude(); journal(exploration.story); },
    ui: { title: $('map-name'), status: $('status'), dialog: $('dialog'), action: $('action'), stick: $('stick') }
  });
  window.scenarioExplorer = exploration;
  window.scenarioEvents = events;
  hud = createNavigationHud({
    document, host: document.querySelector('.stage'), owner, loadMap, getStorage: () => window.localStorage,
    exploration: () => exploration,
    // En solitario el grupo va junto: todos comparten el escenario del que se controla.
    party: () => exploration.story.participants.map(item => ({
      ...item, scenario: exploration.story.scenario, self: item.id === exploration.story.controlled
    })),
    blocked: () => $('results').open || exploration.state().fighting || audioDialogOpen(document)
  });
  exploration.start();
  // Con un combate pendiente se vuelve a su escenario, aunque después se hubiera viajado.
  const id = initial?.combat?.scenario ?? initial?.scenario ?? mapId;
  const places = initial && (id === initial.scenario ? initial.participants : initial.combat.returnTo);
  await exploration.enter(await loadMap(id), undefined,
    places && places.map(({ id: ref, x, z, rotation = 0 }) => ({ id: ref, x, z, rotation })));
  $('map-select').value = id;
  journal(exploration.story);
  // Un combate interrumpido se retoma tal como quedó guardado en la campaña.
  const combat = exploration.story.combat;
  if (combat) {
    await exploration.startEncounter(combat.encounter, { resume: true });
    journal(exploration.story);
  }
  conclude();
}

// Cierra cada encuentro: resultados si se venció, final definitivo si el grupo cayó.
function conclude() {
  const game = adventures.game(group.id);
  if (game?.phase !== 'lost') return results.show();
  exploration.stop();
  showGameOver(document, gameOverSummary(game, group.label), gameOverExits(window));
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
$('manage').addEventListener('click', guard(() => exploration?.attend('characters')));
$('switch-member').addEventListener('click', () => exploration?.switchMember());
$('map-select').addEventListener('change', guard(() => jump($('map-select').value)));
$('party-select').addEventListener('change', guard(async () => {
  group = groups.find(item => item.id === $('party-select').value) ?? groups[0];
  await begin($('map-select').value || registry.campaigns.cazal.start, readSaved());
}));
$('restart').addEventListener('click', guard(async () => {
  const question = group.id === 'demo'
    ? '¿Borrar la aventura y la campaña de demostración y empezar de nuevo?'
    : '¿Borrar el progreso de exploración de este grupo? La campaña conserva su avance.';
  if (!window.confirm(question)) return;
  adventures.clear(group.id);
  await begin(registry.campaigns.cazal.start);
}));

async function start() {
  registry = await loadRegistry();
  const maps = mapsFor(registry, 'exploration');
  for (const [category, label] of Object.entries(registry.categories)) {
    const options = document.createElement('optgroup');
    options.label = label;
    options.append(...maps.filter(([, entry]) => entry.category === category && !entry.secret)
      .map(([id, entry]) => new Option(entry.label, id)));
    if (options.children.length) $('map-select').append(options);
  }
  $('party-select').append(...groups.map(item => new Option(item.label, item.id)));
  const params = new URLSearchParams(location.search);
  const chosen = params.get('group') ?? adventures.lastGroup();
  group = groups.find(item => item.id === chosen) ?? groups[0];
  $('party-select').value = group.id;
  const saved = readSaved();
  const known = id => maps.some(([entry]) => entry === id);
  const requested = registry.maps[params.get('map')]?.secret ? null : params.get('map');
  const state = saved && known(saved.scenario) ? saved : null;
  // Un enlace a un escenario concreto manda sobre la posición guardada, no sobre el progreso.
  if (known(requested) && state && !state.combat && state.scenario !== requested) {
    await begin(state.scenario, state);
    await jump(requested);
  } else {
    await begin(known(requested) && !state?.combat ? requested : registry.campaigns.cazal.start, state);
  }
}

start().catch(error => { $('status').textContent = error.message; });
