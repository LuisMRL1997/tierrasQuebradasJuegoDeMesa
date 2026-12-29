import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { components, skeletonFamilies } from "../../js/characters3d/catalog.mjs";
import { buildHumanoidAssets } from "../../scripts/characters3d/build-humanoid-assets.mjs";
import { GltfWriter } from "../../scripts/characters3d/gltf-writer.mjs";
import { loft } from "../../scripts/characters3d/mesh-builder.mjs";

function decode(bytes) {
  assert.equal(bytes.toString("ascii", 0, 4), "glTF");
  assert.equal(bytes.readUInt32LE(4), 2);
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  const jsonSize = bytes.readUInt32LE(12);
  assert.equal(bytes.readUInt32LE(16), 0x4e4f534a);
  const json = JSON.parse(bytes.toString("utf8", 20, 20 + jsonSize));
  const binaryStart = 20 + jsonSize;
  if (!json.buffers) {
    assert.equal(bytes.length, binaryStart);
    return { json };
  }
  assert.equal(bytes.readUInt32LE(binaryStart), json.buffers[0].byteLength);
  assert.equal(bytes.readUInt32LE(binaryStart + 4), 0x004e4942);
  const binary = bytes.subarray(binaryStart + 8);
  function unpack(id) {
    const { bufferView, componentType, count, type } = json.accessors[id];
    const { byteOffset, byteLength } = json.bufferViews[bufferView];
    const width = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 }[type];
    const size = componentType === 5123 ? 2 : 4;
    assert.equal(byteOffset % 4, 0);
    assert.equal(byteLength, count * width * size);
    const read = { 5123: "readUInt16LE", 5125: "readUInt32LE", 5126: "readFloatLE" }[componentType];
    return Array.from({ length: count * width }, (_, i) => binary[read](byteOffset + i * size));
  }
  return { json, unpack };
}

test("los GLB versionados son reproducibles y las prendas comparten la misma pose de enlace", () => {
  const assets = buildHumanoidAssets();
  const family = skeletonFamilies.humanoid;
  const rig = decode(assets.get(family.asset));
  const joints = rig.json.nodes.filter(node => !node.name.startsWith("socket_"));
  assert.equal(joints.length, 20);
  const names = new Set(rig.json.nodes.map(node => node.name));
  for (const socket of Object.keys(family.sockets)) assert.ok(names.has(socket), socket);
  assert.deepEqual(rig.json.animations.map(clip => clip.name), Object.keys(family.animations));
  const tracks = rig.json.animations.flatMap(animation => animation.channels.map(channel => {
    const { input, output } = animation.samplers[channel.sampler];
    const times = rig.unpack(input);
    assert.ok(times.every((time, index) => index === 0 || time > times[index - 1]));
    assert.ok(rig.unpack(output).some(value => value !== 0));
    assert.ok(joints.includes(rig.json.nodes[channel.target.node]));
    return channel.target.path;
  }));
  assert.ok(tracks.includes("rotation"));
  assert.ok(tracks.includes("translation"));

  const bodyAsset = decode(assets.get(components.body.humanoid_male.asset));
  const bodyNames = bodyAsset.json.meshes.map(mesh => mesh.name);
  const inverseBinds = bodyAsset.unpack(bodyAsset.json.skins[0].inverseBindMatrices);
  let blend = false;
  for (const [asset, generated] of assets) {
    assert.deepEqual(readFileSync(new URL(`../../${asset}`, import.meta.url)), generated, asset);
    if (asset === family.asset) continue;
    const { json, unpack } = decode(generated);
    const skin = json.skins[0];
    assert.deepEqual(skin.joints.map(index => json.nodes[index]), joints, asset);
    assert.deepEqual(unpack(skin.inverseBindMatrices), inverseBinds, asset);
    assert.ok(!json.animations, asset);
    for (const { primitives } of json.meshes) {
      for (const { attributes, indices } of primitives) {
        const { count } = json.accessors[attributes.POSITION];
        assert.ok(unpack(indices).every(index => index < count), asset);
        const normals = unpack(attributes.NORMAL);
        for (let offset = 0; offset < normals.length; offset += 3) {
          assert.ok(Math.abs(Math.hypot(...normals.slice(offset, offset + 3)) - 1) < 1e-5, asset);
        }
        assert.ok(unpack(attributes.JOINTS_0).every(index => index < joints.length), asset);
        const weights = unpack(attributes.WEIGHTS_0);
        for (let offset = 0; offset < weights.length; offset += 4) {
          const row = weights.slice(offset, offset + 4);
          assert.ok(Math.abs(row.reduce((sum, value) => sum + value, 0) - 1) < 1e-5, asset);
          blend ||= row[0] > 0 && row[1] > 0;
        }
      }
    }
  }
  assert.ok(blend);
  const femaleAsset = decode(assets.get(components.body.humanoid_female.asset));
  assert.deepEqual(femaleAsset.json.meshes.map(mesh => mesh.name), bodyNames);
  assert.notDeepEqual(femaleAsset.unpack(femaleAsset.json.meshes[0].primitives[0].attributes.POSITION),
    bodyAsset.unpack(bodyAsset.json.meshes[0].primitives[0].attributes.POSITION));
  for (const group of Object.values(components)) {
    for (const { asset, materials, hidesBodyParts } of Object.values(group)) {
      assert.ok(assets.has(asset), asset);
      const materialNames = decode(assets.get(asset)).json.materials.map(material => material.name);
      assert.ok(Object.keys(materials).every(name => materialNames.includes(name)), asset);
      assert.ok(hidesBodyParts.every(name => bodyNames.includes(name)), asset);
    }
  }
});

test("el escritor admite una escena vacía y el modelador rechaza geometría o peso inválido", () => {
  const writer = new GltfWriter();
  assert.deepEqual(decode(writer.toBuffer()).json.scenes, [{}]);
  assert.throws(() => writer.addMesh("vacía", []), /no tiene superficies/);
  assert.throws(() => writer.addSkin("vacía", [], []), /matriz inversa/);
  assert.throws(() => writer.addAnimation("vacía", []), /no tiene pistas/);
  assert.equal(writer.addNode("raíz"), 0);
  assert.deepEqual(decode(writer.toBuffer()).json.scenes, [{ nodes: [0] }]);
  assert.throws(() => loft(0, []), /al menos dos anillos/);
  const rings = [[0, 0, 0, 1, 1, ["head"]], [1, 0, 0, 1, 1, ["no_existe"]]];
  assert.throws(() => loft(0, rings), /Influencia de articulación no válida/);
});
