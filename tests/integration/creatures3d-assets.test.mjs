import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { skeletonFamilies } from "../../js/characters3d/catalog.mjs";
import { animations, parts, skeletonAsset, sockets, species } from "../../js/creatures3d/catalog.mjs";
import { buildQuadrupedAssets } from "../../scripts/characters3d/build-quadruped-assets.mjs";

const readAsset = path => readFile(new URL(`../../${path}`, import.meta.url));
const components = [...Object.values(species), ...Object.values(parts).flatMap(Object.values)];

function loadGlb(bytes) {
  assert.equal(bytes.toString("ascii", 0, 4), "glTF");
  assert.equal(bytes.readUInt32LE(4), 2);
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  const length = bytes.readUInt32LE(12);
  assert.equal(bytes.toString("ascii", 16, 20), "JSON");
  assert.equal(bytes.toString("hex", 24 + length, 28 + length), "42494e00");
  const document = JSON.parse(bytes.toString("utf8", 20, 20 + length));
  function read(index) {
    const accessor = document.accessors[index];
    const view = document.bufferViews[accessor.bufferView];
    const start = 28 + length + view.byteOffset + (accessor.byteOffset ?? 0);
    const size = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 }[accessor.type];
    const width = accessor.componentType === 5123 ? 2 : 4;
    const method = { 5123: "readUInt16LE", 5125: "readUInt32LE", 5126: "readFloatLE" }[accessor.componentType];
    return Array.from({ length: accessor.count }, (_, row) =>
      Array.from({ length: size }, (_, column) => bytes[method](start + width * (row * size + column))));
  }
  return { ...document, read };
}

const add = (a, b) => a.map((value, axis) => value + b[axis]);
const multiply = ([ax, ay, az, aw], [bx, by, bz, bw]) => [
  aw * bx + ax * bw + ay * bz - az * by, aw * by + ay * bw + az * bx - ax * bz,
  aw * bz + az * bw + ax * by - ay * bx, aw * bw - ax * bx - ay * by - az * bz,
];
function rotate(q, v) {
  return multiply(multiply(q, [...v, 0]), [-q[0], -q[1], -q[2], q[3]]).slice(0, 3);
}
function slerp(a, b, amount) {
  const dot = a.reduce((sum, value, index) => sum + value * b[index], 0);
  const theta = Math.acos(Math.min(1, Math.abs(dot)));
  const blend = t => theta < 1e-6 ? t : Math.sin(t * theta) / Math.sin(theta);
  return a.map((value, index) => blend(1 - amount) * value + blend(amount) * (dot < 0 ? -1 : 1) * b[index]);
}

function worldPose(nodes, translations = new Map(), rotations = new Map()) {
  const pose = [];
  function visit(index, parentPosition, parentRotation) {
    const { translation, children = [] } = nodes[index];
    const position = add(parentPosition, rotate(parentRotation, translations.get(index) ?? translation));
    const rotation = multiply(parentRotation, rotations.get(index) ?? [0, 0, 0, 1]);
    pose[index] = { position, rotation };
    children.forEach(child => visit(child, position, rotation));
  }
  visit(0, [0, 0, 0], [0, 0, 0, 1]);
  return pose;
}

const rig = loadGlb(await readAsset(skeletonAsset));
const assets = await Promise.all(components.map(async component => [component.id, loadGlb(await readAsset(component.asset))]));

