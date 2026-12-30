import { Bone, Group, SkeletonHelper } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { createCharacterAssembler } from "../characters3d/assembler.mjs";
import { createCreatureAssembler } from "../creatures3d/assembler.mjs";
import "./clips.mjs";
import { nodeRigs, proportions } from "./catalog.mjs";
import { createPartAttachments } from "./part-attachments.mjs";
import { monsterAnatomy, normalizeMonsterConfig } from "./schema.mjs";

function copyAsBones(node) {
  const bone = new Bone();
  bone.name = node.name;
  bone.position.copy(node.position);
  for (const child of node.children) bone.add(copyAsBones(child));
  return bone;
}

function skeletonView(model) {
  const helper = new SkeletonHelper(model);
  helper.material.depthTest = false;
  helper.renderOrder = 2;
  return helper;
}

export async function createMonsterAssembler({ loader = new GLTFLoader() } = {}) {
  const model = new Group();
  model.name = "monster";
  const helpers = new Group();
  const parts = createPartAttachments({ loader });
  const bases = new Map();
  let active;
  let revision = 0;
  let showSkeleton = false;

  async function createNodeRig(kind) {
    const source = await parts.load(nodeRigs[kind].asset);
    const root = copyAsBones(source.scene.getObjectByName("root"));
    const inner = new Group();
    inner.add(root);
    const helper = skeletonView(inner);
    return {
      model: inner, root, animations: [], helper,
      find: name => root.getObjectByName(name),
      showSkeleton: value => { helper.visible = value; },
      dispose: () => helper.dispose(),
    };
  }

  async function createBase(kind) {
    if (kind === "humanoid") {
      const character = await createCharacterAssembler({ loader });
      const helper = skeletonView(character.model);
      return {
        model: character.model, root: character.model.getObjectByName("root"), character,
        animations: character.animations, helper,
        showSkeleton: value => { helper.visible = value; },
        find: name => character.getSocket(name) ?? character.skeleton.bones.find(bone => bone.name === name),
        dispose() {
          helper.dispose();
          character.dispose();
        },
      };
    }
    if (kind === "creature") {
      const creature = await createCreatureAssembler({ loader });
      return {
        model: creature.model, creature, helper: creature.helpers,
        showSkeleton: value => { creature.helper.visible = value; },
        get root() { return creature.root; },
        get animations() { return creature.animations; },
        find: name => creature.root.getObjectByName(name),
        dispose: () => creature.dispose(),
      };
    }
    return createNodeRig(kind);
  }

  function loadBase(kind) {
    if (!bases.has(kind)) {
      bases.set(kind, createBase(kind).catch(error => {
        bases.delete(kind);
        throw error;
      }));
    }
    return bases.get(kind);
  }

  function shape(base, config) {
    model.scale.set(config.size * config.width, config.size, config.size * config.width);
    // Cada apply de la criatura estrena materiales; multiplicar conserva la transparencia de sus efectos.
    const materials = new Set();
    base.creature?.model.traverse(mesh => {
      if (mesh.isMesh) for (const material of [mesh.material].flat()) materials.add(material);
    });
    for (const material of materials) {
      material.transparent ||= config.opacity < 1;
      material.opacity *= config.opacity;
    }
    if (!base.character) return;
    const scales = new Map();
    for (const [key, value] of Object.entries(config.proportions ?? {})) {
      for (const joint of proportions[key].joints) scales.set(joint, value);
    }
    for (const bone of base.character.skeleton.bones) bone.scale.setScalar(scales.get(bone.name) ?? 1);
    base.model.traverse(mesh => {
      if (!mesh.isMesh) return;
      mesh.visible = true;
      mesh.material.transparent = config.opacity < 1;
      mesh.material.opacity = config.opacity;
      mesh.material.needsUpdate = true;
    });
    base.model.getObjectByName(config.character.body)?.traverse(mesh => {
      if (mesh.isMesh) mesh.visible = !config.hideBody;
    });
  }

  async function apply(input) {
    const request = ++revision;
    const config = normalizeMonsterConfig(input);
    const [base, sources] = await Promise.all([loadBase(config.base), parts.fetchParts(config.parts)]);
    if (request !== revision) return null;
    if (base.character && !await base.character.apply(config.character)) return null;
    if (base.creature && !await base.creature.apply(config.creature)) return null;
    if (request !== revision) return null;

    if (active !== base) {
      model.clear();
      helpers.clear();
      model.add(base.model);
      helpers.add(base.helper);
      active = base;
    }
    parts.clear();
    shape(base, config);
    const attached = parts.attach(sources, base.find, config);
    base.showSkeleton(showSkeleton);
    return { config, anatomy: monsterAnatomy(config), attached, scale: model.scale.toArray() };
  }

  return {
    model, helpers, apply,
    helper: {
      get visible() { return showSkeleton; },
      set visible(value) {
        showSkeleton = value;
        active?.showSkeleton(value);
      },
    },
    get root() { return active?.root; },
    get animations() { return active?.animations ?? []; },
    getSocket: name => active?.find(name),
    dispose() {
      revision++;
      parts.clear();
      for (const pending of bases.values()) pending.then(base => base.dispose(), () => {});
    },
  };
}
