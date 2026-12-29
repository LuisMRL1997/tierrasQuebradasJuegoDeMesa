import { Bone, Group, Object3D, Skeleton, SkeletonHelper } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { builds, components, skeletonFamilies } from "./catalog.mjs";
import { normalizeCharacterConfig } from "./schema.mjs";

function makeRig(source, jointNames) {
  const bones = new Map();
  function copy(node) {
    const socket = node.name.startsWith("socket_");
    const joint = socket ? new Object3D() : new Bone();
    joint.name = node.name;
    joint.position.copy(node.position);
    joint.quaternion.copy(node.quaternion);
    joint.scale.copy(node.scale);
    if (!socket) bones.set(node.name, joint);
    for (const child of node.children) joint.add(copy(child));
    return joint;
  }

  const root = copy(source);
  root.updateMatrixWorld(true);
  return { root, skeleton: new Skeleton(jointNames.map(name => bones.get(name))) };
}

function copyPart(source, skeleton, component, config, covered) {
  const group = new Group();
  const materials = new Map();
  let visibleMeshes = 0;
  let totalMeshes = 0;
  function colorMaterial(material) {
    if (!materials.has(material)) {
      const copy = material.clone();
      const field = component.materials[material.name];
      if (field) copy.color.set(config[field]);
      materials.set(material, copy);
    }
    return materials.get(material);
  }

  for (const node of source.children) {
    const part = new Group();
    part.name = node.name;
    part.visible = !covered.has(node.name);
    node.traverse(mesh => {
      if (!mesh.isSkinnedMesh) return;
      const expected = mesh.skeleton.bones;
      if (expected.length !== skeleton.bones.length ||
          expected.some((bone, index) => bone.name !== skeleton.bones[index].name)) {
        throw new Error("La pieza no coincide con el esqueleto humanoide.");
      }
      const copy = mesh.clone(false);
      copy.material = Array.isArray(mesh.material) ? mesh.material.map(colorMaterial) : colorMaterial(mesh.material);
      copy.bind(skeleton, mesh.bindMatrix);
      copy.castShadow = true;
      copy.receiveShadow = true;
      copy.frustumCulled = false;
      part.add(copy);
      totalMeshes++;
      if (part.visible) visibleMeshes++;
    });
    if (part.children.length) group.add(part);
  }
  return { group, visibleMeshes, totalMeshes, dispose: () => materials.forEach(material => material.dispose()) };
}

export async function createCharacterAssembler({ loader = new GLTFLoader(), baseUrl = new URL("../../", import.meta.url) } = {}) {
  const cache = new Map();
  function load(path) {
    if (!cache.has(path)) {
      cache.set(path, loader.loadAsync(new URL(path, baseUrl).href).catch(cause => {
        cache.delete(path);
        throw new Error(`No se pudo cargar ${path}.`, { cause });
      }));
    }
    return cache.get(path);
  }

  const rig = await load(skeletonFamilies.humanoid.asset);
  const jointNames = rig.parser.json.nodes.map(node => node.name).filter(name => !name.startsWith("socket_"));
  const { root, skeleton } = makeRig(rig.scene.getObjectByName("root"), jointNames);
  const model = new Group();
  model.name = "humanoid";
  const wardrobe = new Group();
  model.add(root, wardrobe);
  const helper = new SkeletonHelper(root);
  helper.visible = false;
  helper.material.depthTest = false;
  helper.renderOrder = 2;
  let revision = 0;
  let parts = [];

  async function apply(input) {
    const config = normalizeCharacterConfig(input);
    const request = ++revision;
    const selected = Object.entries(components).flatMap(([category, group]) => (
      config[category] === "none" ? [] : [group[config[category]]]
    ));
    const covered = new Set(selected.flatMap(component => component.hidesBodyParts));
    const sources = await Promise.all(selected.map(component => load(component.asset)));
    if (request !== revision) return null;

    const next = [];
    try {
      sources.forEach((source, index) => next.push(copyPart(source.scene, skeleton, selected[index], config, covered)));
    } catch (error) {
      next.forEach(part => part.dispose());
      throw error;
    }

    wardrobe.clear();
    parts.forEach(part => part.dispose());
    parts = next;
    for (const part of parts) wardrobe.add(part.group);
    model.scale.fromArray(builds[config.build].scale);
    return {
      config,
      bones: skeleton.bones.length,
      meshes: parts.reduce((sum, part) => sum + part.visibleMeshes, 0),
      totalMeshes: parts.reduce((sum, part) => sum + part.totalMeshes, 0),
    };
  }

  return { model, skeleton, helper, animations: rig.animations, apply };
}
