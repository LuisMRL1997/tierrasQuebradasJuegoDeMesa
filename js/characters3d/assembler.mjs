import { expressionAt, prepareExpression } from "./facial-motion.mjs";
import { fitGeometry } from "./tailoring.mjs";
import { Bone, CanvasTexture, Group, Object3D, RepeatWrapping, Skeleton, SkeletonHelper, SRGBColorSpace } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { builds, components, skeletonFamilies } from "./catalog.mjs";
import { armorSlots, isOffhandCompatible, materialFinishes, offhands, weapons } from "./equipment-catalog.mjs";
import { createEquipmentCanvases, createEquipmentTextureCache, equipmentSurface } from "./equipment-textures.mjs";
import { equipmentOffset, handMount, handVisibility, heldGrip } from "./hand-grip.mjs";
import { normalizeCharacterConfig } from "./schema.mjs";

const equipment = { weapon: weapons, offhand: offhands, ...armorSlots };
const componentsBySlot = { ...components, ...equipment };
const finishFields = { weapon: "weaponFinish", weaponLeft: "weaponFinish", offhand: "offhandFinish" };
const equipmentTextures = createEquipmentTextureCache(style => {
  const canvases = createEquipmentCanvases(style, () => document.createElement("canvas"));
  return Object.fromEntries(Object.entries(canvases).map(([channel, canvas]) => {
    const texture = new CanvasTexture(canvas);
    texture.flipY = false;
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.anisotropy = 4;
    if (channel === "color") texture.colorSpace = SRGBColorSpace;
    return [channel, texture];
  }));
});

// Se conserva la misma pieza entre montajes para no volver a cargarla.
const leftWeapons = new Map();
function leftHanded(id) {
  if (!leftWeapons.has(id)) leftWeapons.set(id, Object.freeze({ ...weapons[id], socket: "socket_hand_l" }));
  return leftWeapons.get(id);
}

function finishField(slot) {
  return finishFields[slot] ?? (Object.hasOwn(armorSlots, slot) ? "armorFinish" : undefined);
}

function styleFields(slot, component) {
  const fields = new Set(Object.values(component.materials));
  if (finishField(slot)) fields.add(finishField(slot));
  return fields;
}

function makeRig(source, jointNames) {
  const bones = new Map();
  const sockets = new Map();
  function copy(node) {
    const socket = node.name.startsWith("socket_");
    const joint = socket ? new Object3D() : new Bone();
    joint.name = node.name;
    joint.position.copy(node.position);
    if (node.name === "socket_hand_l" || node.name === "socket_hand_r") {
      joint.position.fromArray(handMount(node.name.at(-1)));
    }
    joint.quaternion.copy(node.quaternion);
    joint.scale.copy(node.scale);
    (socket ? sockets : bones).set(node.name, joint);
    for (const child of node.children) joint.add(copy(child));
    return joint;
  }

  const root = copy(source);
  root.updateMatrixWorld(true);
  return { root, sockets, skeleton: new Skeleton(jointNames.map(name => bones.get(name))) };
}

function partMaterials(component, config, finish, textures) {
  const materials = new Map();
  function clone(material) {
    if (!materials.has(material)) {
      const copy = material.clone();
      const field = component.materials[material.name];
      if (field) {
        copy.color.set(config[field]);
        if (finish) {
          copy.roughness = finish.roughness;
          copy.metalness = finish.metalness;
        }
      }
      if (textures) {
        const style = equipmentSurface(component, material.name);
        const maps = textures.get(style);
        copy.map = maps.color;
        copy.bumpMap = maps.bump;
        copy.bumpScale = style === "scales" ? 0.012 : 0.005;
        copy.roughnessMap = maps.roughness;
        if (["wood", "wrap", "weave", "plaid", "lightning", "chevron", "leather", "scales"].includes(style)) {
          copy.metalness = 0;
          copy.roughness = Math.max(0.62, copy.roughness);
        }
        if (style === "runes" && field) {
          copy.emissive.copy(copy.color);
          copy.emissiveIntensity = 0.14;
          copy.emissiveMap = maps.color;
        }
      }
      materials.set(material, copy);
    }
    return materials.get(material);
  }

  return {
    forMesh: material => Array.isArray(material) ? material.map(clone) : clone(material),
    dispose: () => materials.forEach(material => material.dispose()),
  };
}

