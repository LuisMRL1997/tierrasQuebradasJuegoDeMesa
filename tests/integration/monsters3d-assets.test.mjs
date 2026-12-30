import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

import { monsterParts, nodeRigs } from "../../js/monsters3d/catalog.mjs";
import { monsterPresets } from "../../js/monsters3d/presets.mjs";
import { buildMonsterAssets } from "../../scripts/characters3d/build-monster-assets.mjs";

const root = new URL("../../", import.meta.url);

function document(bytes) {
  return JSON.parse(bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)));
}

test("los GLB publicados de monstruos se regeneran byte a byte", async () => {
  const assets = buildMonsterAssets();
  assert.equal(assets.size, Object.keys(monsterParts).length + Object.keys(nodeRigs).length);
  for (const [path, bytes] of assets) assert.deepEqual(await readFile(new URL(path, root)), bytes, path);
});

test("las piezas son ligeras, cuelgan de articulaciones y usan materiales teñibles", async () => {
  for (const { id, asset } of Object.values(monsterParts)) {
    const gltf = document(await readFile(new URL(asset, root)));
    assert.ok(gltf.nodes.every(node => node.name.startsWith("to_")), id);
    assert.ok(gltf.materials.every(({ name }) => ["primary", "secondary", "accent", "glow"].includes(name)), id);
    const triangles = gltf.meshes.flatMap(mesh => mesh.primitives)
      .reduce((sum, primitive) => sum + gltf.accessors[primitive.indices].count / 3, 0);
    assert.ok(triangles > 0 && triangles < 2500, `${id}: ${triangles}`);
  }
});

test("cada rig publicado contiene sus anclajes", async () => {
  for (const { asset, joints } of Object.values(nodeRigs)) {
    const names = document(await readFile(new URL(asset, root))).nodes.map(node => node.name);
    assert.deepEqual(names, joints.map(([name]) => name));
  }
  assert.ok(Object.values(monsterPresets).some(preset => preset.base === "turret"));
});
