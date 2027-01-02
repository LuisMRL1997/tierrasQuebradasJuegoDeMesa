// Renderizador, cámaras, iluminación y ambiente. Comparte vista entre explorador y editor.
import * as THREE from 'three';
import { createParticles, fogSettings, PARTICLES } from './ambience.mjs';
import { buildMap } from './builder.mjs';
import { LIGHTING } from './materials.mjs';
import { createResolutionGovernor } from './resolution.mjs';

// Disco difuso: sin él las partículas se ven como cuadrados.
export const ISOMETRIC_DISTANCE = 40;
const UP = new THREE.Vector3(0, 1, 0);
const AMBIENT_RADIUS = 2;

export function softDot() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, '#ffffffff');
  gradient.addColorStop(0.5, '#ffffffcc');
  gradient.addColorStop(1, '#ffffff00');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export function createView(viewport, { presentationFor } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  const resolution = createResolutionGovernor(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setPixelRatio(resolution.ratio);
  renderer.shadowMap.enabled = true;
  renderer.domElement.setAttribute('aria-label', 'Vista 3D del escenario');
  viewport.append(renderer.domElement);

  const scene = new THREE.Scene();
  const ambient = new THREE.HemisphereLight('#ffffff', '#2a2020', 1);
  const sun = new THREE.DirectionalLight('#ffffff', 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(ambient, sun, sun.target);

  const orthographic = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 200);
  const perspective = new THREE.PerspectiveCamera(48, 1, 0.1, 300);
  const focus = new THREE.Vector3();
  const frustum = new THREE.Frustum();
  const projection = new THREE.Matrix4();
  const actorBounds = new THREE.Sphere(new THREE.Vector3(), AMBIENT_RADIUS);
  const dot = softDot();
  let mode = 'isometric';
  let zoom = 7.5;
  let yaw = 0;
  let level = 'full';
  let built = null;
  let map = null;
  let presentation = null;
  let particles = [];
  let revision = 0;
  let visualRevision = 0;
  let ambientLevel = 'full';
  let sunShadows = true;

  const camera = () => (mode === 'perspective' ? perspective : orthographic);

  function frame() {
    visualRevision++;
    const width = viewport.clientWidth || 1;
    const height = viewport.clientHeight || 1;
    renderer.setSize(width, height, false);
    resolution.wake();
    const aspect = width / height;
    const half = zoom / 2;
    // En pantallas estrechas se conserva el ancho visible para no recortar el entorno.
    const vertical = half * Math.max(1, 0.9 / aspect);
    orthographic.left = -vertical * aspect;
    orthographic.right = vertical * aspect;
    orthographic.top = vertical;
    orthographic.bottom = -vertical;
    orthographic.updateProjectionMatrix();
    perspective.aspect = aspect;
    perspective.updateProjectionMatrix();
    aim();
  }

  function aim() {
    const direction = { top: [0, 1, 0.001], isometric: [1, 1, 1], perspective: [0.35, 0.75, 1] }[mode];
    const distance = mode === 'perspective' ? zoom * 1.5 : ISOMETRIC_DISTANCE;
    const offset = new THREE.Vector3(...direction).normalize().multiplyScalar(distance).applyAxisAngle(UP, yaw);
    camera().position.copy(focus).add(offset);
    camera().lookAt(focus);
  }

  function clearParticles() {
    for (const item of particles) {
      item.points.removeFromParent();
      item.points.geometry.dispose();
      item.points.material.dispose();
    }
    particles = [];
  }

  function environment() {
    const lighting = { ...LIGHTING[map.lighting.time ?? 'night'], ...map.lighting, ...presentation?.lighting };
    scene.background = new THREE.Color(lighting.sky);
    ambient.color.set(lighting.ambient);
    ambient.groundColor.set(lighting.groundColor ?? '#2a2020');
    ambient.intensity = lighting.ambientIntensity;
    sun.color.set(lighting.sun);
    sun.intensity = lighting.sunIntensity;
    sun.position.set(...(lighting.sunPosition ?? [6, 14, 8]));
    sunShadows = lighting.sunShadows ?? true;
    const reach = Math.max(map.size.width, map.size.depth) / 2 + 2;
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, far: 60 });
    sun.shadow.camera.updateProjectionMatrix();
    // La cámara isométrica está a 40 unidades: la niebla se mide desde ella.
    const fog = fogSettings(map.atmosphere, presentation?.atmosphere, lighting.sky, level);
    scene.fog = fog ? new THREE.Fog(...fog) : null;
    updateCosmetics();
  }

  function updateCosmetics() {
    ambientLevel = presentationFor && resolution.economy && level === 'full' ? 'reduced' : level;
    sun.castShadow = sunShadows && !(presentationFor && resolution.economy);
    clearParticles();
    for (const kind of (map?.atmosphere.effects ?? []).filter(name => PARTICLES[name])) {
      const system = createParticles(kind, map.size, ambientLevel);
      if (!system.count) continue;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(system.positions, 3));
      const points = new THREE.Points(geometry, new THREE.PointsMaterial({
        color: system.style.color, size: system.style.size * renderer.getPixelRatio(), sizeAttenuation: false, map: dot,
        transparent: true, opacity: system.style.opacity, depthWrite: false
      }));
      points.frustumCulled = false;
      scene.add(points);
      particles.push({ system, points });
    }
  }

  const observer = new ResizeObserver(frame);
  observer.observe(viewport);

  return {
    scene, renderer, focus,
    get camera() { return camera(); },
    get built() { return built; },
    get visualRevision() { return visualRevision; },
    get mode() { return mode; },
    setMode(next) { mode = next; frame(); },
    setZoom(next) { zoom = Math.max(4, Math.min(40, next)); frame(); },
    get zoom() { return zoom; },
    setYaw(next) { yaw = next % (Math.PI * 2); visualRevision++; },
    get yaw() { return yaw; },
    setEffects(next) { level = next; if (map) environment(); visualRevision++; },
    // Solo existe un mapa en memoria; la petición más reciente gana.
    async show(nextMap) {
      const request = ++revision;
      const art = presentationFor?.(nextMap);
      const next = await buildMap(nextMap, { presentation: art, batchProps: Boolean(presentationFor) });
      if (request !== revision) {
        next.dispose();
        return false;
      }
      built?.dispose();
      built = next;
      map = nextMap;
      presentation = art;
      scene.add(built.root);
      environment();
      frame();
      return true;
    },
    clear() {
      built?.dispose();
      built = null;
      presentation = null;
      map = null;
      clearParticles();
      visualRevision++;
    },
    animateAmbient(actors, camera, dt) {
      if (!actors.length) return;
      frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const actor of actors) {
        actorBounds.center.copy(actor.root.position);
        if (frustum.intersectsSphere(actorBounds)) actor.update(dt);
      }
    },
    render(dt, beforeDraw, { frameCost, cameraOffsetX = 0 } = {}) {
      const economy = resolution.economy;
      if (resolution.sample(performance.now(), frameCost)) {
        renderer.setPixelRatio(resolution.ratio);
        frame();
      }
      if (presentationFor && economy !== resolution.economy) updateCosmetics();
      resolution.paint(aim, () => {
        const activeCamera = camera();
        const baseX = activeCamera.position.x;
        activeCamera.position.x += cameraOffsetX;
        try {
          if (beforeDraw) {
            activeCamera.updateMatrixWorld();
            beforeDraw(activeCamera);
          }
          for (const { system, points } of particles) {
            system.update(dt);
            points.geometry.attributes.position.needsUpdate = true;
          }
          presentation?.update?.(dt, ambientLevel, activeCamera);
          renderer.render(scene, activeCamera);
        } finally {
          if (cameraOffsetX) {
            activeCamera.position.x = baseX;
            activeCamera.updateMatrixWorld();
          }
        }
      });
    },
    dispose() {
      revision++;
      observer.disconnect();
      clearParticles();
      built?.dispose();
      dot.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    }
  };
}
