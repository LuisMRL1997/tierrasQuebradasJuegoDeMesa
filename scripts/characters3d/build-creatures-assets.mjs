import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { hydraHeadsAsset, partAsset, parts, rigCatalog, species } from "../../js/creatures3d/catalog.mjs";
import { buildQuadrupedAssets, creatureStyles } from "./build-quadruped-assets.mjs";
import { elementalSurfaces } from "./components/elemental-effects.mjs";
import { GltfWriter } from "./gltf-writer.mjs";
import { mergeSurfaces } from "./quadruped/mesh-builder-quadruped.mjs";
import { arthropodBody, arthropodEffects, arthropodParts, arthropodRig } from "./rigs/arthropod.mjs";
import { avianBody, avianEffects, avianParts, avianRig } from "./rigs/avian.mjs";
import { arthropodMotion, avianMotion, dragonMotion, hydraMotion } from "./rigs/creature-motion.mjs";
import { crocodileBody, crocodileEffects, crocodileMotion, crocodileRig } from "./rigs/crocodile.mjs";
import { dragonBody, dragonEffects, dragonParts, dragonRig } from "./rigs/dragon.mjs";
import { rodentBodies, rodentEffects, rodentMotion, rodentRig } from "./rigs/rodent.mjs";
import { cobra, serpent } from "./rigs/serpent.mjs";
import { hydraChains, hydraEffects, hydraHeadBase, hydraHeadSurfaces, hydraRig, hydraWaterBody } from "./rigs/hydra.mjs";

const factories = {
  avian: { rig: avianRig, motion: avianMotion, effects: avianEffects, bodies: { avian_falcon: avianBody }, parts: avianParts },
  arthropod: { rig: arthropodRig, motion: arthropodMotion, effects: arthropodEffects, bodies: { arthropod_beetle: arthropodBody }, parts: arthropodParts },
  hydra: { rig: hydraRig, motion: hydraMotion, effects: hydraEffects, bodies: { hydra_water: hydraWaterBody, hydra_head: hydraHeadBase }, parts: {} },
  dragon: { rig: dragonRig, motion: dragonMotion, effects: dragonEffects, bodies: { dragon_neutral: dragonBody }, parts: dragonParts },
  rodent: { rig: rodentRig, motion: rodentMotion, effects: rodentEffects, bodies: rodentBodies, parts: {} },
  serpent: { ...serpent, bodies: { snake: serpent.body }, parts: {} },
  cobra: { ...cobra, bodies: { king_cobra: cobra.body }, parts: {} },
  crocodile: { rig: crocodileRig, motion: crocodileMotion, effects: crocodileEffects, bodies: { crocodile: crocodileBody }, parts: {} },
};

function makeAsset(family, rig, groups, motion) {
  const writer = new GltfWriter(`Tierras Quebradas · ${family}`);
  const skin = rig.write(writer, motion);
  const used = new Map();
  for (const [name, geometry] of groups) {
    const surfaces = mergeSurfaces(geometry).map(surface => {
      const slot = surface.material;
      if (!used.has(slot)) used.set(slot, writer.addMaterial(slot, creatureStyles[slot]));
      return { ...surface, material: used.get(slot) };
    });
    if (surfaces.length) writer.addNode(name, { mesh: writer.addMesh(name, surfaces), skin });
  }
  return writer.toBuffer();
}

export function buildCreatureAssets() {
  const assets = buildQuadrupedAssets();
  for (const [family, { rig, motion, effects, bodies, parts: components }] of Object.entries(factories)) {
    const make = (id, geometry) => makeAsset(family, rig, [[id, geometry]]);
    assets.set(rigCatalog[family].asset, makeAsset(family, rig, [], motion));
    for (const { id, asset, family: speciesFamily } of Object.values(species)) {
      if (speciesFamily === family && !assets.has(asset)) assets.set(asset, make(id, bodies[id]()));
    }
    for (const [category, catalog] of Object.entries(parts)) {
      for (const part of Object.values(catalog)) {
        const asset = partAsset(part, family);
        if (!asset) continue;
        const geometry = category === "elemental" ? elementalSurfaces(rig.surface, part.id, effects) : components[part.id]();
        assets.set(asset, make(part.id, geometry));
      }
    }
  }
  assets.set(hydraHeadsAsset, makeAsset("hydra", hydraRig, hydraChains.map((chain, i) =>
    [`hydra_chain_${i + 1}`, hydraHeadSurfaces(chain)])));
  return assets;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const assets = buildCreatureAssets();
  for (const [name, bytes] of assets) {
    const path = resolve(root, name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes);
  }
  console.log(`Generados ${assets.size} GLB de criaturas.`);
}
