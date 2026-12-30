const tau = 2 * Math.PI;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const ease = (from, to, time) => {
  const t = clamp((time - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};
const pulse = (time, start, peak, end) => ease(start, peak, time) * (1 - ease(peak, end, time));
const rotate = (angle, axis = 0) => {
  const quaternion = [0, 0, 0, Math.cos(angle / 2)];
  quaternion[axis] = Math.sin(angle / 2);
  return quaternion;
};

function solveLeg(pose, { id, y, bend, front, base }, offset, lift, reach, fold) {
  const first = Math.hypot(0.47, bend);
  const second = Math.hypot(front ? 0.55 : 0.47, bend);
  const dy = y + offset - (0.10 + lift);
  const distance = clamp(Math.hypot(dy, reach), 0.05, first + second - 0.0001);
  const target = Math.atan2(reach, dy);
  const firstRest = Math.atan2(bend, 0.47);
  const secondRest = Math.atan2(-bend, front ? 0.55 : 0.47);
  const sign = Math.sign(bend);
  const angle = target + sign * Math.acos(clamp((first ** 2 + distance ** 2 - second ** 2) / (2 * first * distance), -1, 1));
  const secondAngle = Math.atan2(Math.sin(target) * distance - Math.sin(angle) * first,
    Math.cos(target) * distance - Math.cos(angle) * first);
  pose[base] = rotate(fold);
  pose[`upper_${id}`] = rotate(firstRest - angle - fold);
  pose[`lower_${id}`] = rotate(angle - secondAngle + secondRest - firstRest);
  pose[`paw_${id}`] = rotate(secondAngle - secondRest);
}

function quadrupedPose(time, limbs, { height = 0, shift = 0, neck = 0, head = 0, jaw = 0, still = false, foot = () => [0, 0] } = {}) {
  const wave = still ? 0 : Math.sin(time * tau);
  const pose = {
    root: [0, height, shift],
    neck: rotate(neck),
    head: rotate(head),
    jaw: rotate(jaw),
    tail_1: rotate(0.17 * wave, 1),
    tail_2: rotate(0.23 * wave, 1),
    tail_3: rotate(0.27 * wave, 1),
  };
  for (const limb of limbs) {
    const [lift, reach] = foot(limb);
    solveLeg(pose, limb, height, lift, reach - shift, (reach - shift) * -0.25);
  }
  return pose;
}

function gait(time, limbs, fast) {
  const offsets = fast ? { fl: 0.50, fr: 0.65, bl: 0, br: 0.15 } : { fl: 0.25, fr: 0.75, bl: 0, br: 0.5 };
  const stride = fast ? 0.36 : 0.21;
  const stance = fast ? 0.43 : 0.66;
  return quadrupedPose(time, limbs, {
    height: (fast ? -0.108 : -0.045) + Math.cos(tau * (time * 2 + 0.11)) * (fast ? 0.029 : 0.013),
    neck: Math.sin(tau * time * 2) * (fast ? 0.16 : 0.052),
    head: Math.sin(tau * time * 2) * -0.06,
    foot({ id }) {
      const phase = (time + offsets[id]) % 1;
      if (phase < stance) return [0, stride * (1 - 2 * phase / stance)];
      const swing = (phase - stance) / (1 - stance);
      return [(fast ? 0.29 : 0.17) * Math.sin(Math.PI * swing) ** 2, stride * (2 * ease(0, 1, swing) - 1)];
    },
  });
}

export const creatureClips = {
  idle: {
    duration: 2.4,
    pose: (t, limbs) => quadrupedPose(t, limbs, {
      height: -0.008 * (1 - Math.cos(t * tau)),
      neck: -0.025 * Math.sin(t * tau),
      head: 0.026 * Math.sin(t * tau),
    }),
  },
  walk: { duration: 1.16, pose: (t, limbs) => gait(t, limbs, false) },
  run: { duration: 0.68, pose: (t, limbs) => gait(t, limbs, true) },
  attack_bite: {
    duration: 1.18,
    pose(t, limbs) {
      const windup = pulse(t, 0, 0.23, 0.39);
      const snap = pulse(t, 0.24, 0.48, 0.93);
      return quadrupedPose(t, limbs, {
        height: -0.13 * snap - 0.028 * windup, shift: 0.18 * snap - 0.10 * windup,
        neck: 0.30 * snap - 0.16 * windup, head: -0.21 * snap,
        jaw: 0.71 * pulse(t, 0.13, 0.37, 0.49),
        foot: ({ front }) => [0, front ? 0.12 * snap : 0],
      });
    },
  },
  attack_claw: {
    duration: 1.15,
    pose(t, limbs) {
      const windup = pulse(t, 0.02, 0.33, 0.56);
      const swipe = pulse(t, 0.26, 0.57, 0.88);
      return quadrupedPose(t, limbs, {
        height: -0.13 * swipe - 0.075 * windup, shift: 0.12 * swipe,
        neck: -0.21 * windup + 0.20 * swipe, head: 0.14 * windup,
        foot: ({ id }) => id === "fr" ? [0.56 * windup + 0.12 * swipe, 0.44 * swipe - 0.10 * windup] : [0, 0],
      });
    },
  },
  hit: {
    duration: 0.74,
    pose(t, limbs) {
      const flinch = pulse(t, 0.01, 0.22, 0.90);
      return quadrupedPose(t, limbs, {
        height: -0.15 * flinch, shift: -0.12 * flinch, neck: -0.30 * flinch, head: 0.44 * flinch,
        jaw: 0.19 * flinch,
        foot: ({ id }) => id === "fl" ? [0.16 * flinch, -0.10 * flinch] : [0, 0],
      });
    },
  },
  death: {
    duration: 1.65,
    pose(t, limbs) {
      const buckle = ease(0.05, 0.83, t);
      const settle = ease(0.44, 1, t);
      return quadrupedPose(t, limbs, {
        height: -0.57 * buckle, shift: -0.09 * buckle,
        neck: 0.43 * settle, head: 0.31 * settle, jaw: 0.20 * settle, still: true,
        foot: ({ front }) => [0, (front ? -0.24 : 0.24) * buckle],
      });
    },
  },
};
