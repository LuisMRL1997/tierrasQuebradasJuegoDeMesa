import { centered } from "./humanoid-meshes.mjs";
import { loft, rigidSurface } from "./mesh-builder.mjs";

export function faceRings(female) {
  const jaw = female ? 0.067 : 0.078;
  const cheek = female ? 0.090 : 0.096;
  return centered("head", [
    [1.549, jaw * 0.90, 0.057, 0.008, ["neck", "head", 0.88]],
    [1.573, jaw, 0.069, 0.013],
    [1.601, jaw + 0.006, 0.078, 0.009],
    [1.626, cheek - 0.010, 0.079, 0.007],
    [1.639, cheek - 0.004, 0.080, 0.006],
    [1.651, cheek, 0.081, 0.005],
    [1.662, cheek + 0.001, 0.083, 0.003],
    [1.680, cheek + 0.002, 0.087, 0.001],
    [1.697, cheek, 0.090, -0.001],
    [1.715, 0.093, 0.091, -0.005],
    [1.755, 0.093, 0.088, -0.009],
    [1.793, 0.080, 0.076, -0.010],
    [1.822, 0.053, 0.050, -0.010],
    [1.834, 0.025, 0.024, -0.011],
  ]);
}

const nose = [0, 0, 0, 0.003, 0.020, 0.044, 0.039, 0.031, 0.023, 0.012, 0, 0, 0, 0];
const cheek = [0, 0, 0, 0.002, 0.005, 0.005, 0.005, 0.006, 0.011, 0, 0, 0, 0, 0];

export function faceSection(x, z, ring, female) {
  if (z <= 0) return [x, z];
  const lowerJaw = ring < 4;
  const nasalRings = ring >= 3 && ring <= 9;
  const width = Math.sign(x) * Math.abs(x) ** (lowerJaw ? (female ? 0.77 : 0.65) : nasalRings ? 1.35 : 0.93);
  const spread = ring === 4 || ring === 5 ? 0.23 : 0.16;
  const bridge = nose[ring] * Math.exp(-((width / spread) ** 2));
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
  const skin = ears(m, female);
  const eyes = [];
  const lipWidth = female ? 0.029 : 0.031;
  skin.push(
    faceFeature(m.lip, depth, 0, 1.604, lipWidth, female ? 0.0039 : 0.0033, 0.006, { curve: 0.004 }),
    faceFeature(m.lip, depth, 0, 1.598, lipWidth * 0.90, 0.0044, 0.008, { curve: 0.007 }),
  );
  for (const sign of [-1, 1]) {
    const x = sign * 0.043;
    const y = 1.677;
    const eyeSlope = sign * (female ? 0.0033 : 0.0017);
    const eyePlane = (px, py) => Math.max(depth(px, py) + 0.001, 0.090 - 0.44 * (Math.abs(px) - 0.042));
    const irisDepth = (px, py) => eyePlane(px, py) + 0.007 * Math.max(0, 1 - Math.abs(px - x) / 0.025 - Math.abs(py - y) / 0.011);
    skin.push(
      faceFeature(m.lip, depth, sign * 0.012, 1.639, 0.0034, 0.0018, 0.0016, { tilt: sign * 0.0015 }),
      faceFeature(m.lip, depth, x, 1.701, 0.025, female ? 0.0031 : 0.0042, 0.007,
        { curve: -0.004, tilt: eyeSlope, almond: true, offset: 0.004 }),
    );
    eyes.push(
      faceFeature(m.skin, eyePlane, x, y, 0.027, 0.0125, 0.009, { tilt: eyeSlope, almond: true }),
      faceFeature(m.sclera, eyePlane, x, y, 0.0225, 0.0088, 0.010, { tilt: eyeSlope, almond: true, offset: 0.003 }),
      faceFeature(m.iris, irisDepth, x - sign * 0.002, y, 0.0082, 0.0080, 0.006, { offset: 0.005 }),
      faceFeature(m.pupil, irisDepth, x - sign * 0.002, y, 0.0039, 0.0045, 0.008, { offset: 0.007 }),
    );
  }
  return { skin, eyes };
}
