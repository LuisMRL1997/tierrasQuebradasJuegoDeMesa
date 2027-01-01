// Escena del laboratorio: las mismas figuras, animaciones y efectos que usa el combate.
import * as THREE from 'three';
import { getAnchor, resolveAnchor } from '../animations3d/anchors.mjs';
import { finishCue, playbackCues, startCue, updateCue } from '../combat3d/animation-bridge.mjs';
import { createAssetCache } from '../combat3d/asset-cache.mjs';
import { createUnits } from '../combat3d/board-units.mjs';
import { mapUnit } from '../combat3d/unit-mapper.mjs';
import { resolveIntent } from '../animations3d/catalog.mjs';
import { createVfxStage } from './stage.mjs';
import { riftRoute } from './displacement.mjs';

const ANCHOR_NAMES = ['hand_r', 'hand_l', 'weapon_tip', 'weapon_muzzle', 'head', 'chest'];

export function createLabStage(viewport) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor('#1b232e');
  const labels = document.createElement('div');
  viewport.append(renderer.domElement, labels);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  camera.position.set(3, 7, 10);
  camera.lookAt(0, 0.4, 0);
  const sun = new THREE.DirectionalLight('#ffebce', 2.5);
  sun.position.set(4, 9, 5);
  const grid = new THREE.GridHelper(9, 9, '#56667a', '#36414f');
  scene.add(sun, new THREE.HemisphereLight('#cde5ff', '#4c3933', 2.1), grid);
  const figures = new THREE.Group();
  const markers = new THREE.Group();
  scene.add(figures, markers);
  const actors = createUnits(figures, labels, createAssetCache());
  const vfx = createVfxStage({ scene, getUnit: id => actors.units.get(id), quality: 'high', reduced: false });
  const markerGeometry = new THREE.SphereGeometry(0.04);
  const markerMaterial = new THREE.MeshBasicMaterial({ color: '#ff4fd8', depthTest: false });
  let cls = 'barbaro';
  let paused = false;
  let previous = 0;

  const roster = () => [
    mapUnit({ id: 'caster', name: 'Ejecutor', cls, hp: 20, max: 20, x: -2, y: 0, range: cls === 'barbaro' ? 1 : 3 }, 'ally'),
    mapUnit({ id: 'target', name: 'Esqueleto', hp: 20, max: 20, x: 2, y: 0 }, 'enemy')
  ];

  function showAnchors(visible) {
    markers.clear();
    const unit = actors.units.get('caster');
    if (!visible || !unit) return;
    for (const name of ANCHOR_NAMES) {
      const found = resolveAnchor(name, { anatomy: unit.data.anatomy, grip: unit.data.grip, root: unit.model });
      if (!found) continue;
      const marker = new THREE.Mesh(markerGeometry, markerMaterial);
      found.node.updateWorldMatrix(true, false);
      marker.position.copy(found.node.localToWorld(new THREE.Vector3(...found.offset)));
      marker.userData.anchor = name;
      markers.add(marker);
    }
  }

  async function reset() {
    vfx.cancel();
    for (const unit of actors.units.values()) finishCue(unit);
    await actors.sync(roster());
    for (const unit of actors.units.values()) {
      unit.root.position.set(unit.data.x, 0, unit.data.y);
      unit.root.rotation.y = unit.data.id === 'caster' ? Math.PI / 2 : -Math.PI / 2;
    }
    paused = false;
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = viewport;
    if (!width || !height) return;
    const half = Math.max(1.5, 2.9 * height / width);
    camera.left = -half * width / height;
    camera.right = half * width / height;
    camera.top = half;
    camera.bottom = -half;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function paint(time) {
    const dt = Math.min(0.05, (time - (previous || time)) / 1000);
    previous = time;
    for (const unit of actors.units.values()) updateCue(unit, paused ? 0 : dt);
    vfx.update(paused ? 0 : dt);
    const stats = vfx.stats();
    viewport.dataset.vfx = `${stats.quality}:${stats.active}:${stats.persistent}`;
    viewport.dataset.particles = stats.particles;
    renderer.render(scene, camera);
    viewport.dataset.geometries = renderer.info.memory.geometries;
    requestAnimationFrame(paint);
  }
  new ResizeObserver(resize).observe(viewport);
  requestAnimationFrame(paint);

  return {
    async setCaster(next) {
      cls = next;
      await reset();
    },
    reset,
    anchorNames() {
      const unit = actors.units.get('caster');
      return ANCHOR_NAMES.filter(name => getAnchor(name, { anatomy: unit?.data.anatomy, grip: unit?.data.grip }));
    },
    showAnchors,
    play(effect, target) {
      vfx.cancel();
      paused = false;
      const caster = actors.units.get('caster');
      const subject = actors.units.get(target);
      for (const unit of actors.units.values()) {
        finishCue(unit);
        unit.root.position.set(unit.data.x, 0, unit.data.y);
      }
      const event = { moved: true, skillId: effect.id, sourceId: 'caster', targetId: target,
        fromX: subject.data.x, fromY: subject.data.y, x: 0, y: 0 };
      const rift = riftRoute(event);
      viewport.dataset.target = target;
      if (rift) {
        const units = new Map([...actors.units].map(([id, unit]) => [id, unit.data]));
        startCue(subject, playbackCues(event, units)[0]);
        vfx.play(effect, { source: 'caster', targets: [target], rift });
        return;
      }
      const intent = effect.body ?? 'cast';
      const clip = resolveIntent(caster.data.anatomy, intent, caster.data)
        ?? resolveIntent(caster.data.anatomy, 'attack_melee', caster.data);
      startCue(caster, { id: 'caster', intent, clip, face: [2, 0] });
      vfx.play(effect, { source: 'caster', targets: [target] });
    },
    pause(value) {
      paused = value;
    },
    preview({ state, tiles, palette }) {
      vfx.setPersistent({
        units: state ? [{ id: state === 'tachions' ? 'caster' : 'target', states: [{ id: state, level: 3 }] }] : [],
        fields: tiles.length
          ? [{ key: `preview:${palette}`, kind: 'haven', center: tiles[Math.floor(tiles.length / 2)], tiles }]
          : []
      });
    },
    configure(options) {
      vfx.configure(options);
    }
  };
}
