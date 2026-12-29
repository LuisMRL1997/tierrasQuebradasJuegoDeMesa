import { faceFeatures, faceRings, faceSection } from "./humanoid-face.mjs";
import { centered, limbRings, pelvisRings, sides, tailored, torsoRings } from "./humanoid-meshes.mjs";
import { combineSurfaces, loft, splitLoft } from "./mesh-builder.mjs";

const trunkSides = 20;
const limbSides = 14;
const ringY = (row, y) => [y, ...row.slice(1)];

function trunk(female, m) {
  const pelvis = pelvisRings(female).slice(0, -1);
  const torso = torsoRings(female);
  const neck = centered("neck", [
    [1.477, 0.059, 0.054, -0.006, ["chest", "neck", 0.68]],
    [1.505, female ? 0.048 : 0.053, female ? 0.044 : 0.049, -0.005, ["neck"]],
    [1.535, female ? 0.047 : 0.051, 0.045, -0.002, ["neck", "head", 0.44]],
  ]);
  const head = faceRings(female);
  const collar = torso.length + pelvis.length - 1;
  const jaw = collar + neck.length + 1;
  const rings = [...pelvis, ...torso, ...neck, ...head];
  const shape = (x, z, index) => {
    if (index >= jaw) return faceSection(x, z, index - jaw, female);
    if (index > collar) return [x, z];
    const [px, pz] = tailored(x, z);
    if (index < pelvis.length) {
      const seat = Math.max(0, 1 - Math.abs(Math.abs(x) - 0.46) * 2);
      return [px, pz - Math.max(0, -z) * seat * (index === 0 ? 0.03 : 0.09)];
    }
    const chest = index - pelvis.length;
    const relief = Math.max(0, 1 - 2.2 * Math.abs(Math.abs(x) - 0.52));
    const front = Math.max(0, z);
    const back = Math.max(0, -z);
    if (chest === 3 || chest === 4) {
      return [px, pz + relief * (front * (female ? 0.055 : 0.09) - back * 0.13)];
    }
    if (chest === 5) return [px, pz, Math.abs(x) * 0.014 + front * 0.004];
    return [px, pz];
  };
  const [hips, ribcage, throat, skull] = splitLoft(m.skin, rings,
    [pelvis.length, collar, jaw, rings.length - 1], { sides: trunkSides, shape });
  const face = faceFeatures(m, female);
  return {
    body_head: combineSurfaces([skull, ...face.skin]),
    body_eyes: combineSurfaces(face.eyes),
    body_neck: [throat],
    body_torso: [ribcage],
    body_pelvis: [hips],
  };
}

function arm(female, side, m, body) {
  const sign = side === "l" ? 1 : -1;
  const hand = limbRings("hand", side, female).slice(0, -1);
  hand[0] = [hand[0][0] + 0.001, hand[0][1], hand[0][2], 0.015, 0.017, hand[0][5]];
  hand[1] = [hand[1][0], hand[1][1], hand[1][2], female ? 0.022 : 0.025, 0.024, hand[1][5]];
  const forearm = limbRings("forearm", side, female).slice(1, -1);
  const upperArm = limbRings("upper_arm", side, female).slice(1);
  const shoulder = upperArm.at(-1);
  upperArm.push([shoulder[0] + 0.011, shoulder[1] - sign * 0.038, shoulder[2], 0.025, 0.036, [`shoulder_${side}`]]);
  const rings = [...hand, ...forearm, ...upperArm];
  const [palm, radius, humerus] = splitLoft(m.skin, rings, [hand.length - 1, hand.length + forearm.length, rings.length - 1], {
    sides: limbSides,
    shape: (x, z, ring) => {
      const [px, pz] = tailored(x, z);
      if (ring < 2) return [px, pz, -sign * x * 0.004];
      if (ring === hand.length + forearm.length + 2) return [px, pz + Math.max(z, 0) * 0.08];
      return [px, pz];
    },
  });
  const [, x, z] = hand[2];
  const thumb = loft(m.skin, [
    [hand[2][0] - 0.023, x - sign * 0.019, z + 0.026, 0.009, 0.008, [`hand_${side}`]],
    [hand[2][0] - 0.009, x - sign * 0.027, z + 0.026, 0.011, 0.011, [`hand_${side}`]],
    [hand[2][0] + 0.012, x - sign * 0.023, z + 0.017, 0.013, 0.013, [`hand_${side}`]],
    [hand[2][0] + 0.030, x - sign * 0.012, z + 0.010, 0.012, 0.014, [`hand_${side}`]],
  ], { sides: 8 });
  body[`body_upper_arm_${side}`] = [humerus];
  body[`body_forearm_${side}`] = [radius];
  body[`body_hand_${side}`] = combineSurfaces([palm, thumb]);
}

function leg(female, side, m, body) {
  const sign = side === "l" ? 1 : -1;
  const foot = limbRings("foot", side, female).slice(0, -1);
  const shin = limbRings("shin", side, female).slice(1, -1);
  const thigh = limbRings("thigh", side, female).slice(1);
  const hip = thigh.at(-1);
  thigh.push([hip[0] + 0.018, hip[1] - sign * 0.017, hip[2], 0.071, 0.080, ["pelvis", `thigh_${side}`, 0.23]]);
  const rings = [...foot, ...shin, ...thigh];
  const [shoe, calf, femur] = splitLoft(m.skin, rings, [foot.length - 1, foot.length + shin.length, rings.length - 1], {
    sides: limbSides,
    shape: (x, z, ring) => {
      const [px, pz] = tailored(x, z);
      if (ring < 3) {
        const arch = Math.max(0, -sign * x) * (1 - Math.abs(z));
        return [px * (z > 0 ? 1 : 0.76), pz, (ring === 0 ? 0.013 * arch : 0) + sign * x * z * 0.003];
      }
      if (ring === foot.length + shin.length) return [px, pz + Math.max(0, z) * 0.15];
      return [px, pz];
    },
  });
  body[`body_thigh_${side}`] = [femur];
  body[`body_shin_${side}`] = [calf];
  body[`body_foot_${side}`] = [shoe];
}

export function bodyMeshes(female, material) {
  const result = trunk(female, material);
  const limbs = {};
  for (const side of sides) {
    arm(female, side, material, limbs);
    leg(female, side, material, limbs);
  }
  return { ...result, ...limbs };
}
