import { Group, SkeletonHelper } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { builds, parts, skeletonAsset, species } from "./catalog.mjs";
import { tintCreatureMaterial } from "./coat-material.mjs";
import { normalizeCreatureConfig } from "./schema.mjs";

function sameRig(candidate, skeleton) {
  return candidate.bones.length === skeleton.bones.length && candidate.bones.every((bone, index) =>
    bone.name === skeleton.bones[index].name && candidate.boneInverses[index].equals(skeleton.boneInverses[index]));
}

export async function createCreatureAssembler() {
  const loader = new GLTFLoader();
  const cache = new Map();
  function load(path) {
    if (!cache.has(path)) {
      cache.set(path, loader.loadAsync(new URL(`../../${path}`, import.meta.url).href).catch(cause => {
        cache.delete(path);
        throw new Error(`No se pudo cargar ${path}.`, { cause });
      }));
    }
    return cache.get(path);
  }

  const rig = await load(skeletonAsset);
  const skeleton = await rig.parser.getDependency("skin", 0);
  const root = skeleton.bones[0];
  const model = new Group();
  const appearance = new Group();
  model.add(root, appearance);
  const helper = new SkeletonHelper(root);
  helper.visible = false;
  helper.material.depthTest = false;
  helper.renderOrder = 2;
  let activeMaterials = new Set();
  let revision = 0;

  async function apply(input) {
    const request = ++revision;
    const config = normalizeCreatureConfig(input);
    const body = species[config.species];
    const selected = [body, ...Object.entries(parts).flatMap(([category, group]) => (
      config[category] === "none" ? [] : [group[config[category]]]
    ))];
    const sources = await Promise.all(selected.map(component => load(component.asset)));
    if (request !== revision) return null;

    const next = new Group();
    const materials = new Map();
    function tint(source) {
      if (!materials.has(source)) materials.set(source, tintCreatureMaterial(source.clone(), config));
      return materials.get(source);
    }

    try {
      for (const source of sources) {
        source.scene.traverse(mesh => {
          if (!mesh.isSkinnedMesh) return;
          if (!sameRig(mesh.skeleton, skeleton)) throw new Error("La pieza no coincide con el esqueleto cuadrúpedo.");
          const copy = mesh.clone(false);
          copy.material = Array.isArray(mesh.material) ? mesh.material.map(tint) : tint(mesh.material);
          copy.bind(skeleton, mesh.bindMatrix);
          copy.castShadow = true;
          copy.receiveShadow = true;
          copy.frustumCulled = false;
          next.add(copy);
        });
      }
    } catch (error) {
      for (const material of materials.values()) material.dispose();
      throw error;
    }

    appearance.clear();
    for (const material of activeMaterials) material.dispose();
    activeMaterials = new Set(materials.values());
    appearance.add(next);
    model.scale.fromArray(body.scale.map((scale, axis) => scale * config.size * builds[config.build].scale[axis]));
    return { config, bones: skeleton.bones.length, meshes: next.children.length, scale: model.scale.toArray() };
  }

  return { model, skeleton, helper, animations: rig.animations, apply };
}
