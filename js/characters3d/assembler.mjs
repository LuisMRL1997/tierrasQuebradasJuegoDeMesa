import { Bone, Group, Object3D, Skeleton, SkeletonHelper } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { builds, components, skeletonFamilies } from "./catalog.mjs";
import { armorSlots, isOffhandCompatible, materialFinishes, offhands, weapons } from "./equipment-catalog.mjs";
import { checkModelVariant, modelAsset } from "./model-variants.mjs";
import { normalizeCharacterConfig } from "./schema.mjs";

const equipment = { weapon: weapons, offhand: offhands, ...armorSlots };
const componentsBySlot = { ...components, ...equipment };
const finishFields = { weapon: "weaponFinish", weaponLeft: "weaponFinish", offhand: "offhandFinish" };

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

function partMaterials(component, config, finish) {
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
      materials.set(material, copy);
    }
    return materials.get(material);
  }

  return {
    forMesh: material => Array.isArray(material) ? material.map(clone) : clone(material),
    dispose: () => materials.forEach(material => material.dispose()),
  };
}

function copyPart(source, skeleton, component, config, finish) {
  const group = new Group();
  group.name = component.id;
  const materials = partMaterials(component, config, finish);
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
    materials.dispose();
    throw error;
  }
  return { group, meshesByPart, dispose: materials.dispose };
}

function copyRigidPart(source, component, config, finish) {
  const group = source.clone(true);
  group.name = component.id;
  const materials = partMaterials(component, config, finish);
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
  loader = new GLTFLoader(), baseUrl = new URL("../../", import.meta.url), variant = "refined",
} = {}) {
  let activeVariant = checkModelVariant(variant);
  let wantedVariant = activeVariant;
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
  const hidden = new Set();

  function updateVisibility() {
    const offhandSuppressed = !isOffhandCompatible(current.weapon, current.offhand);
    const covered = new Set();
    for (const [slot, { component }] of parts) {
      if (!hidden.has(slot)) {
        for (const part of component.hidesBodyParts ?? []) covered.add(part);
      }
    }
    let meshes = 0;
    let totalMeshes = 0;
    for (const [slot, { group, meshesByPart }] of parts) {
      group.visible = !hidden.has(slot) && (slot !== "offhand" || !offhandSuppressed);
      for (const [part, count] of meshesByPart) {
        if (part !== group) part.visible = slot !== "body" || !covered.has(part.name);
        if (group.visible && part.visible) meshes += count;
        totalMeshes += count;
      }
    }
    return { config: current, bones: skeleton.bones.length, meshes, totalMeshes, offhandSuppressed };
  }

  async function assemble(config) {
    const request = ++revision;
    const variant = wantedVariant;
    draft = config;
    const chosen = Object.entries(componentsBySlot).flatMap(([slot, group]) =>
      config[slot] === "none" ? [] : [[slot, group[config[slot]]]]);
    if (config.dualWield && config.weapon !== "none") chosen.push(["weaponLeft", leftHanded(config.weapon)]);
    const selected = chosen
      .map(([slot, component]) => [slot, component, modelAsset(component.asset, variant)]);
    const changed = selected.filter(([slot, component, asset]) =>
      parts.get(slot)?.component !== component ||
      parts.get(slot).asset !== asset ||
      [...styleFields(slot, component)].some(field => config[field] !== current[field]));
    const next = new Map(parts);
    const created = [];

    try {
      const sources = await Promise.all(changed.map(([, , asset]) => load(asset)));
      if (request !== revision) return null;
      for (const [[slot, component, asset], source] of changed.map((entry, index) => [entry, sources[index]])) {
        const finish = materialFinishes[config[finishField(slot)]];
        const parent = component.socket ? sockets.get(component.socket) : wardrobe;
        if (!parent) throw new Error(`No existe el anclaje ${component.socket}.`);
        const part = component.socket ? copyRigidPart(source.scene, component, config, finish)
          : copyPart(source.scene, skeleton, component, config, finish);
        created.push({ ...part, parent });
        next.set(slot, { ...part, component, asset });
      }
    } catch (error) {
      created.forEach(part => part.dispose());
      if (request !== revision) return null;
      draft = current;
      wantedVariant = activeVariant;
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
    activeVariant = variant;
    current = Object.freeze(config);
    model.scale.fromArray(builds[config.build].scale);
    return updateVisibility();
  }

  async function apply(input, { variant = wantedVariant } = {}) {
    let config;
    try {
      config = normalizeCharacterConfig(input);
      wantedVariant = checkModelVariant(variant);
    } catch (error) {
      revision++;
      draft = current;
      wantedVariant = activeVariant;
      throw error;
    }
    return assemble(config);
  }

  async function setVariant(variant) {
    wantedVariant = checkModelVariant(variant);
    if (draft) return assemble(draft);
    activeVariant = wantedVariant;
    return null;
  }

  function checkEquipmentSlot(slot) {
    if (!Object.hasOwn(equipment, slot)) throw new TypeError(`Ranura de equipamiento no válida: ${slot}.`);
  }

  async function equip(slot, itemId, options = {}) {
    checkEquipmentSlot(slot);
    if (!draft) throw new Error("Aplica una ficha antes de cambiar el equipamiento.");
    const allowed = styleFields(slot, Object.values(equipment[slot])[0]);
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
    setVariant, getVariant: () => activeVariant,
    dispose() {
      revision++;
      for (const part of parts.values()) part.dispose();
      helper.dispose();
      skeleton.dispose();
    },
  };
}
