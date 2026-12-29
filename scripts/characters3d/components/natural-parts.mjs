const offset = (origin, vector, fraction = 1) => origin.map((value, axis) => value + vector[axis] * fraction);

export function horn(loft, material, joint, origin, reach, curl, radius) {
  const tip = offset(origin, reach);
  return loft(material, [
    [...origin, radius, radius * 0.85, joint],
    [...offset(offset(origin, reach, 0.48), curl), radius * 0.70, radius * 0.59, joint],
    [...tip, radius * 0.055, radius * 0.055, joint],
  ], { sides: 8 });
}

export function spine(loft, material, joint, origin, reach, width) {
  return loft(material, [
    [...origin, width, width * 1.35, joint],
    [...offset(origin, reach, 0.53), width * 0.54, width * 0.88, joint],
    [...offset(origin, reach), width * 0.05, width * 0.05, joint],
  ], { sides: 5, flat: true });
}

export function claw(loft, material, joint, origin, side, size) {
  return horn(loft, material, joint, origin, [side * size * 0.25, -size * 0.57, size],
    [0, size * 0.21, size * 0.14], size * 0.28);
}

export function fang(loft, material, joint, origin, size) {
  return horn(loft, material, joint, origin, [0, -size, size * 0.14], [0, 0, size * 0.19], size * 0.25);
}

export function plate(loft, material, joint, center, [width, height, length]) {
  return loft(material, [
    [...offset(center, [0, 0, -length]), width * 0.16, height * 0.35, joint],
    [...offset(center, [0, 0, -length * 0.38]), width, height * 0.96, joint],
    [...offset(center, [0, 0, length * 0.54]), width * 0.90, height, joint],
    [...offset(center, [0, 0, length]), width * 0.62, height * 0.29, joint],
  ], { sides: 12 });
}
