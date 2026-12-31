// Vista en miniatura de un recurso o de un prefab, con su propio lienzo.
import * as THREE from 'three';
import { buildMap } from './builder.mjs';
import { validateMap } from './schema.mjs';

export function createPreview(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(220, 140);
  renderer.domElement.setAttribute('aria-label', 'Previsualización del recurso');
  container.append(renderer.domElement);
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight('#ffffff', 2);
  sun.position.set(3, 6, 4);
  scene.add(new THREE.HemisphereLight('#ffffff', '#40342c', 1.6), sun);
  const camera = new THREE.PerspectiveCamera(35, 220 / 140, 0.1, 500);
  let built = null;
  let revision = 0;

  return {
    async show({ objects, materials = {}, models = {} }) {
      const request = ++revision;
      const map = validateMap({
        version: 1, id: 'vista', name: 'Vista', size: { width: 100, depth: 100 }, materials, models,
        objects: objects.map((object, index) => ({ ...object, id: `vista-${index}`, x: object.x ?? 0, z: object.z ?? 0 })),
        spawns: [{ id: 'a', x: 0, z: 0 }]
      });
      const next = await buildMap(map, { floor: false });
      if (request !== revision) {
        next.dispose();
        return;
      }
      built?.dispose();
      built = next;
      scene.add(built.root);
      const bounds = new THREE.Box3();
      for (const group of built.objects) bounds.expandByObject(group);
      const centre = bounds.getCenter(new THREE.Vector3());
      const radius = Math.max(0.4, bounds.getSize(new THREE.Vector3()).length() / 2);
      camera.position.set(1, 0.8, 1.2).normalize().multiplyScalar(radius * 3.4).add(centre);
      camera.lookAt(centre);
      renderer.render(scene, camera);
    }
  };
}
