// Convierte un mapa validado en objetos Three.js. Comparte geometrías y materiales y los libera juntos.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { lightOf } from './catalog/index.mjs';
import { groundCells, objectBox, terrainAt } from './collision.mjs';
import { materials } from './materials.mjs';
import { batchStaticProps } from './static-props.mjs';

const TERRAIN_MATERIALS = {
  wood: 'darkWood', stone: 'darkStone', cobble: 'cobble', pavement: 'pavement',
  dirt: 'dirt', sand: 'sand', grass: 'grass', water: 'water'
};
const MAX_LIGHTS = 14;

export async function buildMap(map, {
  loader = new GLTFLoader(), floor = true, presentation, batchProps = false, pickable
} = {}) {
  const root = new THREE.Group();
  const geometries = new Map();
  const cache = new Map();
  const owned = [];
  const objects = [];
  const occluders = [];
  const lights = [];
  const staticProps = [];

  function geometry(shape) {
    if (!geometries.has(shape)) {
      const built = {
        box: () => new THREE.BoxGeometry(1, 1, 1),
        cylinder: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
        cone: () => new THREE.ConeGeometry(0.5, 1, 8),
        rock: () => new THREE.IcosahedronGeometry(0.5, 0)
      }[shape]();
      geometries.set(shape, built);
    }
    return geometries.get(shape);
  }

  // «finish» nombra un material propio del mapa: cambia la apariencia, nunca la colisión.
  function material(slot, tint, faded = false, finish) {
    const key = `${slot}:${tint ?? ''}:${faded}:${finish ?? ''}`;
    if (!cache.has(key)) {
      const custom = finish ? map.materials[finish] : null;
      const { color, opacity = 1, emissive, roughness, metalness } = custom
        ? { ...materials[custom.base], ...custom } : materials[slot];
      const clear = faded ? 0.18 : opacity;
      cache.set(key, new THREE.MeshStandardMaterial({
        color: tint ?? color, roughness, metalness, flatShading: true,
        emissive: emissive ?? '#000000', transparent: clear < 1, opacity: clear, depthWrite: clear >= 1
      }));
    }
    return cache.get(key);
  }

  function ground() {
    const tiles = new Map();
    // Casillas instanciadas por tipo de terreno.
    for (const cell of groundCells(map)) {
      if (!tiles.has(cell.type)) tiles.set(cell.type, []);
      tiles.get(cell.type).push(cell);
    }
    const matrix = new THREE.Matrix4();
    for (const [type, list] of tiles) {
      const mesh = new THREE.InstancedMesh(geometry('box'), material(TERRAIN_MATERIALS[type]), list.length);
      list.forEach(({ x, z, elevation, width, depth }, index) => {
        const height = elevation + (type === 'water' ? 0.12 : 0.2);
        matrix.compose(new THREE.Vector3(x, elevation - height / 2 - (type === 'water' ? 0.08 : 0), z),
          new THREE.Quaternion(), new THREE.Vector3(width * 0.985, height, depth * 0.985));
        mesh.setMatrixAt(index, matrix);
      });
      mesh.receiveShadow = true;
      mesh.userData.terrain = type;
      owned.push(mesh);
      root.add(mesh);
    }
  }

  function procedural(group, entry, object) {
    const scale = object.scale ?? 1;
    for (const part of entry.parts(object.size ?? entry.size, object.options)) {
      const tint = object.colors?.[part.material];
      const finish = object.finishes?.[part.material];
      const mesh = new THREE.Mesh(geometry(part.shape), material(part.material, tint, false, finish));
      mesh.scale.set(...part.size);
      mesh.position.set(...part.at);
      mesh.rotation.set(part.tilt ?? 0, part.turn ?? 0, part.roll ?? 0);
      mesh.userData.solidMaterial = mesh.material;
      mesh.userData.fadedMaterial = material(part.material, tint, true, finish);
      mesh.castShadow = part.material !== 'water';
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    group.scale.setScalar(scale);
  }

  const assets = new Map();
  async function external(group, entry, object) {
    if (!assets.has(entry.url)) assets.set(entry.url, loader.loadAsync(entry.url));
    const asset = await assets.get(entry.url);
    const model = asset.scene.clone(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const natural = bounds.getSize(new THREE.Vector3());
    const [w, h, d] = object.size ?? entry.size;
    model.scale.set(w / (natural.x || 1), h / (natural.y || 1), d / (natural.z || 1));
    model.position.y = -bounds.min.y * model.scale.y;
    group.add(model);
    group.scale.setScalar(object.scale ?? 1);
  }

  async function place(object, index) {
    const { entry, size } = objectBox(map, object);
    const group = new THREE.Group();
    group.position.set(object.x, (object.y ?? 0) + terrainAt(map, object.x, object.z).elevation, object.z);
    group.rotation.y = (object.rotation ?? 0) * Math.PI / 180;
    group.userData.ref = { key: 'objects', index };
    if (entry.url) await external(group, entry, object);
    else procedural(group, entry, object);
    root.add(group);
    objects[index] = group;
    const glow = lightOf(entry, object.options);
    if (glow && object.light !== false && lights.length < MAX_LIGHTS) {
      const light = new THREE.PointLight(glow.color, glow.intensity, glow.distance, 1.6);
      light.position.set(object.x, group.position.y + glow.height * (size[1] / entry.size[1]), object.z);
      lights.push(light);
      root.add(light);
      group.userData.light = light;
    }
    const occludes = object.occludes ?? entry.occludes;
    if (occludes) group.updateMatrixWorld(true);
    const bounds = occludes ? new THREE.Box3().setFromObject(group) : null;
    const extraOccluder = presentation?.decorate(object, group);
    if (bounds) {
      if (extraOccluder) bounds.expandByObject(extraOccluder);
      occluders.push({ group, min: bounds.min.toArray(), max: bounds.max.toArray(), faded: false });
    }
    if (batchProps && !entry.url && !occludes && !pickable?.has(index)) staticProps[index] = group;
  }

  function dispose() {
    root.removeFromParent();
    presentation?.dispose();
    for (const mesh of owned) mesh.dispose();
    for (const item of geometries.values()) item.dispose();
    for (const item of cache.values()) item.dispose();
    for (const light of lights) light.dispose();
    for (const request of assets.values()) {
      request.then(asset => asset.scene.traverse(node => {
        node.geometry?.dispose();
        for (const item of [node.material].flat().filter(Boolean)) {
          for (const value of Object.values(item)) if (value?.isTexture) value.dispose();
          item.dispose();
        }
      }), () => {});
    }
  }

  try {
    if (floor) {
      if (presentation) presentation.ground(root, groundCells(map));
      else ground();
    }
    await Promise.all(map.objects.map(place));
    presentation?.dress(root);
    if (batchProps) batchStaticProps(root, staticProps, mesh => owned.push(mesh));
  } catch (error) {
    dispose();
    throw error;
  }

  return {
    root, objects, occluders,
    fade(occluder, faded) {
      if (occluder.faded === faded) return;
      occluder.faded = faded;
      occluder.group.traverse(mesh => {
        if (mesh.userData.solidMaterial) {
          mesh.material = faded ? mesh.userData.fadedMaterial : mesh.userData.solidMaterial;
          mesh.castShadow = !faded;
        }
      });
    },
    dispose
  };
}
