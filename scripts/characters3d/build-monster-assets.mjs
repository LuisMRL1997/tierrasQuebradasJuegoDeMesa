import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { monsterParts, nodeRigs } from "../../js/monsters3d/catalog.mjs";
import { GltfWriter } from "./gltf-writer.mjs";
import { constructParts } from "./monsters/construct-parts.mjs";
import { folkParts } from "./monsters/folk-parts.mjs";
import { organicParts } from "./monsters/organic-parts.mjs";

const factories = { ...organicParts, ...constructParts, ...folkParts };

// Los nombres de material son los campos de la paleta; el visor los tiñe al ensamblar.
const styles = {
  primary: { color: [0.25, 0.22, 0.18, 1] },
  secondary: { color: [0.07, 0.06, 0.05, 1] },
  accent: { color: [0.68, 0.6, 0.45, 1] },
  glow: { color: [1, 0.45, 0.1, 1], emissive: [0.9, 0.4, 0.08] },
};

function makePart(id) {
  const writer = new GltfWriter("Tierras Quebradas · Monstruos");
  const materials = new Map();
  const material = name => {
    if (!materials.has(name)) materials.set(name, writer.addMaterial(name, styles[name]));
    return materials.get(name);
  };
  for (const [joint, surfaces] of Object.entries(factories[id]())) {
    const primitives = surfaces.map(surface => ({ ...surface, material: material(surface.material) }));
    writer.addNode(`to_${joint}`, { mesh: writer.addMesh(`${id}_${joint}`, primitives, { skinned: false }) });
  }
  return writer.toBuffer();
}

function makeRig(joints) {
  const writer = new GltfWriter("Tierras Quebradas · Monstruos");
  const nodes = new Map();
  for (const [name, parent, translation] of joints) {
    nodes.set(name, writer.addNode(name, { parent: nodes.get(parent), translation }));
  }
  return writer.toBuffer();
}

export function buildMonsterAssets() {
  return new Map([
    ...Object.values(nodeRigs).map(({ asset, joints }) => [asset, makeRig(joints)]),
    ...Object.values(monsterParts).map(({ id, asset }) => [asset, makePart(id)]),
  ]);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const assets = buildMonsterAssets();
  for (const [name, bytes] of assets) {
    const path = resolve(root, name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes);
  }
  console.log(`Generados ${assets.size} GLB de monstruos y construcciones.`);
}
