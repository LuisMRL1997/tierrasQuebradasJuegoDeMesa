// Escenario temático alrededor del tablero. Solo dibuja: las casillas y muros los decide el motor.
import * as THREE from 'three';
import { createParticles, PARTICLES } from '../scenarios3d/ambience.mjs';
import { composeBattle } from '../scenarios3d/battle-composition.mjs';
import { boardTransform, ENGINE_BOARD, regionOf, withRegion } from '../scenarios3d/battle-region.mjs';
import { buildMap } from '../scenarios3d/builder.mjs';
import { arenaPresentation } from './arena-presentation.mjs';
import { segmentHitsBox } from '../scenarios3d/collision.mjs';
import { dressMap, loadRegistry, loadScenario, resolveScenario } from '../scenarios3d/registry.mjs';
import { LIGHTING } from '../scenarios3d/materials.mjs';
import { ISOMETRIC_DISTANCE, softDot } from '../scenarios3d/view.mjs';
import { CAMERA_DISTANCE } from './board-camera.mjs';

const PARTICLE_LEVEL = { off: 'off', low: 'reduced', medium: 'full', high: 'full' };

export function createScenery(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const dot = softDot();
  let registry;
  const maps = new Map();
  let built = null;
  let current = null;
  let particles = [];
  let key = null;
  let level = 'full';
  let revision = 0;

  function clearParticles() {
    for (const { points } of particles) {
      points.removeFromParent();
      points.geometry.dispose();
      points.material.dispose();
    }
    particles = [];
    scene.fog = null;
  }

  // El mapa mide la niebla desde la cámara del editor; se traslada a la del tablero y a su escala.
  function applyFog() {
    const { effects = [], fogColor = current.lighting.sky, fogNear = 40, fogFar = 70 } = current.map.atmosphere;
    if (!effects.includes('fog') || level === 'off') return;
    const depth = value => CAMERA_DISTANCE + (value - ISOMETRIC_DISTANCE) * current.transform.scale;
    scene.fog = new THREE.Fog(fogColor, depth(fogNear), depth(fogFar));
  }

  function spawnParticles() {
    clearParticles();
    if (!current) return;
    applyFog();
    const effects = current.map.atmosphere.effects ?? [];
    for (const kind of effects.filter(name => PARTICLES[name])) {
      const system = createParticles(kind, current.map.size, level);
      if (!system.count) continue;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(system.positions, 3));
      const points = new THREE.Points(geometry, new THREE.PointsMaterial({
        color: system.style.color, size: system.style.size * 0.7, sizeAttenuation: false, map: dot,
        transparent: true, opacity: system.style.opacity * 0.6, depthWrite: false
      }));
      points.frustumCulled = false;
      root.add(points);
      particles.push({ system, points });
    }
  }

  function clear() {
    clearParticles();
    built?.dispose();
    built = null;
    current = null;
  }

  return {
    root,
    get current() { return current; },
    // Objetos que representan una casilla, para poder seleccionarla pulsando sobre ellos.
    get pickable() { return current?.pickable ?? []; },
    // Devuelve false si otra petición más reciente sustituyó a esta.
    async update(choice, stage, walls) {
      const nextKey = JSON.stringify([choice, stage, walls.map(({ x, y }) => [x, y])]);
      if (nextKey === key) return true;
      const request = ++revision;
      let next = null;
      let nextCurrent = null;
      let failure = null;
      try {
        registry ??= await loadRegistry();
        const reference = resolveScenario(registry, choice, stage);
        if (reference) {
          if (!maps.has(reference.scenario)) {
            const pending = loadScenario(registry, reference.scenario).catch(error => {
              maps.delete(reference.scenario);
              throw error;
            });
            maps.set(reference.scenario, pending);
          }
          const loaded = withRegion(await maps.get(reference.scenario), reference.region);
          const map = dressMap(registry, loaded, reference);
          const region = regionOf(map);
          if (region?.columns !== ENGINE_BOARD.columns || region.rows !== ENGINE_BOARD.rows) {
            throw new Error('El escenario no tiene una región de 10 × 10 casillas.');
          }
          const composed = composeBattle(map, walls, {
            preserveElevation: map.id === 'cazal-rat-caves' ? ['charco'] : []
          });
          const presentation = arenaPresentation(composed.map);
          next = await buildMap(composed.map, { presentation, batchProps: true, pickable: composed.tiles });
          const pickable = [...composed.tiles].map(([index, tile]) => {
            next.objects[index].userData.tile = tile;
            return next.objects[index];
          });
          nextCurrent = {
            id: reference.scenario, revision: request, pickable, props: new Set([...composed.tiles.values(), ...composed.covered]),
            map: { ...map, atmosphere: { ...map.atmosphere, ...presentation?.atmosphere } },
            transform: boardTransform(region),
            lighting: { ...LIGHTING[map.lighting.time ?? 'night'], ...map.lighting, ...presentation?.lighting },
            sky: presentation?.lighting?.sky
          };
        }
      } catch (error) {
        failure = error;
      }
      if (request !== revision) {
        next?.dispose();
        return false;
      }
      clear();
      // Un fallo no se recuerda: la siguiente sincronización lo vuelve a intentar.
      key = failure ? null : nextKey;
      if (failure) throw failure;
      if (next) {
        built = next;
        current = nextCurrent;
        root.scale.setScalar(current.transform.scale);
        root.position.set(...current.transform.position);
        root.add(built.root);
        spawnParticles();
      }
      return true;
    },
    setQuality(quality) {
      const next = PARTICLE_LEVEL[quality] ?? 'full';
      if (next === level) return;
      level = next;
      spawnParticles();
    },
    // Atenúa lo que oculte alguno de los puntos del tablero; «towards» apunta a la cámara.
    cutaway(points, towards) {
      if (!built) return 0;
      const segments = points.map(([x, y, z]) => [
        current.transform.toMap(x, y, z),
        current.transform.toMap(x + towards.x * 40, y + towards.y * 40, z + towards.z * 40)
      ]);
      let faded = 0;
      for (const occluder of built.occluders) {
        const hides = segments.some(([from, to]) => segmentHitsBox(from, to, occluder.min, occluder.max));
        built.fade(occluder, hides);
        if (hides) faded++;
      }
      return faded;
    },
    update3d(dt) {
      for (const { system, points } of particles) {
        system.update(dt);
        points.geometry.attributes.position.needsUpdate = true;
      }
    },
    dispose() {
      revision++;
      maps.clear();
      clear();
      dot.dispose();
      root.removeFromParent();
    }
  };
}
