// Recorrido libre de un mapa. Lo usan el explorador y la prueba integrada del editor.
// El estado lógico vive en js/exploration/; aquí se une con las figuras, la vista y los controles.
import { createAssetCache } from '../combat3d/asset-cache.mjs';
import { createActions, KEY_BINDINGS } from '../campaign/input-actions.mjs';
import { createDialogueBox } from '../exploration/dialogue-box.mjs';
import { createEncounterCaption } from '../exploration/encounter-caption.mjs';
import { discoveryNotices } from '../exploration/discovery-notices.mjs';
import { createDiscoveryBanner } from '../exploration/discovery-banner.mjs';
import { encounterOpening } from '../exploration/encounter-presentation.mjs';
import { createEventBus } from '../exploration/events.mjs';
import { createPartyActors } from '../exploration/party-actors.mjs';
import { createPeers } from '../exploration/peers.mjs';
import { advance, freeSpot, planWalk } from '../exploration/path.mjs';
import { createPointerInput } from '../exploration/pointer.mjs';
import { createSceneOverlay } from '../exploration/scene-overlay.mjs';
import { createIndicatorSprites } from '../exploration/indicator-sprites.mjs';
import { mapSigns } from '../exploration/quest-indicators.mjs';
import { ambushSpring, steering } from '../exploration/shared-control.mjs';
import { createTalkDismissal } from '../exploration/talk-dismissal.mjs';
import { urbanAmbience } from '../exploration/urban-ambience.mjs';
import { control, createState, endCombat, move, travel } from '../exploration/state.mjs';
import { choose, discover, nearbyAmbush, nearest, open, pass, visible } from '../exploration/story.mjs';
import { revealNearby, surveyTile } from '../exploration/spatial-discovery.mjs';
import {
  containerType, EXIT_FLAG, EXIT_TEXT, isRegionExit, searchedFlag, springs, triggerOf
} from '../exploration/region-encounters.mjs';
import { createActor } from './actors.mjs';
import { createWalker, segmentHitsBox, surfacePoint, terrainAt } from './collision.mjs';
import { surfaceAt } from './floor-surface.mjs';
import { createFootsteps, heardFrom } from '../exploration/footsteps.mjs';
import { createControls } from './controls.mjs';
import { createExplorationRenderClock } from './exploration-render-clock.mjs';
import { createEncounterActors } from './encounter-actors.mjs';
import { CAZAL_REGION } from '../data/regions/cazal.mjs';

const SPEED = { walk: 1.8, run: 3.4 };
const STRIDE = 0.55;
const SERVICES = { merchant: 'Ver la mercancía', rest: 'Descansar y reponer fuerzas' };
const SOLO = [{ id: 'exploradora', name: 'Exploradora', config: 'exploradora_alba' }];
const trash = new Set(CAZAL_REGION.trash.interactions);

