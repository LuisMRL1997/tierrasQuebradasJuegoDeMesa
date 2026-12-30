const bones = [
  ["root", null, [0, 0, 0]],
  ["pelvis", "root", [0, 0.91, 0]],
  ["spine", "pelvis", [0, 0.19, 0]],
  ["chest", "spine", [0, 0.23, 0]],
  ["neck", "chest", [0, 0.17, 0]],
  ["head", "neck", [0, 0.095, 0]],
];

const sockets = [
  ["socket_head", "head", [0, 0.23, 0]],
  ["socket_torso", "chest", [0, 0.02, 0.13]],
  ["socket_back", "chest", [0, 0.04, -0.13]],
  ["socket_waist", "pelvis", [0, 0.16, 0.12]],
  ["socket_hip_l", "pelvis", [0.13, 0.04, 0.02]],
  ["socket_hip_r", "pelvis", [-0.13, 0.04, 0.02]],
];

for (const [side, sign] of [["l", 1], ["r", -1]]) {
  bones.push(
    [`shoulder_${side}`, "chest", [sign * 0.153, 0.105, 0]],
    [`upper_arm_${side}`, `shoulder_${side}`, [sign * 0.075, -0.035, 0]],
    [`forearm_${side}`, `upper_arm_${side}`, [sign * 0.099, -0.255, 0.009]],
    [`hand_${side}`, `forearm_${side}`, [sign * 0.067, -0.219, 0.023]],
    [`thigh_${side}`, "pelvis", [sign * 0.11, -0.026, 0]],
    [`shin_${side}`, `thigh_${side}`, [sign * 0.009, -0.406, 0.017]],
    [`foot_${side}`, `shin_${side}`, [sign * 0.009, -0.385, -0.02]],
  );
  sockets.push(
    [`socket_shoulder_${side}`, `shoulder_${side}`, [sign * 0.066, 0.025, 0]],
    [`socket_arm_${side}`, `forearm_${side}`, [0, -0.11, 0]],
    [`socket_hand_${side}`, `hand_${side}`, [0, -0.06, 0.025]],
    [`socket_leg_${side}`, `shin_${side}`, [0, -0.12, 0.055]],
    [`socket_foot_${side}`, `foot_${side}`, [0, -0.035, 0.067]],
  );
}

export const jointIndex = Object.freeze(Object.fromEntries(bones.map(([name], index) => [name, index])));
export const restPosition = Object.freeze(bones.reduce((result, [name, parent, local]) => {
  result[name] = Object.freeze(local.map((value, axis) => value + (parent ? result[parent][axis] : 0)));
  return result;
}, {}));

const inverseBindMatrices = bones.flatMap(([name]) => {
  const [x, y, z] = restPosition[name];
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1];
});

export function writeHumanoidRig(writer, { skin = true, animated = false } = {}) {
  const nodes = new Map();
  for (const [name, parent, translation] of [...bones, ...sockets]) {
    nodes.set(name, writer.addNode(name, { parent: nodes.get(parent), translation }));
  }
  if (animated) {
    for (const { name, tracks } of clips) {
      writer.addAnimation(name, tracks.map(({ joint, ...track }) => ({ ...track, node: nodes.get(joint) })));
    }
  }
  return skin ? writer.addSkin("humanoid", bones.map(([name]) => nodes.get(name)), inverseBindMatrices) : undefined;
}

function rotation(axis, degrees) {
  const radians = degrees * Math.PI / 360;
  return [...axis.map(value => value * Math.sin(radians)), Math.cos(radians)];
}

const pitch = [1, 0, 0];
const yaw = [0, 1, 0];
const roll = [0, 0, 1];

function clip(name, times, arcs, lift) {
  const tracks = arcs.map(([joint, axis, ...angles]) => ({
    joint, path: "rotation", times, values: angles.flatMap(angle => rotation(axis, angle)),
  }));
  if (lift) {
    tracks.push({
      joint: "root", path: "translation", times, values: lift.flatMap(value => [0, value, 0]),
    });
  }
  return { name, tracks };
}

const clips = [
  clip("idle", [0, 1.2, 2.4, 3.6], [
    ["spine", pitch, 1, -1.5, 0.5, 1],
    ["chest", roll, 1, -1.5, -0.5, 1],
    ["head", yaw, -3, 4, 1, -3],
    ["upper_arm_l", roll, -3, -1, -2, -3],
    ["upper_arm_r", roll, 3, 1, 2, 3],
  ]),
  clip("walk", [0, 0.26, 0.52, 0.78, 1.04], [
    ["thigh_l", pitch, -28, 0, 26, -4, -28],
    ["thigh_r", pitch, 26, -4, -28, 0, 26],
    ["shin_l", pitch, 6, 10, 12, 48, 6],
    ["shin_r", pitch, 12, 48, 6, 10, 12],
    ["foot_l", pitch, 8, -8, -23, 4, 8],
    ["foot_r", pitch, -23, 4, 8, -8, -23],
    ["upper_arm_l", pitch, 21, 0, -22, 0, 21],
    ["upper_arm_r", pitch, -22, 0, 21, 0, -22],
    ["forearm_l", pitch, -10, -12, -19, -12, -10],
    ["forearm_r", pitch, -19, -12, -10, -12, -19],
    ["spine", yaw, -5, 0, 5, 0, -5],
    ["chest", roll, -3, 1, 3, -1, -3],
  ], [0, 0.026, 0, 0.026, 0]),
  clip("attack_melee", [0, 0.3, 0.52, 0.68, 1.1], [
    ["pelvis", yaw, 0, -12, 16, 7, 0],
    ["chest", yaw, 0, -32, 32, 16, 0],
    ["head", yaw, 0, 34, -35, -18, 0],
    ["upper_arm_r", pitch, 0, 25, -104, -82, 0],
    ["forearm_r", pitch, 0, -112, -18, -22, 0],
    ["upper_arm_l", pitch, 0, -22, 20, 16, 0],
    ["thigh_l", pitch, 0, 7, -15, -9, 0],
    ["shin_l", pitch, 0, 8, 19, 13, 0],
  ], [0, -0.036, -0.058, -0.025, 0]),
];
