import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { armorSlots, offhands, weapons } from "../../js/characters3d/equipment-catalog.mjs";
import { armorMesh } from "./equipment-armor.mjs";
import { garmentArmorMeshes } from "./equipment-garments.mjs";
import { withEquipmentUV } from "./equipment-uv.mjs";
import { offhandMeshes } from "./equipment-offhands.mjs";
import { weaponMeshes } from "./equipment-weapons.mjs";
import { GltfWriter } from "./gltf-writer.mjs";
import { digitPoses } from "./humanoid-hands.mjs";
import { combineSurfaces } from "./mesh-builder.mjs";
import { writeHumanoidRig } from "./skeleton-humanoid.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const styles = {
  primary: { color: [0.22, 0.30, 0.34, 1], metallic: 0.46, roughness: 0.55 },
  accent: { color: [0.81, 0.40, 0.13, 1], metallic: 0.27, roughness: 0.46 },
  grip: { color: [0.055, 0.038, 0.028, 1], roughness: 0.86 },
  metal_dark: { color: [0.065, 0.081, 0.095, 1], metallic: 0.53, roughness: 0.57 },
  ember: { color: [0.94, 0.19, 0.037, 1], roughness: 0.69, emissive: [0.85, 0.18, 0.025] },
  armor_primary: { color: [0.18, 0.24, 0.28, 1], metallic: 0.36, roughness: 0.59 },
  armor_secondary: { color: [0.066, 0.079, 0.097, 1], metallic: 0.23, roughness: 0.74 },
  armor_accent: { color: [0.69, 0.35, 0.12, 1], metallic: 0.25, roughness: 0.52 },
};

function makeAsset(id, makeMesh, skinned = false, gloveDigits = false) {
  const writer = new GltfWriter("Tierras Quebradas · Equipamiento modular");
  const used = new Map();
  const materials = {};
  for (const [name, style] of Object.entries(styles)) {
    Object.defineProperty(materials, name, {
      get() {
        if (!used.has(name)) used.set(name, writer.addMaterial(name, style));
        return used.get(name);
      },
    });
  }
  const skin = skinned ? writeHumanoidRig(writer) : undefined;
  const parts = { [id]: makeMesh(materials) };
  if (gloveDigits) {
    const material = id === "gloves_cocodrilo" ? materials.armor_primary : materials.armor_secondary;
    for (const side of ["l", "r"]) Object.assign(parts, digitPoses(`armor_hand_${side}`, material, side, false, .002));
  }
  for (const [name, surfaces] of Object.entries(parts)) {
    const primitives = name === id ? surfaces : combineSurfaces(surfaces);
    const mesh = writer.addMesh(name, primitives.map(part => withEquipmentUV(part, skinned)), { skinned });
    writer.addNode(name, { mesh, skin });
  }
  return writer.toBuffer();
}

export function buildEquipmentAssets() {
  const assets = new Map();
  for (const [catalog, meshes] of [[weapons, weaponMeshes], [offhands, offhandMeshes]]) {
    for (const { id, asset } of Object.values(catalog)) {
      assets.set(asset, makeAsset(id, meshes[id]));
    }
  }
  for (const [slot, pieces] of Object.entries(armorSlots)) {
    for (const { id, asset, tier } of Object.values(pieces)) {
      const geometry = garmentArmorMeshes[id] ?? (materials => armorMesh(slot, tier, materials));
      assets.set(asset, makeAsset(id, geometry, true, slot === "armorGloves" && tier !== "ligero"));
    }
  }
  return assets;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const assets = buildEquipmentAssets();
  for (const [name, bytes] of assets) {
    const path = resolve(root, name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes);
  }
  console.log(`Generados ${assets.size} archivos GLB en assets/characters3d/equipment/.`);
}
