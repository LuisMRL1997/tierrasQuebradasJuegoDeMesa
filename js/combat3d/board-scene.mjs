import { loadRegistry, mapsFor } from '../scenarios3d/registry.mjs';
import * as THREE from 'three';
import { getArenaForStage } from '../data/miniatures.mjs';
import { createAssetCache } from './asset-cache.mjs';
import { finishCue, playbackCues, startCue, updateCue } from './animation-bridge.mjs';
import { createBoardCamera } from './board-camera.mjs';
import { createTerrain } from './board-terrain.mjs';
import { createUnits } from './board-units.mjs';
import { createFrameGate } from './frame-gate.mjs';
import { bindCameraGestures, createToolbar } from './scene-toolbar.mjs';
import { createScenery } from './scenery.mjs';
import { boardBounds, delegateTile, pointerNdc, projectTiles, createPlaybackGuard } from './tile-highlights.mjs';
import { projectUnits } from './unit-mapper.mjs';
import { createCombatVfx } from './vfx-bridge.mjs';
import { readQuality, writeQuality } from '../vfx3d/settings.mjs';

const PERMANENT_TTL = 900;

export function createCombatScene(viewport, onError) {
  const canvas = viewport.ownerDocument.createElement('canvas');
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true });
  if (!context) throw new Error('WebGL2 no disponible.');
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  canvas.setAttribute('aria-label', 'Tablero 3D del combate');
  const labels = viewport.ownerDocument.createElement('div');
  labels.className = 'combat3d-labels';
  viewport.append(canvas, labels);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 90);
  const sun = new THREE.DirectionalLight(0xffebce, 2.5);
  sun.position.set(5, 13, 6);
  const hemisphere = new THREE.HemisphereLight(0xcde5ff, 0x4c3933, 2.1);
  scene.add(sun, hemisphere);
  const terrain = createTerrain();
  const scenery = createScenery(scene);
  const view3d = createBoardCamera();
  const figures = new THREE.Group();
  scene.add(terrain.group, terrain.grid, terrain.cursor, figures);
  const assets = createAssetCache();
  const actors = createUnits(figures, labels, assets);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let storage = null;
  try {
    storage = viewport.ownerDocument.defaultView.localStorage;
  } catch {
    storage = null;
  }
  const vfx = createCombatVfx({
    scene, getUnit: id => actors.units.get(id), quality: readQuality(storage), reduced: reducedMotion
  });
  const audio = () => viewport.ownerDocument.defaultView.tqAudio;
  let presented;
  const report = () => {
    const stats = vfx.stats();
    viewport.dataset.vfx = `${stats.quality}:${stats.active}:${stats.persistent}`;
  };
  const ray = new THREE.Raycaster();
  let tiles = new Map();
  let terrainKey;
  let bounds;
  let board;
  let observer;
  let frame;
  let width;
  let height;
  let previous = 0;
  let paused = false;
  let speed = 1;
  const playback = createPlaybackGuard();
  let closed = false;
  const gate = createFrameGate();
  const lost = event => {
    event.preventDefault();
    onError();
  };
  canvas.addEventListener('webglcontextlost', lost);

  let lastView;
  let syncs = 0;
  let settling = false;
  let cut = '';
  let cameraVersion = 0;
  const towards = new THREE.Vector3();
  const toolbar = createToolbar(viewport, storage, {
    scenarios: async () => mapsFor(await loadRegistry(), 'combat').map(([id, entry]) => [id, entry.label]),
    scenario: () => lastView && sync(lastView),
    grid: () => {
      terrain.setGrid(toolbar.state.grid);
      gate.invalidate();
    },
    camera: change => {
      change(view3d);
      aim();
    },
    focus: () => {
      const active = presented?.figures.find(figure => figure.active);
      if (active) view3d.focus(active.x, active.y);
      aim();
    }
  });
  terrain.setGrid(toolbar.state.grid);
  const gestures = bindCameraGestures(canvas, view3d, {
    unitsPerPixel: () => (camera.top - camera.bottom) / (height || 1),
    changed: () => aim()
  });

  function aim() {
    gate.invalidate();
    if (!bounds || !width || !height) return;
    const aspect = width / height;
    const { position, target, halfHeight } = view3d.view(aspect);
    camera.position.set(...position);
    camera.lookAt(...target);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    cameraVersion++;
    viewport.dataset.camera = `${Math.round(view3d.yaw * 180 / Math.PI)}:${view3d.zoom.toFixed(2)}`;
  }

  // Nada del decorado debe tapar el tablero; solo se recalcula cuando cambian cámara, unidades o escenario.
  function cutaway() {
    if (!scenery.current) return;
    const key = JSON.stringify([view3d.version, scenery.current.revision,
      [...actors.units.values()].map(({ root }) => [root.position.x, root.position.z])]);
    if (key === cut) return;
    cut = key;
    const points = [...actors.units.values()].map(({ root }) => [root.position.x, 0.5, root.position.z]);
    for (const tile of tiles.values()) points.push([tile.x, 0.1, tile.y]);
    viewport.dataset.cutaway = scenery.cutaway(points, camera.getWorldDirection(towards).negate());
  }

  function light(lighting, arena, sky) {
    scene.background = sky ? new THREE.Color(sky) : null;
    sun.position.set(...(lighting?.sunPosition ?? [5, 13, 6]));
    sun.color.set(lighting?.sun ?? arena.ambient);
    if (!lighting) sun.color.lerp(new THREE.Color(0xffffff), 0.55);
    hemisphere.color.set(lighting?.ambient ?? 0xcde5ff);
    hemisphere.groundColor.set(lighting?.groundColor ?? 0x4c3933);
    // Los mapas nocturnos se aclaran para que unidades y casillas sigan siendo legibles.
    sun.intensity = lighting ? Math.max(1.6, lighting.sunIntensity) : 2.5;
    hemisphere.intensity = lighting ? Math.max(1.7, lighting.ambientIntensity) : 2.1;
  }

  function resize() {
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    if (!bounds || !width || !height) return;
    aim();
    renderer.setSize(width, height, false);
  }

  function paint(time) {
    const elapsed = (time - (previous || time)) / 1000;
    const dt = Math.min(0.05, elapsed);
    previous = time;
    if (!width || !height || viewport.hidden) {
      gate.invalidate();
    } else if (gate.due(!paused || vfx.stats().active > 0)) {
      const animationDt = Math.min(0.15, elapsed) * speed;
      if (!paused) for (const unit of actors.units.values()) updateCue(unit, animationDt);
      vfx.update(paused ? 0 : animationDt, dt);
      report();
      actors.layout(camera, width, height, cameraVersion);
      scenery.update3d(paused ? 0 : dt);
      cutaway();
      renderer.render(scene, camera);
    }
    frame = requestAnimationFrame(paint);
  }

  function refreshTiles() {
    if (bounds) terrain.update(tiles);
    gate.invalidate();
  }

  function pick(event) {
    if (!bounds || playback.playing) return null;
    const mouse = pointerNdc(event.clientX, event.clientY, canvas.getBoundingClientRect());
    if (!mouse) return null;
    ray.setFromCamera(mouse, camera);
    return ray.intersectObjects([figures, terrain.group, ...scenery.pickable]).map(hit => {
      let node = hit.object;
      while (node && node.userData.tile === undefined) node = node.parent;
      return node?.userData.tile;
    }).find(key => tiles.has(key));
  }

  let hovered;
  let preview;
  function hover(key) {
    if (hovered === key) return;
    tiles.get(hovered)?.button.onmouseleave?.();
    hovered = key;
    const button = tiles.get(key)?.button;
    button?.onmouseenter?.();
    preview?.(button);
    canvas.title = button?.title ?? '';
    canvas.dataset.hoverTile = key ?? '';
    canvas.style.cursor = button ? 'pointer' : '';
    refreshTiles();
  }
  canvas.onpointermove = event => hover(pick(event));
  canvas.onpointerleave = () => hover(null);
  canvas.onclick = event => {
    if (settling) return;
    playback.click({ dragged: gestures.dragged(), select: () => delegateTile(tiles, pick(event), event) });
  };
  // El teclado recorre el tablero oculto; la escena marca la casilla enfocada.
  function mark(key) {
    canvas.dataset.focusTile = key ?? '';
    terrain.setCursor(tiles.get(key));
    gate.invalidate();
  }
  const focused = event => {
    const { x, y } = event.target.dataset;
    if (x === undefined) return;
    hover(`${x},${y}`);
    mark(`${x},${y}`);
  };
  const blurred = () => {
    hover(null);
    mark(null);
  };
  const steps = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const move = event => {
    const step = steps[event.key];
    const { x, y } = event.target.dataset;
    if (!step || x === undefined) return;
    const next = tiles.get(`${Number(x) + step[0]},${Number(y) + step[1]}`);
    if (!next) return;
    event.preventDefault();
    event.stopPropagation();
    next.button.focus();
  };
  const bindBoard = (element, method) => {
    element?.[method]('focusin', focused);
    element?.[method]('focusout', blurred);
    element?.[method]('keydown', move);
    element?.[method]('click', guardBoardClick, true);
  };
  function guardBoardClick(event) {
    if (!settling && !playback.playing) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!settling) playback.click({});
  }
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(viewport);

  function endStep() {
    gate.invalidate();
    for (const unit of actors.units.values()) {
      finishCue(unit);
      delete unit.label.dataset.animation;
    }
  }

  function bindInput(nextBoard, projected = projectTiles(nextBoard)) {
    tiles = new Map(projected.map(tile => [tile.key, tile]));
    cut = '';
    if (board !== nextBoard) {
      observer?.disconnect();
      bindBoard(board, 'removeEventListener');
      hovered = null;
      mark(null);
      board = nextBoard;
      bindBoard(board, 'addEventListener');
      observer = new MutationObserver(refreshTiles);
      observer.observe(board, { subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    }
    refreshTiles();
  }

  async function sync(view) {
    if (closed || !view.visible) return;
    const request = ++syncs;
    lastView = view;
    settling = true;
    try {
      endStep();
      paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
      playback.release();
      const projected = projectTiles(view.board);
      const arena = getArenaForStage(view.state.stage);
      const nextBounds = boardBounds(projected);
      if (!nextBounds) throw new Error('No hay casillas para representar.');
      // Los muros del capítulo son permanentes; los creados por habilidades caducan y se ven como bloques.
      const fixed = view.state.walls.filter(wall => wall.ttl >= PERMANENT_TTL);
      try {
        if (!await scenery.update(toolbar.state.scenario, view.state.stage, fixed)) return;
        toolbar.report('');
      } catch (error) {
        toolbar.report(`Escenario no disponible, se usa el tablero genérico. ${error.message}`);
      }
      if (closed || request !== syncs) return;
      const themed = scenery.current;
      viewport.dataset.scenario = themed?.id ?? 'generic';
      const key = JSON.stringify([arena.id, themed?.revision, projected.map(tile => [tile.key, tile.wall])]);
      if (key !== terrainKey) {
        terrain.setBoard(projected, arena, nextBounds, { themed: Boolean(themed), props: themed?.props });
        light(themed?.lighting, arena, themed?.sky);
        terrainKey = key;
      }
      if (JSON.stringify(bounds) !== JSON.stringify(nextBounds)) view3d.frame(nextBounds);
      bounds = nextBounds;
      preview = view.preview;
      bindInput(view.board, projected);
      resize();
      const figuresShown = projectUnits(view);
      await actors.sync(figuresShown);
      if (closed || request !== syncs) return;
      presented = { state: view.state, figures: figuresShown };
      scenery.setQuality(vfx.stats().quality);
      vfx.sync(view.state, figuresShown);
      gate.invalidate();
      if (!closed && !frame) frame = requestAnimationFrame(paint);
    } catch {
      if (!closed) onError();
    } finally {
      if (request === syncs) settling = false;
    }
  }

  return {
    sync,
    bindInput,
    set speed(value) {
      speed = value;
    },
    // «soundOnly»: se anuncia lo ocurrido sin animar ni redibujar el tablero.
    play(event, { paused: pause, advanceScene, soundOnly = false, onPick, blocking = true, parallel = false }) {
      if (closed) return;
      if (blocking) playback.hold(onPick);
      else playback.release();
      if (soundOnly) {
        audio()?.combat(event, new Map([...actors.units].map(([id, unit]) => [id, unit.data])));
        return;
      }
      try {
        paused = pause;
        if (!advanceScene) return;
        if (!parallel) endStep();
        vfx.event(event, { still: reducedMotion });
        const source = actors.units.get(event.sourceId)?.data;
        // Seguimiento opcional: solo desplaza si ya se ha ampliado la vista.
        if (!parallel && toolbar.state.follow && source && view3d.zoom > 1) {
          view3d.moveTo(source.x, source.y);
          aim();
        }
        const units = new Map([...actors.units].map(([id, unit]) => [id, unit.data]));
        audio()?.combat(event, units, speed);
        for (const cue of playbackCues(event, units, vfx.registry.get(event.skillId)?.body)) {
          const unit = actors.units.get(cue.id);
          // Una figura recién invocada aún no está en el tablero compartido.
          if (!unit) continue;
          startCue(unit, cue);
          unit.label.dataset.animation = cue.clip ?? cue.intent;
        }
      } catch {
        onError();
      }
    },
    cast(action, { soundOnly = false } = {}) {
      if (closed) return;
      if (!soundOnly) vfx.cast(action, { still: reducedMotion });
      audio()?.cast(action.skillId, soundOnly ? 1 : speed);
    },
    skip() {
      if (closed) return;
      vfx.cancel();
      audio()?.cancelCombat();
      gate.invalidate();
    },
    get quality() {
      return vfx.stats().quality;
    },
    set quality(value) {
      writeQuality(storage, value);
      scenery.setQuality(value);
      if (vfx.configure({ quality: value }) && presented) vfx.sync(presented.state, presented.figures);
      gate.invalidate();
      report();
    },
    dispose() {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      observer?.disconnect();
      bindBoard(board, 'removeEventListener');
      canvas.removeEventListener('webglcontextlost', lost);
      vfx.dispose();
      actors.dispose();
      terrain.dispose();
      scenery.dispose();
      toolbar.dispose();
      assets.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    }
  };
}
