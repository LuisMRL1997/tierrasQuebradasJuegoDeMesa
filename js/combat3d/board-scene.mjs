import * as THREE from 'three';
import { getArenaForStage } from '../data/miniatures.mjs';
import { createAssetCache } from './asset-cache.mjs';
import { finishCue, playbackCues, startCue, updateCue } from './animation-bridge.mjs';
import { createTerrain } from './board-terrain.mjs';
import { createUnits } from './board-units.mjs';
import { boardBounds, delegateTile, pointerNdc, projectTiles } from './tile-highlights.mjs';
import { projectUnits } from './unit-mapper.mjs';
import { createCombatVfx } from './vfx-bridge.mjs';
import { readQuality, writeQuality } from '../vfx3d/settings.mjs';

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
  scene.add(sun, new THREE.HemisphereLight(0xcde5ff, 0x4c3933, 2.1));
  const terrain = createTerrain();
  const figures = new THREE.Group();
  scene.add(terrain.group, figures);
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
  let playing = false;
  let closed = false;
  const lost = event => {
    event.preventDefault();
    onError();
  };
  canvas.addEventListener('webglcontextlost', lost);

  function resize() {
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    if (!bounds || !width || !height) return;
    const centerX = (bounds.minX + bounds.maxX) / 2;
    const centerY = (bounds.minY + bounds.maxY) / 2;
    camera.position.set(centerX + 10, 16, centerY + 15);
    camera.lookAt(centerX, 0.45, centerY);
    const span = Math.max(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY);
    const aspect = width / height;
    const halfHeight = Math.max(span * 0.47 + 0.55, (span * 0.71 + 0.3) / aspect);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderer.setSize(width, height, false);
  }

  function paint(time) {
    const dt = Math.min(0.05, (time - (previous || time)) / 1000);
    previous = time;
    if (width && height && !viewport.hidden) {
      if (!paused) for (const unit of actors.units.values()) updateCue(unit, dt);
      vfx.update(paused ? 0 : dt, dt);
      report();
      actors.layout(camera, width, height);
      renderer.render(scene, camera);
    }
    frame = requestAnimationFrame(paint);
  }

  function refreshTiles() {
    if (bounds) terrain.update(tiles);
  }

  function pick(event) {
    if (!bounds || playing) return null;
    const mouse = pointerNdc(event.clientX, event.clientY, canvas.getBoundingClientRect());
    if (!mouse) return null;
    ray.setFromCamera(mouse, camera);
    return ray.intersectObjects([figures, terrain.group]).map(hit => {
      let node = hit.object;
      while (node && node.userData.tile === undefined) node = node.parent;
      return node?.userData.tile;
    }).find(key => tiles.has(key));
  }

  let hovered;
  function hover(key) {
    if (hovered === key) return;
    tiles.get(hovered)?.button.onmouseleave?.();
    hovered = key;
    const button = tiles.get(key)?.button;
    button?.onmouseenter?.();
    canvas.title = button?.title ?? '';
    canvas.dataset.hoverTile = key ?? '';
    canvas.style.cursor = button ? 'pointer' : '';
    refreshTiles();
  }
  canvas.onpointermove = event => hover(pick(event));
  canvas.onpointerleave = () => hover(null);
  canvas.onclick = event => delegateTile(tiles, pick(event));
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(viewport);

  function endStep() {
    for (const unit of actors.units.values()) {
      finishCue(unit);
      delete unit.label.dataset.animation;
    }
  }

  return {
    async sync(view, variant) {
      if (closed || !view.visible) return;
      try {
        endStep();
        paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
        playing = false;
        const projected = projectTiles(view.board);
        const arena = getArenaForStage(view.state.stage);
        bounds = boardBounds(projected);
        if (!bounds) throw new Error('No hay casillas para representar.');
        const key = JSON.stringify([arena.id, projected.map(tile => [tile.key, tile.wall])]);
        if (key !== terrainKey) {
          terrain.setBoard(projected, arena, bounds);
          sun.color.set(arena.ambient).lerp(new THREE.Color(0xffffff), 0.55);
          terrainKey = key;
        }
        tiles = new Map(projected.map(tile => [tile.key, tile]));
        if (board !== view.board) {
          observer?.disconnect();
          hovered = null;
          board = view.board;
          observer = new MutationObserver(refreshTiles);
          observer.observe(board, { subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
        }
        refreshTiles();
        resize();
        const figuresShown = projectUnits(view, variant);
        await actors.sync(figuresShown);
        if (closed) return;
        presented = { state: view.state, figures: figuresShown };
        vfx.sync(view.state, figuresShown);
        if (!closed && !frame) frame = requestAnimationFrame(paint);
      } catch {
        if (!closed) onError();
      }
    },
    play(event, { paused: pause, advanceScene }) {
      if (closed) return;
      try {
        playing = true;
        paused = pause;
        if (!advanceScene) return;
        endStep();
        vfx.event(event, { still: reducedMotion });
        const units = new Map([...actors.units].map(([id, unit]) => [id, unit.data]));
        for (const cue of playbackCues(event, units)) {
          const unit = actors.units.get(cue.id);
          startCue(unit, cue);
          unit.label.dataset.animation = cue.clip ?? cue.intent;
        }
      } catch {
        onError();
      }
    },
    cast(action) {
      if (!closed) vfx.cast(action, { still: reducedMotion });
    },
    skip() {
      if (!closed) vfx.cancel();
    },
    get quality() {
      return vfx.stats().quality;
    },
    set quality(value) {
      writeQuality(storage, value);
      if (vfx.configure({ quality: value }) && presented) vfx.sync(presented.state, presented.figures);
      report();
    },
    dispose() {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      observer?.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      vfx.dispose();
      actors.dispose();
      terrain.dispose();
      assets.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    }
  };
}
