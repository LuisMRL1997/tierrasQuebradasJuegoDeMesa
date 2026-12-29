import { loft } from "../quadruped/mesh-builder-quadruped.mjs";

export function defineRig(family, joints, sockets) {
  const indices = Object.fromEntries(joints.map(([name], index) => [name, index]));
  const positions = {};
  for (const [name, parent, translation] of joints) {
    positions[name] = parent ? translation.map((value, axis) => value + positions[parent][axis]) : translation;
  }

  const at = (name, x = 0, y = 0, z = 0) => positions[name].map((value, axis) => value + [x, y, z][axis]);
  const surface = (material, rings, options) => loft(material, rings, { ...options, indices });
  const ring = (name, x, y, z, width, depth, binding = name) => [...at(name, x, y, z), width, depth, binding];
  const tube = (material, points, options) => surface(material, points.map(point => ring(...point)), options);

  function write(writer, motion) {
    const nodes = {};
    for (const [name, parent, translation] of [...joints, ...sockets]) {
      nodes[name] = writer.addNode(name, { parent: parent === null ? undefined : nodes[parent], translation });
    }
    const inverses = joints.flatMap(([name]) => {
      const [x, y, z] = positions[name];
      return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1];
    });
    if (motion) {
      for (const [name, { duration, tracks }] of Object.entries(motion)) {
        const times = Array.from({ length: 33 }, (_, frame) => duration * frame / 32);
        writer.addAnimation(name, tracks.map(([joint, evaluate, path = "rotation"]) => ({
          node: nodes[joint], path, times, values: times.flatMap(time => evaluate(time / duration)),
        })));
      }
    }
    return writer.addSkin(family, joints.map(([name]) => nodes[name]), inverses);
  }

  return { write, at, tube, surface };
}

export const sides = [["l", 1], ["r", -1]];

export function wingJoints({ x, y, z, middle, outer }) {
  return sides.flatMap(([side, sign]) => [
    [`wing_${side}_1`, "chest", [x * sign, y, z]],
    [`wing_${side}_2`, `wing_${side}_1`, [middle * sign, 0.04, -0.07]],
    [`wing_${side}_3`, `wing_${side}_2`, [outer * sign, 0.01, -0.20]],
  ]);
}

export function eyes({ tube }, joint, width, height, forward, size) {
  return sides.flatMap(([, sign]) => [
    tube("iris", [
      [joint, width * sign, height, forward, size, size * 0.90],
      [joint, (width + size * 0.65) * sign, height + 0.005, forward + 0.022, size * 0.73, size * 0.72],
    ]),
    tube("pupil", [
      [joint, (width + size * 0.64) * sign, height + 0.005, forward + 0.025, size * 0.34, size * 0.52],
      [joint, (width + size * 0.76) * sign, height + 0.007, forward + 0.028, size * 0.32, size * 0.46],
    ]),
  ]);
}