// members: figuras del grupo. initial: estado recuperado. encounter(...): inicia el combate del mapa.
// fallen(): quién ha caído en la campaña y no puede moverse hasta el siguiente encuentro.
export function createExploration({
  view, ui, loadMap, members = SOLO, initial = null, events = createEventBus(), encounter = null, persist = () => {},
  fallen = () => new Set(), service = null, openCharacters = () => {}, settled = () => {}, paused = () => false,
  // Partida compartida: { use(id), choose(index), near(pose), moved(pose, moving) }. El servidor decide.
  remote = null, modalOpen = () => false, combatCovered = () => false,
  // Partida individual: { search(mapId, item) -> página, claim(mapId, item, heroId) -> página }.
  region = null, guide = () => {}
}) {
  // Los GLB de los personajes se comparten entre escenarios en vez de recargarse.
  const loader = createAssetCache();
  const party = createPartyActors(loader);
  const hostiles = createEncounterActors(view.scene, loader, error => {
    ui.status.textContent = `No se pudieron mostrar los enemigos. ${error.message}`;
  });
  const caption = createEncounterCaption(ui.dialog.ownerDocument);
  const discoveries = createDiscoveryBanner(ui.dialog.ownerDocument, ui.dialog.parentNode);
  const overlay = createSceneOverlay(view.scene);
  const signs = createIndicatorSprites(view.scene);
  const dialogue = createDialogueBox(ui.dialog);
  let story = initial ?? createState(null, members);
  let lastSurvey = null;
  let map = null;
  let walker = null;
  let npcs = [];
  let trigger = null;
  let guideKind;
  let soundZone = null;
  let route = [];
  let approach = null;
  let down = new Set();
  let able = true;
  let ignored = null;
  let active = false;
  let busy = false;
  let covered = false;
  let fighting = false;
  let travelled = 0;
  const footsteps = createFootsteps();
  let last = 0;
  let frame = 0;
  let generation = 0;
  let renderedFrames = 0;
  const renderClock = createExplorationRenderClock();
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

  const connected = () => story.participants.filter(item => item.connected).map(item => item.id);
  const present = () => connected().filter(id => !down.has(id));
  const leader = () => party.get(story.controlled);
  const peers = createPeers(party);

  const state = () => ({
    map: map?.id, x: leader()?.root.position.x, z: leader()?.root.position.z, animation: leader()?.animation,
    trigger: trigger?.item.id ?? null, resources: { ...view.renderer.info.memory },
    faded: view.built?.occluders.filter(item => item.faded).length ?? 0, busy, fighting,
    grid: overlay.cells, yaw: view.yaw, renderMode: renderClock.mode, renderedFrames,
    party: present().filter(id => party.get(id)).map(id => ({ id, ...party.pose(id) }))
  });

  // Dónde está cada figura a la vista, para el minimapa.
  const locate = () => (map && leader()?.root.parent ? {
    map, figures: connected().filter(id => party.get(id)?.root.parent).map(id => ({ id, ...party.pose(id) }))
  } : null);

  function refreshHostiles(changed = false) {
    const point = leader()?.root.position;
    if (!map || !point) return;
    const { right, top } = view.camera;
    const radius = Math.ceil(Math.hypot(right, top * Math.sqrt(3)) + 4) || Math.ceil(view.zoom * 2);
    hostiles.sync(map, story, point, radius, walker, changed);
  }

  function announceEncounter(next) {
    const opening = map && encounterOpening(map, story, next);
    if (!opening) return;
    caption.show(opening.line);
    if (opening.sound) events.emit('combatPrelude', { sound: opening.sound });
  }

  function commit(next) {
    if (next === story) return;
    announceEncounter(next);
    discoveries.show(discoveryNotices(story, next, map));
    story = next;
    refreshHostiles(true);
    persist(story);
  }

  const remember = () => commit(present().reduce((next, id) => move(next, id, party.pose(id)), story));

  const talks = createTalkDismissal(dialogue, remote);
  const close = () => talks.hide();
  const dismiss = () => talks.dismiss();

  function show(title, text) {
    talks.notice(title, text);
  }

  function clearActors() {
    hostiles.clear();
    for (const npc of npcs) npc.dispose();
    npcs = [];
    overlay.clear();
    signs.clear();
  }

  const halt = () => {
    route = [];
    approach = null;
  };

  // Aparta de la marcha a los caídos.
  function muster() {
    down = fallen();
    const lead = steering(story.controlled, present(), Boolean(remote));
    able = lead.able;
    if (lead.controlled !== story.controlled) commit(control(story, lead.controlled));
    party.highlight(story.controlled);
    for (const id of connected()) if (down.has(id)) party.down(id);
  }

  function ambushAt(position, closest = nearest(story, map, position)) {
    if (remote) return nearbyAmbush(story, map, position);
    return closest && springs(map, closest.item) ? closest.item : null;
  }

  // Un acecho junto al que se aparece no salta hasta que el grupo se aleje y vuelva.
  function disarm() {
    ignored = ambushAt(leader().root.position)?.id ?? null;
  }

  // Coloca al grupo alrededor de un punto sin atravesar paredes ni subir a plataformas.
  function gather(point, rotation) {
    const level = terrainAt(map, point.x, point.z).elevation;
    const taken = [];
    for (const id of connected()) {
      const offset = taken.length * 0.6;
      const wanted = { x: point.x - offset * Math.sin(rotation), z: point.z - offset * Math.cos(rotation) };
      const spot = level === terrainAt(map, wanted.x, wanted.z).elevation && walker.free(wanted.x, wanted.z, level)
        ? wanted : freeSpot(map, walker, point, taken);
      taken.push({ id, x: spot.x, z: spot.z, rotation: rotation * 180 / Math.PI });
    }
    return taken;
  }

  // places: posiciones guardadas; sin ellas se usa el punto de aparición.
  async function enter(nextMap, spawnId, places = null) {
    const request = ++generation;
    busy = true;
    halt();
    close();
    ui.status.textContent = 'Cargando…';
    let created = [];
    try {
      await party.load(members);
      const loaded = await Promise.allSettled(nextMap.npcs.map(npc => createActor(npc.preset, loader)));
      created = loaded.filter(result => result.status === 'fulfilled').map(result => result.value);
      const failed = loaded.find(result => result.status === 'rejected');
      if (failed) throw failed.reason;
      if (request !== generation || !await view.show(nextMap)) {
        for (const npc of created) npc.dispose();
        return;
      }
    } catch (error) {
      for (const npc of created) npc.dispose();
      if (request === generation) {
        busy = false;
        ui.status.textContent = `No se pudo cargar el escenario. ${error.message}`;
      }
      return;
    }
    clearActors();
    if (map) events.emit('leave', { scenario: map.id });
    discoveries.clear();
    map = nextMap;
    lastSurvey = null;
    walker = createWalker(map);
    npcs = created;
    map.npcs.forEach((npc, index) => {
      const { root } = npcs[index];
      root.position.set(npc.x, terrainAt(map, npc.x, npc.z).elevation, npc.z);
      root.rotation.y = (npc.rotation ?? 0) * Math.PI / 180;
      view.scene.add(root);
    });
    hostiles.setup(map, members);
    const spawn = map.spawns.find(item => item.id === spawnId) ?? map.spawns[0];
    const positions = places ?? gather(spawn, (spawn.rotation ?? 0) * Math.PI / 180);
    for (const { id, ...pose } of positions) party.place(map, id, pose);
    party.add(view.scene);
    for (const { id } of members) {
      if (!positions.some(item => item.id === id)) party.get(id)?.root.removeFromParent();
    }
    commit(travel(story, map.id, positions));
    muster();
    disarm();
    view.focus.copy(leader().root.position);
    ui.title.textContent = map.name;
    ui.status.textContent = places || walker.free(spawn.x, spawn.z) ? ''
      : `La aparición «${spawn.id}» está bloqueada.`;
    events.emit('enter', { scenario: map.id });
    soundZone = null;
    guideKind = undefined;
    guide(map.id);
    events.emit('ambience', {
      scenario: map.id, lighting: map.lighting.time ?? 'night', effects: map.atmosphere.effects ?? []
    });
    busy = false;
  }

  async function startEncounter(id, { resume = false } = {}) {
    close();
    if (!encounter) return show('Encuentro', 'El combate solo está disponible en el explorador.');
    if (!resume) remember();
    busy = true;
    fighting = true;
    halt();
    for (const member of present()) party.idle(member);
    const scenario = map.id;
    const held = story.combat;
    try {
      const result = await encounter({ id, map, state: story, party, overlay, events, commit, resume });
      commit(result.state);
      if (result.message) show('Encuentro', result.message);
    } catch (error) {
      // Un combate que ya estaba pendiente no se desliga por no poder abrirlo.
      if (!held) commit(endCombat(story, false));
      show('No se puede iniciar el combate', error.message);
    } finally {
      if (map?.id === scenario) {
        for (const { id: member, x, z, rotation } of story.participants) {
          if (party.get(member)) party.place(map, member, { x, z, rotation });
        }
        muster();
        disarm();
        view.focus.copy(leader().root.position);
      }
      overlay.hideGrid();
      fighting = false;
      busy = false;
      settled();
    }
  }

  // Comerciantes y lugares de descanso añaden su servicio a la conversación.
  function talk(item, page) {
    const offer = service && SERVICES[item.kind];
    dialogue.show(page.title, page.text, offer ? [...page.options, { text: offer, service: item.kind }] : page.options, option => {
      if (option.service) return attend(option.service, item.id);
      const result = choose(story, item, option);
      commit(result.state);
      if (result.encounter) return startEncounter(result.encounter);
      return result.page ? talk(item, result.page) : close();
    });
  }

  async function interact() {
    if (!active || busy || paused()) return;
    if (dialogue.open) return dismiss();
    if (!trigger) return;
    if (!able) {
      ui.status.textContent = 'Tu héroe está caído: necesita que el grupo descanse.';
      return;
    }
    const { kind, item } = trigger;
    if (remote) {
      remember();
      const scenario = map.id;
      // Solo suena lo que el servidor admite.
      return Promise.resolve(remote.use(item.id, party.pose(story.controlled))).then(result => {
        if (result?.accepted) {
          if (kind === 'interaction') events.emit('interaction', { scenario, id: item.id, kind: item.kind ?? 'examine' });
          else events.emit('door', { scenario, id: item.id });
        }
        return result;
      });
    }
    if (kind === 'interaction') {
      events.emit('interaction', { scenario: map.id, id: item.id, kind: item.kind ?? 'examine' });
      const zone = triggerOf(map, item);
      if (zone) return startEncounter(zone);
      if (region && containerType(map.id, item.id)) return rummage(item);
      const result = open(story, map, item);
      commit(result.state);
      talk(item, result.page);
      return;
    }
    if (isRegionExit(map.id, item.id)) {
      commit(flagged(EXIT_FLAG));
      return show(item.prompt, EXIT_TEXT);
    }
    if (!item.target) return show(item.prompt, item.lockedText ?? 'Este acceso todavía no está disponible.');
    const access = pass(story, map, item);
    if (!access.allowed) return show(item.prompt, item.lockedText ?? 'El paso está cerrado por ahora.');
    busy = true;
    try {
      const next = await loadMap(item.target);
      commit(access.state);
      events.emit('door', { scenario: map.id, id: item.id });
      await enter(next, item.spawn);
    } catch (error) {
      busy = false;
      show('Acceso cerrado', error.message);
    }
  }

  const flagged = flag => (story.flags.includes(flag) ? story : { ...story, flags: [...story.flags, flag] });

  function rummage(item) {
    const present = page => dialogue.show(page.title, page.text, page.options,
      option => present(region.claim(map.id, item, option.hero)));
    try {
      const page = region.search(map.id, item);
      commit(flagged(searchedFlag(item.id)));
      present(page);
    } catch (error) {
      show('No se puede registrar', error.message);
    }
  }

  // Pausa el recorrido mientras hay un panel abierto.
  async function attend(kind, id) {
    if (busy || !map) return;
    halt();
    dismiss();
    busy = true;
    // La gestión y la tienda son pantallas opacas; el descanso no lo es.
    covered = kind === 'characters' || kind === 'merchant';
    try {
      await service(kind, id);
    } catch (error) {
      show('No disponible', error.message);
    } finally {
      covered = false;
      busy = false;
      muster();
    }
  }

  function switchMember() {
    if (busy || !map || remote) return;
    const ids = present();
    remember();
    commit(control(story, ids[(ids.indexOf(story.controlled) + 1) % ids.length]));
    party.highlight(story.controlled);
    renderClock.reset();
    halt();
  }

  const rotate = turn => view.setYaw(view.yaw + turn * Math.PI / 4);

  const controls = createControls(window, ui.stick, interact);
  ui.action.addEventListener('click', interact);
  const closeButton = ui.dialog.querySelector(':scope > button');
  closeButton.addEventListener('click', dismiss);
  const act = createActions({
    rotateLeft: () => rotate(-1),
    rotateRight: () => rotate(1),
    switchMember: () => members.length > 1 && !dialogue.open && !fighting && switchMember(),
    openCharacters: () => !busy && openCharacters()
  });
  const keys = event => {
    if (event.key === 'Escape') dismiss();
    if (!active || paused() || event.ctrlKey || event.metaKey || event.target.closest?.('input, select, textarea')) return;
    if (!event.altKey) act(KEY_BINDINGS[event.code]);
  };
  window.addEventListener('keydown', keys);

  const marked = () => [
    ...map.interactions.filter(item => visible(story, map, item)).map(item => ({ kind: 'interaction', item })),
    ...map.transitions.filter(item => !item.hidden || item === trigger?.item
      || story.unlocked.includes(`${map.id}/${item.id}`)).map(item => ({ kind: 'transition', item }))
  ];

  // Pulsar el suelo traza una ruta; pulsar un objeto o una puerta, además, lo usa al llegar.
  function walkTo(point) {
    const plan = planWalk(map, walker, leader().root.position, marked(), point);
    route = plan.route;
    approach = plan.target;
    if (plan.reached) arrive();
  }

  const canvas = view.renderer.domElement;
  function tap(clientX, clientY) {
    if (!active || busy || dialogue.open || !map) return;
    const box = canvas.getBoundingClientRect();
    const camera = view.camera;
    camera.updateMatrixWorld();
    const x = (clientX - box.left) / box.width * 2 - 1;
    const y = 1 - (clientY - box.top) / box.height * 2;
    const near = camera.position.clone().set(x, y, -1).unproject(camera);
    const direction = near.clone().set(x, y, 1).unproject(camera).sub(near).normalize();
    const point = surfacePoint(map, near, direction);
    if (point) walkTo(point);
  }
  const releasePointer = createPointerInput(canvas, { tap, zoom: factor => view.setZoom(view.zoom * factor) });

  function arrive() {
    const target = approach;
    halt();
    if (!target) return;
    const { x, z } = leader().root.position;
    if (Math.hypot(target.item.x - x, target.item.z - z) > target.item.radius) return;
    trigger = target;
    interact();
  }

  function steer(input) {
    if (input.moving) {
      halt();
      // La pantalla está girada respecto al mapa en la vista isométrica y con la cámara girada.
      const angle = (view.mode === 'isometric' ? Math.PI / 4 : 0) + view.yaw;
      return {
        x: input.x * Math.cos(angle) + input.z * Math.sin(angle),
        z: -input.x * Math.sin(angle) + input.z * Math.cos(angle),
        run: input.run, pace: input.pace ?? 1
      };
    }
    if (!route.length) return null;
    const { x, z } = leader().root.position;
    // Un objeto macizo no se puede pisar: basta con estar a su alcance.
    const reached = approach && Math.hypot(approach.item.x - x, approach.item.z - z) <= approach.item.radius * 0.7;
    advance(route, { x, z });
    if (reached || !route.length) {
      arrive();
      return null;
    }
    const distance = Math.hypot(route[0].x - x, route[0].z - z);
    return {
      x: (route[0].x - x) / distance, z: (route[0].z - z) / distance,
      run: input.run || distance > 4 || route.length > 3, pace: 1, limit: distance
    };
  }

  // Las demás personas y los caídos también ocupan sitio.
  const obstacles = () => [
    ...map.npcs,
    ...connected().filter(id => down.has(id)).map(id => party.pose(id))
  ];

  function step(dt, elapsed) {
    const input = controls.read();
    const heading = able && !dialogue.open && !busy && !paused() ? steer(input) : null;
    if (heading) {
      const speed = (heading.run ? SPEED.run : SPEED.walk) * heading.pace;
      // En una ruta no se pasa de largo del siguiente punto.
      const stride = Math.min(speed * dt, heading.limit ?? Infinity);
      const moved = party.walk(walker, story.controlled, heading.x * stride, heading.z * stride, heading.run);
      if (route.length && moved < stride * 0.2) arrive();
      travelled += moved;
      if (travelled >= STRIDE) {
        travelled = 0;
        const { x, z } = leader().root.position;
        events.emit('step', { surface: surfaceAt(map, x, z), run: heading.run });
      }
      if (!remote) party.follow(map, walker, present(), story.controlled, speed, dt, obstacles());
    } else if (!busy) {
      // Al detenerse se guarda dónde queda cada uno.
      if (leader().animation !== 'idle') remember();
      if (able) party.idle(story.controlled);
      if (!remote) party.follow(map, walker, present(), story.controlled, SPEED.walk, dt, obstacles());
    }
    if (remote) {
      peers.step(walker, map, present().filter(id => id !== story.controlled), elapsed);
      remote.moved(party.pose(story.controlled), !!heading);
    }
    hearOthers();
    refreshHostiles();
    const zone = urbanAmbience(map.id, leader().root.position, soundZone);
    if (soundZone !== zone) {
      soundZone = zone;
      events.emit('ambienceZone', { scenario: map.id, zone });
    }
    view.focus.lerp(leader().root.position, Math.min(1, dt * 6));
    if (busy) {
      trigger = null;
    } else {
      sense();
    }
    ui.action.hidden = !trigger;
    ui.action.textContent = trigger ? `${trigger.item.prompt} (E)` : '';
    const item = trigger?.item;
    if (item !== guideKind) {
      guideKind = item;
      guide(map.id, item && (containerType(map.id, item.id) ? 'container' : item.kind));
    }
  }

  function hearOthers() {
    const own = leader().root.position;
    const angle = (view.mode === 'isometric' ? Math.PI / 4 : 0) + view.yaw;
    for (const id of present()) {
      if (id === story.controlled) continue;
      const actor = party.get(id);
      const { x, z } = actor.root.position;
      if (footsteps.track(id, { x, z })) {
        events.emit('footstep', {
          surface: surfaceAt(map, x, z), run: actor.animation === 'run', ...heardFrom(own, { x, z }, angle)
        });
      }
    }
  }

  const spring = ambushSpring({
    remote, encounter, start: startEncounter, pose: () => party.pose(story.controlled)
  });

  function sense() {
    const position = leader().root.position;
    if (!remote) {
      const tile = surveyTile(position);
      const next = tile === lastSurvey ? story : revealNearby(story, map, position);
      lastSurvey = tile;
      const found = discover(next, map, position);
      if (found.state !== story) {
        const placed = move(found.state, story.controlled, party.pose(story.controlled));
        commit(placed);
      }
    }
    trigger = nearest(story, map, position);
    overlay.mark(map, marked().filter(({ item }) => !hostiles.hasFigure(item)
      && ((!item.hidden && !trash.has(item.id)) || item === trigger?.item)));
    signs.show(map, mapSigns(story, map));
    // Un encuentro por proximidad no se repite hasta que el grupo se aleje de él.
    const ambush = ambushAt(position, trigger);
    if (!ambush) ignored = null;
    else if (ignored !== ambush.id && !dialogue.open && spring && able) {
      ignored = ambush.id;
      spring(ambush);
    }
  }

  function occlusion() {
    const head = leader().root.position.toArray();
    head[1] += 0.6;
    const eye = view.camera.position.toArray();
    for (const item of view.built.occluders) view.built.fade(item, segmentHitsBox(eye, head, item.min, item.max));
  }

  function tick(time) {
    if (!active) return;
    const elapsed = (time - last) / 1000 || 0;
    const dt = Math.min(0.05, elapsed);
    last = time;
    if (map && leader()) step(dt, elapsed);
    // El servidor, la entrada y las posiciones se siguen actualizando bajo los paneles.
    // Con movimiento reducido conservamos la cadencia normal mientras alguien camina.
    const moving = motionPreference.matches && present().some(id =>
      ['walk', 'run'].includes(party.get(id)?.animation));
    const draw = renderClock.next(time, {
      covered: covered || combatCovered(), modal: modalOpen(), reducedIdle: motionPreference.matches && !moving,
      visualRevision: view.visualRevision
    });
    if (draw !== null) {
      view.render(draw, camera => {
        const animationDelta = renderClock.takeAnimationDelta();
        if (!map || !leader()) return;
        party.update(animationDelta);
        view.animateAmbient(npcs, camera, draw);
        overlay.spin(draw);
        occlusion();
      }, { frameCost: renderClock.frameCost });
      renderedFrames++;
    }
    frame = requestAnimationFrame(tick);
  }

  // Estado confirmado por el servidor: la posición propia solo se corrige al entrar en un escenario.
  function sync(next) {
    announceEncounter(next);
    discoveries.show(discoveryNotices(story, next, map));
    story = { ...next, controlled: story.controlled };
    refreshHostiles(true);
    // Un descanso puede haber levantado a alguien.
    const before = down;
    down = fallen();
    for (const id of before) if (!down.has(id)) party.idle(id);
    able = steering(story.controlled, present(), true).able;
    for (const item of next.participants) {
      const actor = party.get(item.id);
      if (item.id === story.controlled || !actor) continue;
      // Quien está en otro escenario no se ve; al llegar aparece donde está.
      if (!item.connected) actor.root.removeFromParent();
      else {
        if (!actor.root.parent && map) {
          party.place(map, item.id, item);
          view.scene.add(actor.root);
        }
        peers.aim(item.id, item);
      }
    }
  }

  function talkRemote(page, kind, id) {
    if (!page) return talks.end();
    const offer = service && SERVICES[kind];
    talks.show(page.title, page.text, offer ? [...page.options, { text: offer, service: kind }] : page.options,
      option => (option.service ? attend(option.service, id) : remote.choose(page.options.indexOf(option))));
  }

  return {
    sync, talkRemote,
    peer: (id, pose) => id !== story.controlled && peers.aim(id, pose),
    control(id) {
      story = control(story, id);
      party.highlight(story.controlled);
      renderClock.reset();
    },
    state, locate, enter, interact, rotate, switchMember, startEncounter, attend,
    get map() { return map; },
    get story() { return story; },
    get route() { return route.map(point => ({ ...point })); },
    walkTo,
    // Sustituye el estado lógico, por ejemplo al reiniciar la aventura.
    restore(next) {
      discoveries.clear();
      story = next;
      lastSurvey = null;
      refreshHostiles(true);
    },
    start() {
      if (active) return;
      active = true;
      frame = requestAnimationFrame(tick);
    },
    stop() {
      active = false;
      generation++;
      busy = false;
      covered = false;
      renderClock.reset();
      halt();
      cancelAnimationFrame(frame);
      clearActors();
      party.remove();
      for (const item of view.built?.occluders ?? []) view.built.fade(item, false);
      map = null;
      discoveries.clear();
      trigger = null;
      ui.action.hidden = true;
      close();
    },
    // Coloca al grupo: útil para pruebas automatizadas y depuración.
    teleport(x, z) {
      halt();
      for (const id of present()) party.place(map, id, { x, z, rotation: party.pose(id).rotation });
      view.focus.copy(leader().root.position);
      renderClock.reset();
      remember();
    },
    dispose() {
      this.stop();
      controls.dispose();
      window.removeEventListener('keydown', keys);
      releasePointer();
      dialogue.dispose();
      caption.dispose();
      discoveries.dispose();
      overlay.dispose();
      signs.dispose();
      party.dispose();
      loader.dispose();
      ui.action.removeEventListener('click', interact);
      closeButton.removeEventListener('click', dismiss);
    }
  };
}
