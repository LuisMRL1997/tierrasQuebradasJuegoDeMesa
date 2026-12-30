import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { partAsset, parts, skeletonAsset, species } from "../../js/creatures3d/catalog.mjs";
import { elementalStyles } from "./components/elemental-effects.mjs";
import { GltfWriter } from "./gltf-writer.mjs";
import { mergeSurfaces } from "./quadruped/mesh-builder-quadruped.mjs";
import { bodySurfaces } from "./quadruped/quadruped-bodies.mjs";
import { partFactories } from "./quadruped/quadruped-parts.mjs";
import { writeQuadrupedRig } from "./quadruped/skeleton-quadruped.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
export const creatureStyles = {
  coat: { color: [0.46, 0.29, 0.19, 1] },
  markings: { color: [0.65, 0.49, 0.34, 1] },
  nose: { color: [0.052, 0.034, 0.027, 1], roughness: 0.51 },
  mouth: { color: [0.082, 0.031, 0.026, 1] },
  iris: { color: [0.83, 0.47, 0.08, 1], roughness: 0.34 },
  pupil: { color: [0.013, 0.009, 0.007, 1], roughness: 0.36 },
  glint: { color: [0.94, 0.89, 0.77, 1] },
  claw: { color: [0.20, 0.15, 0.12, 1] },
  hoof: { color: [0.091, 0.072, 0.052, 1] },
  inner_ear: { color: [0.33, 0.19, 0.145, 1] },
  antler: { color: [0.43, 0.30, 0.19, 1] },
  ivory: { color: [0.97, 0.84, 0.64, 1] },
  horn: { color: [0.24, 0.17, 0.12, 1] },
  leather: { color: [0.22, 0.093, 0.044, 1] },
  metal: { color: [0.59, 0.37, 0.15, 1], metallic: 0.55, roughness: 0.38 },
  cloth: { color: [0.095, 0.17, 0.30, 1] },
  trim: { color: [0.65, 0.40, 0.14, 1] },
  rune: { color: [0.036, 0.47, 0.39, 1], metallic: 0.35, emissive: [0.018, 0.17, 0.13] },
  ice: { color: [0.06, 0.46, 0.83, 1], roughness: 0.21, metallic: 0.25, emissive: [0.013, 0.092, 0.2] },
  ice_edge: { color: [0.38, 0.79, 0.96, 1], roughness: 0.31, metallic: 0.16, emissive: [0.06, 0.18, 0.24] },
  ...elementalStyles,
};

function makeAsset(id, makeSurfaces) {
  const writer = new GltfWriter("Tierras Quebradas · Cuadrúpedos");
  const used = new Map();
  const materials = Object.fromEntries(Object.keys(creatureStyles).map(name => [name, name]));
  const surfaces = mergeSurfaces(makeSurfaces(id, materials)).map(surface => {
    const name = surface.material;
    if (!used.has(name)) used.set(name, writer.addMaterial(name, creatureStyles[name]));
    return { ...surface, material: used.get(name) };
  });
  const skin = writeQuadrupedRig(writer);
  const mesh = writer.addMesh(id, surfaces);
  writer.addNode(id, { mesh, skin });
  return writer.toBuffer();
}

export function buildQuadrupedAssets() {
  const rig = new GltfWriter("Tierras Quebradas · Cuadrúpedos");
  writeQuadrupedRig(rig, { animated: true });
  const assets = new Map([[skeletonAsset, rig.toBuffer()]]);
  for (const { id, asset, family } of Object.values(species)) {
    if (family === "quadruped") assets.set(asset, makeAsset(id, bodySurfaces));
  }
  for (const [category, group] of Object.entries(parts)) {
    for (const part of Object.values(group)) {
      const asset = partAsset(part, "quadruped");
      if (asset) assets.set(asset, makeAsset(part.id, partFactories[category]));
    }
  }
  return assets;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const assets = buildQuadrupedAssets();
  for (const [name, bytes] of assets) {
    const path = resolve(root, name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes);
  }
  console.log(`Generados ${assets.size} archivos GLB en assets/characters3d/quadruped/.`);
}
