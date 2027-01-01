import { handShape, digitPoses } from "./humanoid-hands.mjs";
import { bareFoot, footSection } from "./humanoid-footwear.mjs";
import { legProfiles } from "./humanoid-legs.mjs";
import { softenFace, faceFeatures, faceRings, faceSection } from "./humanoid-face.mjs";
import { centered, limbRings, pelvisRings, sides, tailored, torsoRings } from "./humanoid-meshes.mjs";
import { stitchShoulder } from "./humanoid-shoulders.mjs";
import { combineSurfaces, splitLoft } from "./mesh-builder.mjs";

const trunkSides = 20;
const limbSides = 14;

function trunk(female, m) {
  const pelvis = pelvisRings(female).slice(0, -1);
  const torso = torsoRings(female);
  torso[4][3] += 0.006;
  torso[5][0] = 1.427;
  torso[5][3] += 0.008;
  torso[6][0] = 1.468;
  torso[6][3] = 0.075;
  const neck = centered("neck", [
    [1.484, female ? 0.063 : 0.071, 0.059, -0.006, ["chest", "neck", 0.59]],
    [1.509, female ? .050 : .059, .051, -.014, ["neck"]],
    [1.531, female ? .045 : .054, .048, -.015, ["neck", "head", 0.44]],
    [1.542, female ? .045 : .053, .050, -.012, ["neck", "head", .67]],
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
    if (chest === 5) return [px, pz, back * 0.013 - Math.abs(x) * 0.009];
    return [px, pz];
  };
  const [hips, ribcage, throat, skull] = splitLoft(m.skin, rings,
    [pelvis.length, collar, jaw, rings.length - 1], { sides: trunkSides, shape });
  function vertex(ringIndex, sector) {
    const angle = 2 * Math.PI * ((sector + trunkSides) % trunkSides) / trunkSides;
    const [px, pz, lift = 0] = shape(Math.cos(angle), Math.sin(angle), ringIndex);
    const [y, x, z, width, depth] = rings[ringIndex];
    const target = [x + px * width, y + lift, z + pz * depth];
    const offset = ribcage.positions.findIndex((_, index) => index % 3 === 0 &&
      target.every((value, axis) => ribcage.positions[index + axis] === value));
    if (offset < 0) throw new Error("No se encontró el borde del hombro.");
    return offset / 3;
  }
  const openings = Object.fromEntries(sides.map((side, i) => {
    const start = i * trunkSides / 2 - 3;
    const upper = Array.from({ length: 7 }, (_, j) => vertex(collar - 1, start + j));
    const lower = Array.from({ length: 7 }, (_, j) => vertex(collar - 2, start + j));
    return [side, [...upper, ...lower.reverse()]];
  }));
  softenFace(skull, female);
  // El primer anillo de la mandíbula también pertenece al cuello.
  for (let i = 0; i < throat.positions.length; i += 3) {
    const index = skull.positions.findIndex((x, j) => j % 3 === 0 &&
      x === throat.positions[i] && skull.positions[j+1] === throat.positions[i+1] &&
      skull.positions[j+2] === throat.positions[i+2]);
    if (index >= 0) throat.normals.splice(i, 3, ...skull.normals.slice(index, index+3));
  }
  const face = faceFeatures(m, female);
  return { openings, body: {
    body_head: combineSurfaces([skull, ...face.skin]),
    body_eyes: combineSurfaces(face.eyes),
    body_neck: [throat],
    body_torso: [ribcage],
    body_pelvis: [hips],
  } };
}

function arm(female, side, m, body, torso, opening) {
  const sign = side === "l" ? 1 : -1;
  const shape = handShape(side,female);
  const hand = shape.palm;
  const forearm = limbRings("forearm", side, female).slice(1, -1);
  const upperArm = limbRings("upper_arm", side, female).slice(1);
  const shoulder = upperArm.at(-1);
  upperArm[upperArm.length - 1] = [1.403, shoulder[1] + sign * 0.028, shoulder[2],
    female ? 0.039 : 0.043, female ? 0.045 : 0.049, shoulder[5]];
  const rings = [...hand, ...forearm, ...upperArm];
  const [palm, radius, humerus] = splitLoft(m.skin, rings, [hand.length - 1, hand.length + forearm.length, rings.length - 1], {
    sides: limbSides,
    shape: (x, z, ring) => {
      const [px, pz] = tailored(x, z);
      if (ring < 2) return [px, pz, -sign * x * 0.004];
      if (ring === rings.length - 1) return [px, pz, sign * x * 0.010 - 0.024 * x * x];
      if (ring === hand.length + forearm.length + 2) return [px, pz + Math.max(z, 0) * 0.08];
      return [px, pz];
    },
  });
  stitchShoulder(torso, humerus, opening, side);
  body[`body_upper_arm_${side}`] = [humerus];
  body[`body_forearm_${side}`] = [radius];
  body[`body_hand_${side}`] = [palm];
  Object.assign(body, digitPoses(`body_hand_${side}`, m.skin, side, female));
}

function leg(female, side, m, body) {
  const sign = side === "l" ? 1 : -1;
  const foot = bareFoot(side);
  const {calf:shin,thigh} = legProfiles(side);
  const hip = thigh.at(-1);
  thigh.push([hip[0] + 0.018, hip[1] - sign * 0.017, hip[2], 0.071, 0.080, ["pelvis", `thigh_${side}`, 0.23]]);
  const rings = [...foot, ...shin, ...thigh];
  const [shoe, calf, femur] = splitLoft(m.skin, rings, [foot.length - 1, foot.length + shin.length, rings.length - 1], {
    sides: limbSides,
    shape: (x, z, ring) => {
      const [px, pz] = tailored(x, z);
      if (ring < foot.length-2) {
        const [u,v] = footSection(x,z,sign);
        const arch = Math.max(0, -sign * x) * (1 - Math.abs(z));
        return [u, v, (ring === 0 ? 0.013 * arch : 0) + sign * x * z * 0.003];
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
  const { body, openings } = trunk(female, material);
  const limbs = {};
  for (const side of sides) {
    arm(female, side, material, limbs, body.body_torso[0], openings[side]);
    leg(female, side, material, limbs);
  }
  return { ...body, ...limbs };
}
