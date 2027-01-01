import { smoothNormals } from "./mesh-builder.mjs";
import { jointIndex } from "./skeleton-humanoid.mjs";

const point = (positions, index) => positions.slice(index * 3, index * 3 + 3);

function nearestRotation(arm, rim) {
  let best;
  let distance = Infinity;
  for (let shift = 0; shift < rim.length; shift++) {
    const indices = arm.map((_, i) => (i + shift) % rim.length);
    const cost = indices.reduce((sum, index, i) => sum +
      arm[i].reduce((value, axis, dim) => value + (axis - rim[index][dim]) ** 2, 0), 0);
    if (cost < distance) {
      distance = cost;
      best = indices;
    }
  }
  return best;
}

export function stitchShoulder(torso, arm, opening, side) {
  const count = opening.length;
  const hole = new Set(opening);
  const kept = [];
  for (let i = 0; i < torso.indices.length; i += 3) {
    const triangle = torso.indices.slice(i, i + 3);
    if (!triangle.every(index => hole.has(index))) kept.push(...triangle);
  }
  torso.indices = kept;

  const cap = arm.indices.splice(-count * 3);
  const end = cap.filter((_, index) => index % 3 === 2);
  arm.positions.splice(-3);
  arm.normals.splice(-3);
  arm.joints.splice(-4);
  arm.weights.splice(-4);

  const armPoints = end.map(index => point(arm.positions, index));
  const holePoints = opening.map(index => point(torso.positions, index));
  const targets = nearestRotation(armPoints, holePoints).map(index => opening[index]);
  const sign = side === "l" ? 1 : -1;
  const middle = arm.positions.length / 3;
  const seam = middle + count;
  for (const [index, target] of targets.entries()) {
    const [x, y, z] = holePoints[opening.indexOf(target)];
    const [ax, ay, az] = armPoints[index];
    const crown = Math.max(0, Math.min(1, (y - 1.35) / 0.08));
    arm.positions.push((x + ax) * 0.5 + sign * 0.006 * crown, (y + ay) * 0.5 + 0.009 * crown, (z + az) * 0.5);
    arm.joints.push(jointIndex[`shoulder_${side}`], jointIndex.chest, 0, 0);
    arm.weights.push(0.80, 0.20, 0, 0);
  }
  for (const target of targets) {
    arm.positions.push(...point(torso.positions, target));
    arm.joints.push(...torso.joints.slice(target * 4, target * 4 + 4));
    arm.weights.push(...torso.weights.slice(target * 4, target * 4 + 4));
  }
  for (const [index, vertex] of end.entries()) {
    const next = (index + 1) % count;
    arm.indices.push(vertex, middle + index, end[next], end[next], middle + index, middle + next,
      middle + index, seam + index, middle + next, middle + next, seam + index, seam + next);
  }

  const offset = torso.positions.length / 3;
  const welded = smoothNormals([...torso.positions, ...arm.positions.slice(0, seam * 3)], [
    ...torso.indices,
    ...arm.indices.map(index => index < seam ? index + offset : targets[index - seam]),
  ]);
  for (const index of [...end, ...end.map((_, i) => middle + i)]) {
    arm.normals.splice(index * 3, 3, ...point(welded, index + offset));
  }
  for (const target of targets) {
    const normal = point(welded, target);
    torso.normals.splice(target * 3, 3, ...normal);
    arm.normals.push(...normal);
  }
  return targets;
}
