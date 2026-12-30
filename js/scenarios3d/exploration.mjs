// Recorrido libre de un mapa. Lo usan el explorador y la prueba integrada del editor.
// El estado lógico vive en js/exploration/; aquí se une con las figuras, la vista y los controles.
import { createAssetCache } from '../combat3d/asset-cache.mjs';
import { createDialogueBox } from '../exploration/dialogue-box.mjs';
import { createEventBus } from '../exploration/events.mjs';
import { createPartyActors } from '../exploration/party-actors.mjs';
import { createSceneOverlay } from '../exploration/scene-overlay.mjs';
import { control, createState, endCombat, move, travel } from '../exploration/state.mjs';
import { choose, discover, nearest, open, pass, visible } from '../exploration/story.mjs';
import { createActor } from './actors.mjs';
import { createWalker, segmentHitsBox, surfacePoint, terrainAt } from './collision.mjs';
import { createControls } from './controls.mjs';

const SPEED = { walk: 1.8, run: 3.4 };
const STRIDE = 0.55;
const SOLO = [{ id: 'exploradora', name: 'Exploradora', config: 'exploradora_alba' }];

// members: figuras del grupo. initial: estado recuperado. encounter(...): inicia el combate del mapa.
export function createExploration({
  view, ui, loadMap, members = SOLO, initial = null, events = createEventBus(), encounter = null, persist = () => {}
}) {
  // Los GLB de los personajes se comparten entre escenarios en vez de recargarse.
  const loader = createAssetCache();
  const party = createPartyActors(loader);
  const overlay = createSceneOverlay(view.scene);
  const dialogue = createDialogueBox(ui.dialog);
  let story = initial ?? createState(null, members);
  let map = null;
  let walker = null;
  let npcs = [];
  let trigger = null;
  let destination = null;
  let ignored = null;
  let active = false;
  let busy = false;
  let fighting = false;
  let travelled = 0;
  let last = 0;
  let frame = 0;
  let generation = 0;

  const present = () => story.participants.filter(item => item.connected).map(item => item.id);
  const leader = () => party.get(story.controlled);

  const state = () => ({
    map: map?.id, x: leader()?.root.position.x, z: leader()?.root.position.z, animation: leader()?.animation,
    trigger: trigger?.item.id ?? null, resources: { ...view.renderer.info.memory },
    faded: view.built?.occluders.filter(item => item.faded).length ?? 0, busy, fighting,
    grid: overlay.cells, yaw: view.yaw
  });

  function commit(next) {
    if (next === story) return;
    story = next;
    persist(story);
  }

  const remember = () => commit(present().reduce((next, id) => move(next, id, party.pose(id)), story));

  const close = () => dialogue.hide();

  function show(title, text) {
    dialogue.show(title, text);
  }

  function clearActors() {
    for (const npc of npcs) npc.dispose();
    npcs = [];
    overlay.clear();
  }

  // Coloca al grupo alrededor de un punto sin atravesar paredes ni subir a plataformas.
  function gather(point, rotation) {
    const level = terrainAt(map, point.x, point.z).elevation;
    const taken = [];
    for (const id of present()) {
      const offset = taken.length * 0.6;
      const wanted = { x: point.x - offset * Math.sin(rotation), z: point.z - offset * Math.cos(rotation) };
      const spot = walker.nearestFree(wanted.x, wanted.z, level) ?? walker.nearestFree(wanted.x, wanted.z) ?? point;
      taken.push({ id, x: spot.x, z: spot.z, rotation: rotation * 180 / Math.PI });
    }
    return taken;
  }

  // places: posiciones guardadas; sin ellas se usa el punto de aparición.
  async function enter(nextMap, spawnId, places = null) {
    const request = ++generation;
    busy = true;
    destination = null;
    close();
    ui.status.textContent = 'Cargando…';
    let created = [];
    try {
      await party.load(members);
      created = await Promise.all(nextMap.npcs.map(npc => createActor(npc.preset, loader)));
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
    map = nextMap;
    walker = createWalker(map);
    npcs = created;
    map.npcs.forEach((npc, index) => {
      const { root } = npcs[index];
      root.position.set(npc.x, terrainAt(map, npc.x, npc.z).elevation, npc.z);
      root.rotation.y = (npc.rotation ?? 0) * Math.PI / 180;
      view.scene.add(root);
    });
    const spawn = map.spawns.find(item => item.id === spawnId) ?? map.spawns[0];
    const positions = places ?? gather(spawn, (spawn.rotation ?? 0) * Math.PI / 180);
    for (const { id, ...pose } of positions) party.place(map, id, pose);
    party.add(view.scene);
    party.highlight(story.controlled);
    commit(travel(story, map.id, positions));
    view.focus.copy(leader().root.position);
    ui.title.textContent = map.name;
    ui.status.textContent = places || walker.free(spawn.x, spawn.z) ? ''
      : `La aparición «${spawn.id}» está bloqueada.`;
    events.emit('enter', { scenario: map.id });
    events.emit('ambience', {
      scenario: map.id, lighting: map.lighting.time ?? 'night', effects: map.atmosphere.effects ?? []
    });
    busy = false;
  }

  async function startEncounter(id) {
    close();
    if (!encounter) return show('Encuentro', 'El combate solo está disponible en el explorador.');
    remember();
    busy = true;
    fighting = true;
    destination = null;
    for (const member of present()) party.idle(member);
    const scenario = map.id;
    try {
      const result = await encounter({ id, map, state: story, party, overlay, events, commit });
      commit(result.state);
    } catch (error) {
      commit(endCombat(story, false));
      show('No se puede iniciar el combate', error.message);
    } finally {
      for (const { id: member, x, z, rotation } of story.participants) {
        if (party.get(member) && map.id === scenario) party.place(map, member, { x, z, rotation });
      }
      overlay.hideGrid();
      fighting = false;
      busy = false;
    }
  }

  function talk(item, page) {
    dialogue.show(page.title, page.text, page.options, option => {
      const result = choose(story, item, option);
      commit(result.state);
      if (result.encounter) return startEncounter(result.encounter);
      return result.page ? talk(item, result.page) : close();
    });
  }

  async function interact() {
    if (!active || busy) return;
    if (dialogue.open) return close();
    if (!trigger) return;
    const { kind, item } = trigger;
    if (kind === 'interaction') {
      events.emit('interaction', { scenario: map.id, id: item.id, kind: item.kind ?? 'examine' });
      if (item.encounter) return startEncounter(item.encounter);
      const result = open(story, map, item);
      commit(result.state);
      talk(item, result.page);
      return;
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

  function switchMember() {
    if (busy || !map) return;
    const ids = present();
    remember();
    commit(control(story, ids[(ids.indexOf(story.controlled) + 1) % ids.length]));
    party.highlight(story.controlled);
    destination = null;
  }

  const rotate = turn => view.setYaw(view.yaw + turn * Math.PI / 4);

  const controls = createControls(window, ui.stick, interact);
  ui.action.addEventListener('click', interact);
  const closeButton = ui.dialog.querySelector(':scope > button');
  closeButton.addEventListener('click', close);
  const keys = event => {
    if (event.key === 'Escape') close();
    if (!active || event.ctrlKey || event.metaKey || event.target.closest?.('input, select, textarea')) return;
    if (event.code === 'KeyQ') rotate(-1);
    if (event.code === 'KeyR') rotate(1);
    if (event.code === 'Tab' && members.length > 1 && !dialogue.open && !fighting && event.target === document.body) {
      event.preventDefault();
      switchMember();
    }
  };
  window.addEventListener('keydown', keys);

  // Un clic corto sobre el suelo fija un destino; arrastrar no.
  const canvas = view.renderer.domElement;
  let pressed = null;
  const press = event => { pressed = event.button === 0 ? { x: event.clientX, y: event.clientY } : null; };
  const lift = event => {
    if (!active || busy || dialogue.open || !map || !pressed
      || Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > 8) return;
    const box = canvas.getBoundingClientRect();
    const camera = view.camera;
    camera.updateMatrixWorld();
    const x = (event.clientX - box.left) / box.width * 2 - 1;
    const y = 1 - (event.clientY - box.top) / box.height * 2;
    const near = camera.position.clone().set(x, y, -1).unproject(camera);
    const direction = near.clone().set(x, y, 1).unproject(camera).sub(near).normalize();
    destination = surfacePoint(map, near, direction);
  };
  canvas.addEventListener('pointerdown', press);
  canvas.addEventListener('pointerup', lift);

  function steer(input) {
    if (input.moving) {
      destination = null;
      // La pantalla está girada respecto al mapa en la vista isométrica y con la cámara girada.
      const angle = (view.mode === 'isometric' ? Math.PI / 4 : 0) + view.yaw;
      return {
        x: input.x * Math.cos(angle) + input.z * Math.sin(angle),
        z: -input.x * Math.sin(angle) + input.z * Math.cos(angle),
        run: input.run
      };
    }
    if (!destination) return null;
    const { x, z } = leader().root.position;
    const distance = Math.hypot(destination.x - x, destination.z - z);
    if (distance < 0.12) {
      destination = null;
      return null;
    }
    return { x: (destination.x - x) / distance, z: (destination.z - z) / distance, run: input.run || distance > 4 };
  }

  function step(dt) {
    const input = controls.read();
    const heading = !dialogue.open && !busy ? steer(input) : null;
    if (heading) {
      const speed = heading.run ? SPEED.run : SPEED.walk;
      const moved = party.walk(walker, story.controlled, heading.x * speed * dt, heading.z * speed * dt, heading.run);
      if (destination && moved < speed * dt * 0.2) destination = null;
      travelled += moved;
      if (travelled >= STRIDE) {
        travelled = 0;
        const { x, z } = leader().root.position;
        events.emit('step', { surface: terrainAt(map, x, z).type, run: heading.run });
      }
      party.follow(walker, present(), story.controlled, speed, dt);
    } else if (!busy) {
      // Al detenerse se guarda dónde queda cada uno.
      if (leader().animation !== 'idle') remember();
      party.idle(story.controlled);
      party.follow(walker, present(), story.controlled, SPEED.walk, dt);
    }
    party.update(dt);
    for (const npc of npcs) npc.update(dt);
    view.focus.lerp(leader().root.position, Math.min(1, dt * 6));
    if (busy) {
      trigger = null;
    } else {
      sense();
    }
    ui.action.hidden = !trigger;
    ui.action.textContent = trigger ? `${trigger.item.prompt} (E)` : '';
    overlay.spin(dt);
  }

  function sense() {
    const position = leader().root.position;
    const found = discover(story, map, position);
    commit(found.state);
    if (found.found.length) ui.status.textContent = 'Has descubierto algo oculto.';
    trigger = nearest(story, map, position);
    overlay.mark(map, [
      ...map.interactions.filter(item => visible(story, map, item)).map(item => ({ kind: 'interaction', item })),
      ...map.transitions.map(item => ({ kind: 'transition', item }))
    ]);
    // Un encuentro por proximidad no se repite hasta que el grupo se aleje de él.
    const ambush = trigger?.item.kind === 'encounter' && trigger.item.encounter ? trigger.item : null;
    if (!ambush) ignored = null;
    else if (ambush.hidden && ignored !== ambush.id && !dialogue.open && encounter) {
      ignored = ambush.id;
      startEncounter(ambush.encounter);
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
    const dt = Math.min(0.05, (time - last) / 1000 || 0);
    last = time;
    if (map && leader()) {
      step(dt);
      occlusion();
    }
    view.render(dt);
    frame = requestAnimationFrame(tick);
  }

  return {
    state, enter, interact, rotate, switchMember, startEncounter,
    get story() { return story; },
    // Sustituye el estado lógico, por ejemplo al reiniciar la aventura.
    restore(next) {
      story = next;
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
      destination = null;
      cancelAnimationFrame(frame);
      clearActors();
      party.remove();
      for (const item of view.built?.occluders ?? []) view.built.fade(item, false);
      map = null;
      trigger = null;
      ui.action.hidden = true;
      close();
    },
    // Coloca al grupo: útil para pruebas automatizadas y depuración.
    teleport(x, z) {
      destination = null;
      for (const id of present()) party.place(map, id, { x, z, rotation: party.pose(id).rotation });
      view.focus.copy(leader().root.position);
      remember();
    },
    dispose() {
      this.stop();
      controls.dispose();
      window.removeEventListener('keydown', keys);
      canvas.removeEventListener('pointerdown', press);
      canvas.removeEventListener('pointerup', lift);
      dialogue.dispose();
      overlay.dispose();
      party.dispose();
      loader.dispose();
      ui.action.removeEventListener('click', interact);
      closeButton.removeEventListener('click', close);
    }
  };
}