test("los GLB publicados se regeneran byte a byte y usan un solo rig", async () => {
  assert.equal(skeletonFamilies.quadruped.asset, skeletonAsset);
  const generated = buildQuadrupedAssets();
  assert.equal(generated.size, components.length + 1);
  for (const [path, bytes] of generated) assert.deepEqual(await readAsset(path), bytes, path);

  const expectedJoints = ["root", "pelvis", "spine", "chest", "neck", "head", "jaw",
    ...["fl", "fr", "bl", "br"].flatMap(id => [id.startsWith("f") ? `shoulder_${id}` : `hip_${id}`,
      `upper_${id}`, `lower_${id}`, `paw_${id}`]), "tail_1", "tail_2", "tail_3"];
  const jointNodes = rig.skins[0].joints;
  assert.deepEqual(jointNodes.map(index => rig.nodes[index].name), expectedJoints);
  assert.deepEqual(rig.nodes.filter(node => node.name.startsWith("socket_")).map(node => node.name), sockets);
  assert.deepEqual(rig.animations.map(clip => clip.name), Object.keys(animations));
  assert.equal(rig.meshes, undefined);

  const matrices = rig.read(rig.skins[0].inverseBindMatrices);
  const bind = worldPose(rig.nodes);
  for (const [index, matrix] of matrices.entries()) {
    const [x, y, z] = bind[jointNodes[index]].position;
    assert.deepEqual(matrix.slice(0, 12), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
    for (const [axis, value] of [x, y, z, -1].entries()) assert.ok(Math.abs(matrix[12 + axis] + value) < 1e-6);
  }
  for (const [id, asset] of assets) {
    assert.equal(asset.animations, undefined, id);
    assert.equal(asset.nodes.find(node => node.mesh === 0)?.skin, 0, id);
    assert.equal(asset.skins.length, 1, id);
    assert.deepEqual(asset.skins[0].joints, jointNodes, id);
    assert.deepEqual(asset.nodes.slice(0, rig.nodes.length), rig.nodes, id);
    assert.deepEqual(asset.read(asset.skins[0].inverseBindMatrices), matrices, id);
    for (const { attributes, indices } of asset.meshes[0].primitives) {
      const positions = asset.read(attributes.POSITION);
      const normal = asset.read(attributes.NORMAL);
      assert.ok(positions.length > 0 && positions.flat().every(Number.isFinite), id);
      assert.equal(normal.length, positions.length, id);
      assert.ok(normal.every(vector => Math.abs(Math.hypot(...vector) - 1) < 1e-5), id);
      assert.ok(asset.read(attributes.JOINTS_0).flat().every(joint => joint < jointNodes.length), id);
      assert.ok(asset.read(attributes.WEIGHTS_0).every(weights =>
        weights.every(weight => weight >= 0) && Math.abs(weights.reduce((a, b) => a + b) - 1) < 1e-5), id);
      assert.ok(asset.read(indices).flat().every(index => index < positions.length), id);
    }
  }
  assert.ok(assets.find(([id]) => id === "feline_tiger")[1].materials.some(material => material.name === "markings"));
  const ice = assets.find(([id]) => id === "ice_crystals")[1];
  assert.ok(ice.materials.every(material => material.emissiveFactor.some(value => value > 0) &&
    material.pbrMetallicRoughness.roughnessFactor < 0.4));
});

test("las poses exportadas y sus interpolaciones mantienen las mallas sobre el suelo", () => {
  const jointNodes = rig.skins[0].joints;
  const inverses = rig.read(rig.skins[0].inverseBindMatrices);
  const meshes = assets.map(([id, asset]) => [id, asset.meshes[0].primitives.flatMap(({ attributes }) => {
    const joints = asset.read(attributes.JOINTS_0);
    const weights = asset.read(attributes.WEIGHTS_0);
    return asset.read(attributes.POSITION).map((position, index) => joints[index].flatMap((joint, weightIndex) => {
      const weight = weights[index][weightIndex];
      return weight ? [{ joint, weight, local: add(position, inverses[joint].slice(12, 15)) }] : [];
    }));
  })]);

  for (const clip of rig.animations) {
    const tracks = clip.channels.map(({ sampler, target }) => ({
      ...target, time: rig.read(clip.samplers[sampler].input).flat(), values: rig.read(clip.samplers[sampler].output),
    }));
    const times = tracks[0].time;
    assert.ok(times.length > 2 && times.every((time, i) => i === 0 ? time === 0 : time > times[i - 1]));
    assert.ok(tracks.every(track => track.time.every((time, index) => time === times[index])));
    assert.ok(tracks.some(track => track.values.some(value => value.some((axis, i) => Math.abs(axis - track.values[0][i]) > 0.06))));
    for (const [frame, time] of times.entries()) {
      for (const mix of frame + 1 < times.length ? [0, 0.25, 0.50, 0.75] : [0]) {
        const translation = new Map();
        const rotations = new Map();
        for (const { node, path, values } of tracks) {
          const a = values[frame];
          const b = values[frame + 1] ?? a;
          if (path === "translation") translation.set(node, a.map((value, index) => value + mix * (b[index] - value)));
          else rotations.set(node, slerp(a, b, mix));
        }
        const pose = worldPose(rig.nodes, translation, rotations);
        const transforms = jointNodes.map(index => pose[index]);
        for (const [id, vertices] of meshes) {
          let lowest = Infinity;
          for (const vertex of vertices) {
            let height = 0;
            for (const { joint, weight, local } of vertex) {
              const { position, rotation } = transforms[joint];
              height += weight * (position[1] + rotate(rotation, local)[1]);
            }
            lowest = Math.min(lowest, height);
          }
          assert.ok(lowest >= -0.0005, `${clip.name}:${time.toFixed(3)}+${mix}, ${id} cruza el suelo: ${lowest}`);
          if (Object.hasOwn(species, id) && ["idle", "walk"].includes(clip.name)) {
            assert.ok(lowest <= 0.021, `${clip.name}:${time}, ${id} flota: ${lowest}`);
          }
        }
      }
    }
  }
});
