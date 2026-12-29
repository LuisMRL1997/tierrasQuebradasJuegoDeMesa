// Un solo sujeto para los visores: criaturas animales o fichas de monstruos y construcciones.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { listAnimations } from "../animations3d/catalog.mjs";
import { createThreeClip } from "../animations3d/clip-builder.mjs";
import { createCreatureAssembler } from "../creatures3d/assembler.mjs";
import { createMonsterAssembler } from "./assembler.mjs";

export async function createBestiaryAssembler({ loader = new GLTFLoader() } = {}) {
  const creature = await createCreatureAssembler({ loader });
  const monster = await createMonsterAssembler({ loader });
  const model = new THREE.Group();
  const helpers = new THREE.Group();
  let active = creature;
  let clips = creature.animations;
  let showSkeleton = false;
  let revision = 0;

  async function apply(config) {
    const request = ++revision;
    const next = config && Object.hasOwn(config, "base") ? monster : creature;
    const result = await next.apply(config);
    if (!result || request !== revision) return null;
    active.helper.visible = false;
    active = next;
    active.helper.visible = showSkeleton;
    model.clear();
    helpers.clear();
    model.add(active.model);
    helpers.add(active.helpers);
    const anatomy = result.anatomy ?? result.family;
    clips = listAnimations({ anatomy }).map(({ id }) => {
      const clip = createThreeClip(id, { THREE, existingClips: active.animations });
      return { id, clip };
    }).filter(item => item.clip).map(({ id, clip }) => {
      if (active === creature) return clip;
      const copy = clip.clone();
      copy.name = id;
      return copy;
    });
    return result;
  }

  return {
    model, helpers, apply,
    helper: {
      get visible() { return showSkeleton; },
      set visible(value) {
        showSkeleton = value;
        active.helper.visible = value;
      },
    },
    get root() { return active.root; },
    get animations() { return clips; },
    get sourceAnimations() { return active.animations; },
    getSocket: name => active.getSocket?.(name) ?? active.root.getObjectByName(name),
    dispose() {
      revision++;
      creature.dispose();
      monster.dispose();
    },
  };
}
