import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { components, skeletonFamilies } from "../../js/characters3d/catalog.mjs";
import { armorSlots, offhands, weapons } from "../../js/characters3d/equipment-catalog.mjs";
import { modelAsset } from "../../js/characters3d/model-variants.mjs";
import { buildEquipmentAssets } from "../../scripts/characters3d/build-equipment-assets.mjs";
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

test("cada malla humanoide usa una sola primitiva por material", () => {
  for (const [path, bytes] of buildHumanoidAssets()) {
    const { json } = decode(bytes);
    for (const { name, primitives } of json.meshes ?? []) {
      assert.equal(new Set(primitives.map(part => part.material)).size, primitives.length, `${path}: ${name}`);
    }
  }
});

test("los veinte respaldos conservan los nombres de malla, los materiales y la pose de enlace", () => {
  const assets = [...buildHumanoidAssets(), ...buildEquipmentAssets()];
  const backups = assets.filter(([path]) => modelAsset(path, "original") !== path);
  assert.equal(backups.length, 20);
  for (const [path, refined] of backups) {
    const originalPath = modelAsset(path, "original");
    const original = readFileSync(new URL(`../../${originalPath}`, import.meta.url));
    assert.notDeepEqual(refined, original, path);
    const old = decode(original);
    const next = decode(refined);
    assert.deepEqual(next.json.meshes.map(mesh => mesh.name), old.json.meshes.map(mesh => mesh.name), path);
    assert.deepEqual(next.json.materials.map(item => item.name).sort(), old.json.materials.map(item => item.name).sort(), path);
    const skin = next.json.skins?.[0];
    if (skin) {
      const originalSkin = old.json.skins[0];
      assert.deepEqual(skin.joints.map(index => next.json.nodes[index]), originalSkin.joints.map(index => old.json.nodes[index]), path);
      assert.deepEqual(next.unpack(skin.inverseBindMatrices), old.unpack(originalSkin.inverseBindMatrices), path);
    }
    assert.equal(modelAsset(path, "refined"), path);
  }
});

test("las fronteras anatómicas comparten posición, normal y pesos sin anillos superpuestos", () => {
  const assets = buildHumanoidAssets();
  for (const { asset } of Object.values(components.body)) {
    const { json, unpack } = decode(assets.get(asset));
    const surface = part => {
      const { attributes } = json.meshes.find(mesh => mesh.name === `body_${part}`).primitives[0];
      const positions = unpack(attributes.POSITION);
      return Object.fromEntries(Array.from({ length: positions.length / 3 }, (_, i) => [
        positions.slice(i * 3, (i + 1) * 3).join(","),
        ["NORMAL", "JOINTS_0", "WEIGHTS_0"].flatMap((key, index) => {
          const width = index === 0 ? 3 : 4;
          return unpack(attributes[key]).slice(i * width, (i + 1) * width);
        }),
      ]));
    };
    const pairs = [
      ...[["pelvis", "torso"], ["torso", "neck"], ["neck", "head"]].map(pair => [pair, 20]),
      ...["l", "r"].map(side => [["torso", `upper_arm_${side}`], 14]),
      ...["l", "r"].flatMap(side => [["upper_arm", "forearm"], ["forearm", "hand"], ["thigh", "shin"], ["shin", "foot"]]
        .map(pair => [pair.map(part => `${part}_${side}`), 14])),
    ];
    for (const [[a, b], count] of pairs) {
      const first = surface(a);
      const second = surface(b);
      const seam = Object.keys(first).filter(point => Object.hasOwn(second, point));
      assert.equal(seam.length, count, `${asset}: ${a}/${b}`);
      for (const point of seam) assert.deepEqual(first[point], second[point], `${asset}: ${a}/${b}`);
    }
  }
});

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

