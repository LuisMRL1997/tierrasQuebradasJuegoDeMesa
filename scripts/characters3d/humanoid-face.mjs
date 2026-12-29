import { centered } from "./humanoid-meshes.mjs";
import { loft, rigidSurface } from "./mesh-builder.mjs";

export function faceRings(female) {
  const jaw = female ? 0.055 : 0.069;
  const cheek = female ? 0.089 : 0.093;
  return centered("head", [
    [1.558, jaw * 0.87, 0.049, 0.007, ["neck", "head", 0.88]],
    [1.580, jaw, 0.063, 0.014],
    [1.601, jaw + 0.007, 0.075, 0.012],
    [1.626, cheek - 0.010, 0.077, 0.010],
    [1.649, cheek, 0.080, 0.006],
    [1.674, cheek + 0.003, 0.083, 0.002],
    [1.691, cheek + 0.001, 0.088, -0.003],
    [1.713, 0.093, 0.090, -0.005],
    [1.755, 0.093, 0.088, -0.009],
    [1.793, 0.080, 0.076, -0.010],
    [1.822, 0.053, 0.050, -0.010],
    [1.834, 0.025, 0.024, -0.011],
  ]);
}

const nose = [0, 0, 0, 0.012, 0.031, 0.020, 0.009, 0, 0, 0, 0, 0];
const cheek = [0, 0, 0, 0.002, 0.013, -0.003, 0.008, 0, 0, 0, 0, 0];

export function faceSection(x, z, ring, female) {
  if (z <= 0) return [x, z];
  const lowerJaw = ring < 4;
  const width = Math.sign(x) * Math.abs(x) ** (lowerJaw ? (female ? 0.88 : 0.69) : 0.93);
  const bridge = nose[ring] * Math.max(0, 1 - Math.abs(x) * 2.35) ** 1.2;
  const cheeks = cheek[ring] * Math.max(0, 1 - Math.abs(Math.abs(x) - 0.56) * 3.2);
  return [width, z ** (lowerJaw ? 0.73 : 0.90) + (bridge + cheeks) / 0.084];
}

function faceDepth(rings, female, x, y) {
  function depthAt(index) {
    const [, , z, width, depth] = rings[index];
    let previous;
    for (let side = 0; side <= 5; side++) {
      const angle = Math.PI * side / 10;
      const [px, pz] = faceSection(Math.cos(angle), Math.sin(angle), index, female);
      const point = [px * width, z + pz * depth];
      if (previous && Math.abs(x) >= point[0]) {
        const t = Math.min(1, (Math.abs(x) - point[0]) / (previous[0] - point[0]));
        return point[1] + (previous[1] - point[1]) * t;
      }
      previous = point;
    }
    return previous[1];
  }
  const upper = rings.findIndex(row => row[0] >= y);
  const lower = upper - 1;
  const t = (y - rings[lower][0]) / (rings[upper][0] - rings[lower][0]);
  return depthAt(lower) * (1 - t) + depthAt(upper) * t;
}

function relief(material, edge, center, depth) {
  const positions = [center, ...edge].flatMap(([x, y, offset]) => [x, y, depth(x, y) + offset]);
  const indices = edge.flatMap((_, index) => [0, index + 1, (index + 1) % edge.length + 1]);
  return rigidSurface(material, positions, indices, "head");
}

function faceFeature(material, depth, x, y, width, height, bulge, { curve = 0, tilt = 0, almond = false, offset = 0 } = {}) {
  const contour = Array.from({ length: 10 }, (_, side) => {
    const angle = side * Math.PI / 5;
    const horizontal = Math.cos(angle);
    const vertical = Math.sin(angle) * (almond ? 1 - 0.45 * Math.abs(horizontal) : 1);
    return [x + width * horizontal, y + height * vertical + curve * horizontal ** 2 + tilt * horizontal, offset];
  });
  return relief(material, contour, [x, y, bulge], depth);
}

function ears(m, female) {
  return [-1, 1].flatMap(sign => {
    const x = sign * (female ? 0.091 : 0.096);
    const parts = [
      loft(m.skin, [
        [1.620, x - sign * 0.005, 0.003, 0.007, 0.008, ["head"]],
        [1.633, x, 0.003, 0.012, 0.013, ["head"]],
        [1.654, x + sign * 0.004, 0, 0.014, 0.017, ["head"]],
        [1.676, x + sign * 0.004, -0.004, 0.012, 0.014, ["head"]],
        [1.687, x, -0.007, 0.006, 0.008, ["head"]],
      ], { sides: 10 }),
    ];
    const earDepth = (pointX, y) => 0.013 - 0.47 * sign * (pointX - x) - 0.29 * Math.abs(y - 1.653);
    parts.push(faceFeature(m.lip, earDepth, x + sign * 0.004, 1.655, 0.006, 0.016, 0.001, { tilt: sign * 0.003 }));
    parts.push(faceFeature(m.skin, earDepth, x + sign * 0.001, 1.649, 0.004, 0.010, 0.003));
    return parts;
  });
}

export function faceFeatures(m, female) {
  const rings = faceRings(female);
  const depth = (x, y) => faceDepth(rings, female, x, y);
  const skin = [ ...ears(m, female) ];
  const eyes = [];
  const lipWidth = female ? 0.029 : 0.031;
  skin.push(
    faceFeature(m.lip, depth, 0, 1.604, lipWidth, female ? 0.0039 : 0.0033, 0.006, { curve: 0.004 }),
    faceFeature(m.lip, depth, 0, 1.598, lipWidth * 0.90, 0.0044, 0.008, { curve: 0.007 }),
  );
  for (const sign of [-1, 1]) {
    const x = sign * 0.042;
    const y = 1.676;
    const eyeSlope = sign * (female ? 0.0033 : 0.0017);
    const irisDepth = (px, py) => depth(px, py) + 0.009 * Math.max(0, 1 - Math.abs(px - x) / 0.022 - Math.abs(py - y) / 0.009);
    skin.push(
      faceFeature(m.lip, depth, sign * 0.011, 1.641, 0.0052, 0.0026, 0.003, { tilt: sign * 0.001 }),
      faceFeature(m.lip, depth, x - sign * 0.002, 1.695, 0.022, female ? 0.0025 : 0.0035, 0.005,
        { curve: -0.0025, tilt: eyeSlope, almond: true }),
    );
    eyes.push(
      faceFeature(m.skin, depth, x, y, 0.024, 0.0105, 0.010, { tilt: eyeSlope, almond: true, offset: 0.003 }),
      faceFeature(m.sclera, depth, x, y, 0.0195, 0.0072, 0.013, { tilt: eyeSlope, almond: true, offset: 0.006 }),
      faceFeature(m.iris, irisDepth, x - sign * 0.0015, y, 0.0073, 0.0070, 0.010, { offset: 0.007 }),
      faceFeature(m.pupil, irisDepth, x - sign * 0.0015, y, 0.0031, 0.0039, 0.013, { offset: 0.009 }),
    );
  }
  return { skin, eyes };
}
