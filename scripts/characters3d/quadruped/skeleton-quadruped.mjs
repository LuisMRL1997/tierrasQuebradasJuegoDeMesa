import { creatureClips } from "./quadruped-motion.mjs";

export const limbs = ["fl", "fr", "bl", "br"].map(id => ({
  id,
  front: id.startsWith("f"),
  x: id.endsWith("l") ? 0.23 : -0.23,
  z: id.startsWith("f") ? 0.56 : -0.63,
  y: id.startsWith("f") ? 1.12 : 1.04,
  bend: id.startsWith("f") ? -0.15 : 0.21,
  base: `${id.startsWith("f") ? "shoulder" : "hip"}_${id}`,
}));

export const joints = [
  ["root", null, [0, 0, 0]],
  ["pelvis", "root", [0, 1.04, -0.63]],
  ["spine", "pelvis", [0, 0.06, 0.56]],
  ["chest", "spine", [0, 0.02, 0.63]],
  ["neck", "chest", [0, 0.11, 0.16]],
  ["head", "neck", [0, 0.17, 0.28]],
  ["jaw", "head", [0, -0.095, 0.065]],
  ...limbs.flatMap(({ id, front, x, bend, base }) => [
    [base, front ? "chest" : "pelvis", [x, 0, 0]],
    [`upper_${id}`, base, [0, 0, 0]],
    [`lower_${id}`, `upper_${id}`, [0, -0.47, bend]],
    [`paw_${id}`, `lower_${id}`, [0, front ? -0.55 : -0.47, -bend]],
  ]),
  ["tail_1", "pelvis", [0, 0.09, -0.27]],
  ["tail_2", "tail_1", [0, -0.12, -0.26]],
  ["tail_3", "tail_2", [0, -0.18, -0.30]],
];

const sockets = [
  ["socket_head", "head", [0, 0.19, 0.06]],
  ["socket_ears", "head", [0, 0.17, -0.06]],
  ["socket_neck", "neck", [0, 0, 0.11]],
  ["socket_back", "spine", [0, 0.27, 0]],
  ["socket_tail", "tail_1", [0, 0, 0]],
  ["socket_jaw", "jaw", [0, -0.03, 0.31]],
];

export const jointIndex = Object.fromEntries(joints.map(([name], index) => [name, index]));
export const bindPositions = {};
for (const [name, parent, position] of joints) {
  bindPositions[name] = parent ? position.map((value, axis) => value + bindPositions[parent][axis]) : position;
}

export function writeQuadrupedRig(writer, { animated = false } = {}) {
  const nodes = {};
  for (const [name, parent, translation] of [...joints, ...sockets]) {
    nodes[name] = writer.addNode(name, { parent: parent ? nodes[parent] : undefined, translation });
  }
  const inverseBinds = joints.flatMap(([name]) => {
    const [x, y, z] = bindPositions[name];
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1];
  });
  const skin = writer.addSkin("quadruped", joints.map(([name]) => nodes[name]), inverseBinds);
  if (animated) {
    for (const [name, clip] of Object.entries(creatureClips)) {
      const frames = Math.ceil(clip.duration * 32);
      const times = Array.from({ length: frames + 1 }, (_, frame) => clip.duration * frame / frames);
      const poses = times.map(time => clip.pose(time / clip.duration, limbs));
      writer.addAnimation(name, Object.keys(poses[0]).map(joint => ({
        node: nodes[joint],
        path: joint === "root" ? "translation" : "rotation",
        times,
        values: poses.flatMap(pose => pose[joint]),
      })));
    }
  }
  return skin;
}