function copyPart(source, skeleton, component, config, finish, fit, textures) {
  const geometries = new Set();
  function dispose() {
    for (const geometry of geometries) geometry.dispose();
    materials.dispose();
  }
  const group = new Group();
  group.name = component.id;
  const materials = partMaterials(component, config, finish, textures);
  const meshesByPart = new Map();
  try {
    for (const node of source.children) {
      const part = new Group();
      part.name = node.name;
      node.traverse(mesh => {
        if (!mesh.isSkinnedMesh) return;
        const expected = mesh.skeleton.bones;
        if (expected.length !== skeleton.bones.length ||
            expected.some((bone, index) => bone.name !== skeleton.bones[index].name)) {
          throw new Error("La pieza no coincide con el esqueleto humanoide.");
        }
        const copy = mesh.clone(false);
        if (fit) {
          copy.geometry = fitGeometry(mesh.geometry, config.body, skeleton.bones);
          if (copy.geometry !== mesh.geometry) geometries.add(copy.geometry);
        }
        copy.material = materials.forMesh(mesh.material);
        copy.bind(skeleton, mesh.bindMatrix);
        copy.castShadow = true;
        copy.receiveShadow = true;
        copy.frustumCulled = false;
        part.add(copy);
      });
      if (part.children.length) {
        meshesByPart.set(part, part.children.length);
        group.add(part);
      }
    }
  } catch (error) {
    dispose();
    throw error;
  }
  let expressions;
  function setExpressionTime(time) {
    if (!expressions) {
      expressions = [];
      for (const part of meshesByPart.keys()) {
        const eyes = part.name === "body_eyes";
        for (const mesh of part.children) {
          if (!eyes && !(part.name === "body_head" && mesh.material.name === "lip")) continue;
          geometries.add(prepareExpression(mesh,eyes));
          expressions.push(mesh);
        }
      }
    }
    const weights = expressionAt(time);
    for (const mesh of expressions) mesh.morphTargetInfluences.splice(0,3,...weights);
  }
  return { group, meshesByPart, dispose, setExpressionTime };
}

function copyRigidPart(source, component, config, finish, textures) {
  const group = source.clone(true);
  group.name = component.id;
  group.position.fromArray(equipmentOffset(component.id));
  const materials = partMaterials(component, config, finish, textures);
  let meshes = 0;
  group.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.material = materials.forMesh(mesh.material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    meshes++;
  });
  return { group, meshesByPart: new Map([[group, meshes]]), dispose: materials.dispose };
}