test("los anclajes laterales de cadera están en la pelvis y fuera de las articulaciones de la piel", () => {
  const rig = decode(readFileSync(new URL(`../../${skeletonFamilies.humanoid.asset}`, import.meta.url))).json;
  const pelvis = rig.nodes.find(node => node.name === "pelvis");
  for (const [side, x] of [["l", 0.13], ["r", -0.13]]) {
    const socket = rig.nodes.findIndex(node => node.name === `socket_hip_${side}`);
    assert.ok(pelvis.children.includes(socket));
    assert.deepEqual(rig.nodes[socket].translation, [x, 0.04, 0.02]);
  }
});

test("el equipamiento GLB es reproducible, con utilería rígida y armadura de la misma piel que el cuerpo", () => {
  const assets = buildEquipmentAssets();
  const rigid = [...Object.values(weapons), ...Object.values(offhands)];
  const armor = Object.values(armorSlots).flatMap(Object.values);
  assert.equal(assets.size, 47);
  const body = decode(readFileSync(new URL(`../../${components.body.humanoid_male.asset}`, import.meta.url)));
  const bodySkin = body.json.skins[0];
  for (const { id, asset, materials, hidesBodyParts } of [...rigid, ...armor]) {
    const generated = assets.get(asset);
    assert.deepEqual(readFileSync(new URL(`../../${asset}`, import.meta.url)), generated, asset);
    const { json, unpack } = decode(generated);
    const skinned = Boolean(hidesBodyParts);
    const materialNames = json.materials.map(item => item.name);
    for (const material of Object.keys(materials)) assert.ok(materialNames.includes(material), `${id}: ${material}`);
    assert.equal(json.meshes[0].name, id);
    assert.equal(json.meshes.length, 1);
    assert.ok(json.meshes[0].primitives.length > 2);
    if (skinned) {
      const skin = json.skins[0];
      assert.equal(json.nodes.find(node => node.mesh === 0).skin, 0);
      assert.deepEqual(skin.joints.map(node => json.nodes[node]), bodySkin.joints.map(node => body.json.nodes[node]));
      assert.deepEqual(unpack(skin.inverseBindMatrices), body.unpack(bodySkin.inverseBindMatrices));
      for (const part of hidesBodyParts) assert.ok(body.json.meshes.some(mesh => mesh.name === part), part);
    } else {
      assert.equal(json.nodes.length, 1);
      assert.equal(json.skins, undefined);
    }
    for (const { attributes, indices } of json.meshes[0].primitives) {
      const { count } = json.accessors[attributes.POSITION];
      assert.ok(unpack(indices).every(index => index < count), asset);
      assert.equal(Object.hasOwn(attributes, "JOINTS_0"), skinned, asset);
      assert.equal(Object.hasOwn(attributes, "WEIGHTS_0"), skinned, asset);
      if (!skinned) continue;
      assert.ok(unpack(attributes.JOINTS_0).every(index => index < 20), asset);
      const weights = unpack(attributes.WEIGHTS_0);
      for (let offset = 0; offset < weights.length; offset += 4) {
        const total = weights.slice(offset, offset + 4).reduce((sum, value) => sum + value, 0);
        assert.ok(Math.abs(total - 1) < 1e-5, asset);
      }
    }
  }
});

test("los tintes de los humanoides son RGB lineales y cubren cada vértice", () => {
  const tinted = new Set();
  for (const [path, data] of buildHumanoidAssets()) {
    const {json, unpack} = decode(data);
    for (const mesh of json.meshes ?? []) {
      for (const {attributes, material} of mesh.primitives) {
        if (attributes.COLOR_0 === undefined) continue;
        const colors = unpack(attributes.COLOR_0);
        assert.equal(colors.length, 3 * json.accessors[attributes.POSITION].count, path);
        assert.ok(colors.every(c => Number.isFinite(c) && c >= 0 && c <= 1), path);
        tinted.add(json.materials[material].name);
      }
    }
  }
  for (const name of ["skin", "hair", "cloth", "leather"]) assert.ok(tinted.has(name), name);
});
