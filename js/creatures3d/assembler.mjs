import { Group, Skeleton, SkeletonHelper } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { builds, hydraHeadsAsset, partAsset, parts, rigCatalog, species } from "./catalog.mjs";
import { tintCreatureMaterial } from "./coat-material.mjs";
import { normalizeCreatureConfig } from "./schema.mjs";

function sameRig(candidate, skeleton) {
  return candidate.bones.length === skeleton.bones.length && candidate.bones.every((bone, index) =>
    bone.name === skeleton.bones[index].name && candidate.boneInverses[index].equals(skeleton.boneInverses[index]));
}

export async function createCreatureAssembler({ loader = new GLTFLoader(), family = "quadruped" } = {}) {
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

  const rigs = new Map();
  async function prepareRig(family) {
    const gltf = await load(rigCatalog[family].asset);
    const source = await gltf.parser.getDependency("skin", 0);
    const root = source.bones[0].clone();
    const skeleton = new Skeleton(source.bones.map(bone => root.getObjectByName(bone.name)), source.boneInverses);
    const helper = new SkeletonHelper(root);
    helper.visible = false;
    helper.material.depthTest = false;
    helper.renderOrder = 2;
    return { family, root, skeleton, helper, animations: gltf.animations };
  }
  function loadRig(family) {
    if (!rigs.has(family)) {
      rigs.set(family, prepareRig(family).catch(error => {
        rigs.delete(family);
        throw error;
      }));
    }
    return rigs.get(family);
  }

  let active = await loadRig(family);
  const model = new Group();
  const appearance = new Group();
  const helpers = new Group();
  model.add(active.root, appearance);
  helpers.add(active.helper);
  let activeMaterials = new Set();
  let revision = 0;

  async function apply(input) {
    const request = ++revision;
    const config = normalizeCreatureConfig(input);
    const body = species[config.species];
    const selected = [body.asset, ...Object.entries(parts).flatMap(([category, group]) => (
      config[category] === "none" ? [] : [partAsset(group[config[category]], body.family)]
    ))];
    const [rig, sources, heads] = await Promise.all([
      loadRig(body.family),
      Promise.all(selected.map(load)),
      config.headCount ? load(hydraHeadsAsset) : null,
    ]);
    if (request !== revision) return null;

    const next = new Group();
    const materials = new Map();
    function tint(source) {
      if (!materials.has(source)) materials.set(source, tintCreatureMaterial(source.clone(), config));
      return materials.get(source);
    }

    try {
      const groups = sources.map(source => source.scene);
      for (let i = 1; heads && i <= config.headCount; i++) {
        const group = heads.scene.getObjectByName(`hydra_chain_${i}`);
        if (!group) throw new Error(`Falta la cabeza ${i} de la hidra.`);
        groups.push(group);
      }
      for (const group of groups) {
        group.traverse(mesh => {
          if (!mesh.isSkinnedMesh) return;
          if (!sameRig(mesh.skeleton, rig.skeleton)) throw new Error("La pieza no coincide con el esqueleto de la familia.");
          const copy = mesh.clone(false);
          copy.material = Array.isArray(mesh.material) ? mesh.material.map(tint) : tint(mesh.material);
          copy.bind(rig.skeleton, mesh.bindMatrix);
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

    if (active !== rig) {
      model.remove(active.root);
      helpers.remove(active.helper);
      rig.helper.visible = active.helper.visible;
      model.add(rig.root);
      helpers.add(rig.helper);
      active = rig;
    }
    appearance.clear();
    for (const material of activeMaterials) material.dispose();
    activeMaterials = new Set(materials.values());
    appearance.add(next);
    model.scale.fromArray(body.scale.map((scale, axis) => scale * config.size * builds[config.build].scale[axis]));
    return { config, family: rig.family, bones: rig.skeleton.bones.length, meshes: next.children.length, scale: model.scale.toArray() };
  }

  return {
    model, helpers, apply,
    get root() { return active.root; },
    get skeleton() { return active.skeleton; },
    get helper() { return active.helper; },
    get animations() { return active.animations; },
    dispose() {
      revision++;
      for (const material of activeMaterials) material.dispose();
      for (const rig of rigs.values()) rig.then(({ skeleton, helper }) => {
        skeleton.dispose();
        helper.dispose();
      }, () => {});
    },
  };
}
