import { finishes, monsterParts } from "./catalog.mjs";

const projectRoot = new URL("../../", import.meta.url);

export function createPartAttachments({ loader }) {
  const cache = new Map();
  function load(path) {
    if (!cache.has(path)) {
      cache.set(path, loader.loadAsync(new URL(path, projectRoot).href).catch(cause => {
        cache.delete(path);
        throw new Error(`No se pudo cargar ${path}.`, { cause });
      }));
    }
    return cache.get(path);
  }

  let attached = [];
  let materials = [];

  function clear() {
    for (const node of attached) node.removeFromParent();
    for (const material of materials) material.dispose();
    attached = [];
    materials = [];
  }

  const fetchParts = ids => Promise.all(ids.map(id => load(monsterParts[id].asset)));

  function attach(sources, findJoint, { palette, finish = "organic", opacity = 1 }) {
    clear();
    const tinted = new Map();
    const tint = source => {
      if (!tinted.has(source.name)) {
        const material = source.clone();
        const color = palette[material.name];
        if (color) material.color.set(color);
        if (material.name === "glow") {
          material.emissive.set(color);
          material.emissiveIntensity = 0.8;
        } else {
          material.roughness = finishes[finish].roughness;
          material.metalness = finishes[finish].metalness;
        }
        material.transparent = opacity < 1;
        material.opacity = opacity;
        material.flatShading = true;
        tinted.set(source.name, material);
        materials.push(material);
      }
      return tinted.get(source.name);
    };
    for (const source of sources) {
      for (const node of source.scene.children) {
        const joint = findJoint(node.name.slice("to_".length));
        // Una pieza solo aporta las articulaciones que existan en este rig.
        if (!joint) continue;
        const copy = node.clone(true);
        copy.traverse(mesh => {
          if (!mesh.isMesh) return;
          mesh.material = tint(mesh.material);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
        });
        joint.add(copy);
        attached.push(copy);
      }
    }
    return attached.length;
  }

  return { load, fetchParts, attach, clear };
}