export async function createCharacterAssembler({
  loader = new GLTFLoader(), baseUrl = new URL("../../", import.meta.url),
} = {}) {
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
  const { root, sockets, skeleton } = makeRig(rig.scene.getObjectByName("root"), jointNames);
  const model = new Group();
  model.name = "humanoid";
  const wardrobe = new Group();
  model.add(root, wardrobe);
  const helper = new SkeletonHelper(root);
  helper.visible = false;
  helper.material.depthTest = false;
  helper.renderOrder = 2;
  let revision = 0;
  let parts = new Map();
  let current;
  let draft;
  let expressionTime;
  let textures;
  const hidden = new Set();

  // Los anillos del cuerpo refinado se generan de abajo arriba en pose
  // de enlace. Cada malla ajustada tiene geometría propia, fuera de caché.
  function fitHem(part, chest, coveredSlots) {
    const arm = part.name.startsWith("body_upper_arm_");
    if (!arm && !part.name.startsWith("body_thigh_")) return;
    const crop = arm
      ? chest?.shortSleeves || (!coveredSlots.has("shirt") && !hidden.has("shirt") &&
        ["short_sleeve","tunic"].includes(current.shirt))
      : !hidden.has("pants") && current.pants === "shorts";
    const limit = arm ? 1.23 : .68;
    for (const {geometry} of part.children) {
      const index = geometry.index;
      const position = geometry.attributes.position;
      let count = 0;
      if (crop && index) {
        while (count < index.count && position.getY(index.getX(count)) <= limit &&
          position.getY(index.getX(count+1)) <= limit && position.getY(index.getX(count+2)) <= limit) count += 3;
      }
      geometry.setDrawRange(0,crop && index ? count : Infinity);
    }
  }

  function updateVisibility() {
    const offhandSuppressed = !isOffhandCompatible(current.weapon, current.offhand);
    const covered = new Set();
    const coveredSlots = new Set([...parts].flatMap(([slot, { component }]) =>
      !hidden.has(slot) && component.coversSlot ? [component.coversSlot] : []));
    const visible = slot => !hidden.has(slot) && !coveredSlots.has(slot) && (slot !== "offhand" || !offhandSuppressed);
    const poses = new Map();
    for (const [slot, { component }] of parts) {
      const grip = visible(slot) && heldGrip(component);
      if (grip) poses.set(grip.side, grip.pose);
    }
    const chest = hidden.has("armorChest") ? undefined : parts.get("armorChest")?.component;
    for (const [slot, { component }] of parts) {
      if (hidden.has(slot) || coveredSlots.has(slot)) continue;
      for (const part of component.hidesBodyParts ?? []) covered.add(part);
    }
    let meshes = 0;
    let totalMeshes = 0;
    for (const [slot, { group, meshesByPart }] of parts) {
      group.visible = visible(slot);
      for (const [part, count] of meshesByPart) {
        if (slot === "body") fitHem(part, chest, coveredSlots);
        if (part !== group) part.visible = handVisibility(part.name, covered, poses);
        if (group.visible && part.visible) meshes += count;
        totalMeshes += count;
      }
    }
    return { config: current, bones: skeleton.bones.length, meshes, totalMeshes, offhandSuppressed };
  }

  async function assemble(config) {
    const request = ++revision;
    draft = config;
    const chosen = Object.entries(componentsBySlot).flatMap(([slot, group]) =>
      config[slot] === "none" ? [] : [[slot, group[config[slot]]]]);
    if (config.dualWield && config.weapon !== "none") chosen.push(["weaponLeft", leftHanded(config.weapon)]);
    const tailored = slot => !["hair", "beard"].includes(slot);
    const changed = chosen.filter(([slot, component]) =>
      parts.get(slot)?.component !== component ||
      (tailored(slot) && !component.socket && config.body !== current.body) ||
      [...styleFields(slot, component)].some(field => config[field] !== current[field]));
    const next = new Map(parts);
    const created = [];

    try {
      const sources = await Promise.all(changed.map(([, component]) => load(component.asset)));
      if (request !== revision) return null;
      for (const [[slot, component], source] of changed.map((entry, index) => [entry, sources[index]])) {
        const finish = materialFinishes[config[finishField(slot)]];
        const maps = finish && typeof document !== "undefined" ? (textures ??= equipmentTextures.acquire()) : undefined;
        const parent = component.socket ? sockets.get(component.socket) : wardrobe;
        if (!parent) throw new Error(`No existe el anclaje ${component.socket}.`);
        const part = component.socket ? copyRigidPart(source.scene, component, config, finish, maps)
          : copyPart(source.scene, skeleton, component, config, finish, tailored(slot), maps);
        created.push({ ...part, parent });
        if (slot === "body" && expressionTime !== undefined) part.setExpressionTime(expressionTime);
        next.set(slot, { ...part, component });
      }
    } catch (error) {
      created.forEach(part => part.dispose());
      if (request !== revision) return null;
      draft = current;
      throw error;
    }

    for (const [slot, part] of parts) {
      if (config[slot] !== "none" && next.get(slot) === part) continue;
      part.group.removeFromParent();
      part.dispose();
      if (config[slot] === "none") next.delete(slot);
    }
    for (const { group, parent } of created) parent.add(group);
    parts = next;
    current = Object.freeze(config);
    model.scale.fromArray(builds[config.build].scale);
    return updateVisibility();
  }

  async function apply(input) {
    let config;
    try {
      config = normalizeCharacterConfig(input);
    } catch (error) {
      revision++;
      draft = current;
      throw error;
    }
    return assemble(config);
  }

  function checkEquipmentSlot(slot) {
    if (!Object.hasOwn(equipment, slot)) throw new TypeError(`Ranura de equipamiento no válida: ${slot}.`);
  }

  async function equip(slot, itemId, options = {}) {
    checkEquipmentSlot(slot);
    if (!draft) throw new Error("Aplica una ficha antes de cambiar el equipamiento.");
    const pieces = equipment[slot];
    const allowed = styleFields(slot, Object.hasOwn(pieces, itemId) ? pieces[itemId] : Object.values(pieces)[0]);
    for (const key of Object.keys(options)) {
      if (!allowed.has(key)) throw new TypeError(`Opción de equipamiento no válida: ${key}.`);
    }
    return apply({ ...draft, ...options, [slot]: itemId });
  }

  function unequip(slot) {
    return equip(slot, "none");
  }

  function setEquipmentVisible(slot, visible) {
    checkEquipmentSlot(slot);
    if (typeof visible !== "boolean") throw new TypeError("La visibilidad debe ser verdadera o falsa.");
    if (visible) hidden.delete(slot);
    else hidden.add(slot);
    return current ? updateVisibility() : null;
  }

  return {
    model, skeleton, sockets, getSocket: name => sockets.get(name), helper,
    animations: rig.animations, apply, equip, unequip, setEquipmentVisible,
    setExpressionTime(time) {
      expressionTime = time;
      parts.get("body")?.setExpressionTime(time);
    },
    dispose() {
      revision++;
      for (const part of parts.values()) part.dispose();
      textures?.release();
      helper.dispose();
      skeleton.dispose();
    },
  };
}
