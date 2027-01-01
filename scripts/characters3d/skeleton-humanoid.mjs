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
  if (Array.isArray(degrees)) {
    const [x,y,z] = degrees.map(value => value * Math.PI / 360);
    const [a,b,c] = [x,y,z].map(Math.sin);
    const [u,v,w] = [x,y,z].map(Math.cos);
    return [a*v*w+u*b*c, u*b*w-a*v*c, u*v*c+a*b*w, u*v*w-a*b*c];
  }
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

// El balanceo del codo sigue al hombro con un pequeño desfase.
function walkCycle() {
  const times = Array.from({length:17}, (_,i) => 1.04*i/16);
  const cycle = fn => times.map((_,i) => fn(Math.PI*(i%16)/8));
  const arcs = [
    ["spine", yaw, ...cycle(t => -5*Math.cos(t))],
    ["chest", null, ...cycle(t => [4,-3*Math.cos(t),-2*Math.sin(t)])],
    ["head", yaw, ...cycle(t => 6*Math.cos(t))],
  ];
  for (const [side,s] of [["l",1],["r",-1]]) {
    const swing = fn => cycle(t => fn(t+(s<0 ? Math.PI : 0)));
    arcs.push(
      ["thigh_"+side,pitch,...swing(t => -23*Math.cos(t)-5-14*Math.max(0,-Math.sin(t))**2)],
      ["shin_"+side,pitch,...swing(t => 8+37*Math.max(0,-Math.sin(t-.27))**2)],
      ["foot_"+side,pitch,...swing(t => 5*Math.cos(t)-13*Math.max(0,-Math.cos(t))-20*Math.max(0,-Math.sin(t))**2)],
      ["upper_arm_"+side,null,...swing(t => [16*Math.cos(t)+3,0,-11*s])],
      ["forearm_"+side,pitch,...swing(t => -22+8*Math.cos(t-.46))],
    );
  }
  // Altura de la pelvis relativa al suelo durante el apoyo, en milímetros.
  // Cada mitad del ciclo repite el perfil con la otra pierna.
  const support = [-37,-34,-26,-8,7,5,-11,-30];
  return clip("walk", times, arcs, times.map((_,i) => support[i%8]/1000));
}

const clips = [
  clip("idle", [0, .9, 1.8, 2.7, 3.6], [
    ["pelvis", roll, -1.6, -1.8, -1.6, -1.4, -1.6],
    ["spine", null, [1,-3,3],[-.5,-4,3.5],[-1,-3,3.2],[.5,-2,2.7],[1,-3,3]],
    ["chest", null, [1,5,1],[-1,6,.6],[-1.6,6,1],[0,5,1.3],[1,5,1]],
    ["head", null, [1,-5,-4],[-1,-3,-3],[-1,1,-2],[1,-1,-3],[1,-5,-4]],
    ["forearm_l", null, [-21,0,-4],[-23,0,-4],[-22,0,-4],[-20,0,-4],[-21,0,-4]],
    ["forearm_r", null, [-16,0,4],[-18,0,4],[-18,0,4],[-16,0,4],[-16,0,4]],
    ["thigh_l", null, [-8,9,4],[-8,9,4],[-8,9,4],[-8,9,4],[-8,9,4]],
    ["thigh_r", yaw, -12,-12,-12,-12,-12],
    ["shin_l", pitch, 13,13,13,13,13],
    ["foot_l", null, [-5,0,-2],[-5,0,-2],[-5,0,-2],[-5,0,-2],[-5,0,-2]],
    ["foot_r", roll, 2,2,2,2,2],
    ["upper_arm_l", null, [7,1,-12],[8,2,-12],[7,2,-11],[6,1,-11],[7,1,-12]],
    ["upper_arm_r", null, [3,-4,9],[4,-3,8],[4,-4,8],[3,-4,9],[3,-4,9]],
  ]),
  walkCycle(),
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
