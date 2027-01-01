import { tintSurfaces } from "./humanoid-tones.mjs";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { components, skeletonFamilies } from "../../js/characters3d/catalog.mjs";
import { GltfWriter } from "./gltf-writer.mjs";
import { fullGloveDigits, garmentMeshes } from "./humanoid-garments.mjs";
import { hairMeshes } from "./humanoid-hair.mjs";
import { bodyMeshes } from "./humanoid-sculpt.mjs";
import { combineSurfaces } from "./mesh-builder.mjs";
import { writeHumanoidRig } from "./skeleton-humanoid.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const meshFactories = {
  body: (id, material) => bodyMeshes(id === "humanoid_female", material),
  ...Object.fromEntries(Object.entries({ ...garmentMeshes, ...hairMeshes }).map(([category, make]) => [
    category, (id, material) => ({ [id]: make(id === "leather" ? "boots_low" : id, material) }),
  ])),
};

const styles = {
  skin: { color: [0.57, 0.34, 0.22, 1] },
  lip: { color: [1, 1, 1, 1] },
  sclera: { color: [0.78, 0.73, 0.61, 1] },
  iris: { color: [0.12, 0.18, 0.10, 1] },
  pupil: { color: [0.014, 0.010, 0.008, 1] },
  hair: { color: [0.07, 0.038, 0.022, 1] },
  cloth: { color: [0.22, 0.32, 0.35, 1] },
  leather: { color: [0.13, 0.076, 0.040, 1], roughness: 0.72 },
  trim: { color: [0.29, 0.23, 0.12, 1] },
  sole: { color: [0.06, 0.044, 0.029, 1] },
  metal: { color: [0.56, 0.40, 0.19, 1], metallic: 0.45, roughness: 0.44 },
};

function makePartAsset(category, id) {
  const writer = new GltfWriter();
  const used = new Map();
  const material = {};
  for (const [name, style] of Object.entries(styles)) {
    Object.defineProperty(material, name, {
      get() {
        if (!used.has(name)) used.set(name, writer.addMaterial(name, style));
        return used.get(name);
      },
    });
  }
  const skin = writeHumanoidRig(writer);
  const parts = meshFactories[category](id, material);
  if (id === "gloves_full") Object.assign(parts, fullGloveDigits(material));
  for (const [name, surfaces] of Object.entries(parts)) {
    const primitives = combineSurfaces(surfaces);
    tintSurfaces(primitives, used, category);
    const mesh = writer.addMesh(name, primitives);
    writer.addNode(name, { mesh, skin });
  }
  return writer.toBuffer();
}

export function buildHumanoidAssets() {
  const rig = new GltfWriter();
  writeHumanoidRig(rig, { skin: false, animated: true });
  const assets = new Map([[skeletonFamilies.humanoid.asset, rig.toBuffer()]]);
  for (const [category, group] of Object.entries(components)) {
    for (const { id, asset } of Object.values(group)) assets.set(asset, makePartAsset(category, id));
  }
  return assets;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const assets = buildHumanoidAssets();
  for (const [name, bytes] of assets) {
    const path = resolve(root, name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes);
  }
  console.log(`Generados ${assets.size} archivos GLB en assets/characters3d/humanoid/.`);
}
