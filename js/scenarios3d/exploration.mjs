// Recorrido libre de un mapa. Lo usan el explorador y la prueba integrada del editor.
import { createAssetCache } from '../combat3d/asset-cache.mjs';
import { createActor } from './actors.mjs';
import { createWalker, nearestTrigger, segmentHitsBox, terrainAt } from './collision.mjs';
import { createControls } from './controls.mjs';

const SPEED = { walk: 1.8, run: 3.4 };

export function createExploration({ view, ui, loadMap }) {
  // Los GLB de los personajes se comparten entre escenarios en vez de recargarse.
  const loader = createAssetCache();
  let map = null;
  let walker = null;
  let hero = null;
  let npcs = [];
  let trigger = null;
  let active = false;
  let busy = false;
  let last = 0;
  let frame = 0;
  let generation = 0;

  const state = () => ({
    map: map?.id, x: hero?.root.position.x, z: hero?.root.position.z, animation: hero?.animation,
    trigger: trigger?.item.id ?? null, resources: { ...view.renderer.info.memory }, faded: view.built?.occluders.filter(item => item.faded).length ?? 0
  });

  function close() {
    ui.dialog.hidden = true;
  }

  function show(title, text) {
    ui.dialog.querySelector('h2').textContent = title;
    ui.dialog.querySelector('p').textContent = text;
    ui.dialog.hidden = false;
    ui.dialog.querySelector('button').focus();
  }

  function clearActors() {
    for (const npc of npcs) npc.dispose();
    npcs = [];
  }

  async function enter(nextMap, spawnId) {
    const request = ++generation;
    busy = true;
    close();
    ui.status.textContent = 'Cargando…';
    let created = [];
    try {
      hero ??= await createActor('exploradora_alba', loader, { hero: true });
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
    // Se prefiere la altura de la aparición para no dejar al héroe aislado sobre una plataforma.
    const start = walker.nearestFree(spawn.x, spawn.z, terrainAt(map, spawn.x, spawn.z).elevation)
      ?? walker.nearestFree(spawn.x, spawn.z) ?? spawn;
    hero.root.position.set(start.x, terrainAt(map, start.x, start.z).elevation, start.z);
    hero.root.rotation.y = (spawn.rotation ?? 0) * Math.PI / 180;
    view.scene.add(hero.root);
    view.focus.copy(hero.root.position);
    ui.title.textContent = map.name;
    ui.status.textContent = walker.free(spawn.x, spawn.z) ? ''
      : `La aparición «${spawn.id}» está bloqueada.`;
    busy = false;
  }

  async function interact() {
    if (!active || busy) return;
    if (!ui.dialog.hidden) return close();
    if (!trigger) return;
    const { kind, item } = trigger;
    if (kind === 'interaction') return show(item.title, item.text);
    if (!item.target) return show(item.prompt, 'Este acceso todavía no está disponible.');
    busy = true;
    try {
      const next = await loadMap(item.target);
      await enter(next, item.spawn);
    } catch (error) {
      busy = false;
      show('Acceso cerrado', error.message);
    }
  }

  const controls = createControls(window, ui.stick, interact);
  ui.action.addEventListener('click', interact);
  ui.dialog.querySelector('button').addEventListener('click', close);
  const escape = event => { if (event.key === 'Escape') close(); };
  window.addEventListener('keydown', escape);

  function step(dt) {
    const input = controls.read();
    const moving = input.moving && ui.dialog.hidden && !busy;
    if (moving) {
      // La pantalla está girada 45° respecto al mapa en la vista isométrica.
      const angle = view.mode === 'isometric' ? Math.PI / 4 : 0;
      const dx = input.x * Math.cos(angle) + input.z * Math.sin(angle);
      const dz = -input.x * Math.sin(angle) + input.z * Math.cos(angle);
      const speed = input.run ? SPEED.run : SPEED.walk;
      const next = walker.move(hero.root.position, dx * speed * dt, dz * speed * dt);
      hero.root.position.set(next.x, next.y, next.z);
      hero.root.rotation.y = Math.atan2(dx, dz);
    }
    hero.play(moving ? (input.run ? 'run' : 'walk') : 'idle');
    hero.update(dt);
    for (const npc of npcs) npc.update(dt);
    view.focus.lerp(hero.root.position, Math.min(1, dt * 6));
    trigger = busy ? null : nearestTrigger(map, hero.root.position);
    ui.action.hidden = !trigger;
    ui.action.textContent = trigger ? `${trigger.item.prompt} (E)` : '';
  }

  function occlusion() {
    const head = hero.root.position.toArray();
    head[1] += 0.6;
    const eye = view.camera.position.toArray();
    for (const item of view.built.occluders) view.built.fade(item, segmentHitsBox(eye, head, item.min, item.max));
  }

  function tick(time) {
    if (!active) return;
    const dt = Math.min(0.05, (time - last) / 1000 || 0);
    last = time;
    if (map && hero) {
      step(dt);
      occlusion();
    }
    view.render(dt);
    frame = requestAnimationFrame(tick);
  }

  return {
    state, enter, interact,
    start() {
      if (active) return;
      active = true;
      frame = requestAnimationFrame(tick);
    },
    stop() {
      active = false;
      generation++;
      busy = false;
      cancelAnimationFrame(frame);
      clearActors();
      hero?.root.removeFromParent();
      for (const item of view.built?.occluders ?? []) view.built.fade(item, false);
      map = null;
      trigger = null;
      ui.action.hidden = true;
      close();
    },
    // Coloca al personaje: útil para pruebas automatizadas y depuración.
    teleport(x, z) {
      hero.root.position.set(x, terrainAt(map, x, z).elevation, z);
      view.focus.copy(hero.root.position);
    },
    dispose() {
      this.stop();
      controls.dispose();
      window.removeEventListener('keydown', escape);
      hero?.dispose();
      loader.dispose();
      ui.action.removeEventListener('click', interact);
    }
  };
}
