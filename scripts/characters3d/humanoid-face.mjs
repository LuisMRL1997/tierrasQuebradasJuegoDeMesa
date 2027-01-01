import { sculptNose } from "./humanoid-nose.mjs";
import { centered } from "./humanoid-meshes.mjs";
import { loft, rigidSurface } from "./mesh-builder.mjs";

export function faceRings(female) {
  const jaw = female ? 0.058 : 0.067;
  const cheek = female ? 0.085 : 0.091;
  return centered("head", [
    [1.548, jaw * .82, .057, -.004, ["neck", "head", .88]],
    [1.555, jaw * .85, .071, .005],
    [1.567, jaw * .94, .078, .010],
    [1.583, jaw * 1.03, .077, .011],
    [1.601, jaw + 0.009, 0.078, 0.009],
    [1.626, cheek - 0.008, 0.079, 0.007],
    [1.639, cheek - 0.004, 0.080, 0.006],
    [1.651, cheek, 0.081, 0.005],
    [1.662, cheek + 0.001, 0.083, 0.003],
    [1.680, cheek + 0.002, 0.084, 0.001],
    [1.697, cheek, 0.093, -0.001],
    [1.715, 0.093, 0.091, -0.005],
    [1.746, 0.091, 0.086, -0.009],
    [1.772, 0.078, 0.073, -0.010],
    [1.791, 0.051, 0.048, -0.010],
    [1.800, 0.022, 0.022, -0.011],
  ]);
}

const cheek = [0, 0, 0, 0.002, 0.005, 0.005, 0.005, 0.006, 0.006, 0, 0, 0, 0, 0];

export function faceSection(x, z, ring, female) {
  // El ángulo mandibular asciende hacia la oreja. La barbilla se
  // proyecta hacia delante, separada de la inserción de la garganta.
  const rise = [ .017,.021,.022,.020,.015,.007,.003 ][ring] ?? 0;
  const lift = rise*(z<0 ? 1-.35*z : 1-z**1.5);
  if (z <= 0) return [x, z, lift];
  // Dos anillos de transición bajo la barbilla, antes del perfil nasal.
  const lowerJaw = ring < 6;
  const feature = Math.max(0,ring-2);
  const nasalRings = feature >= 3 && feature <= 9;
  const width = Math.sign(x) * Math.abs(x) ** (lowerJaw ? (female ? 1.06 : 0.98) : nasalRings ? 1.26 : 0.93);
  const cheeks = cheek[feature] * Math.max(0, 1 - Math.abs(Math.abs(x) - 0.56) * 3.2);
  const chin = (ring === 2 ? .016 : ring === 3 ? .01 : 0)*z**6;
  // Hundir la órbita bajo el arco de la ceja sin desplazar el puente nasal.
  const socket = Math.exp(-(((Math.abs(width)-.40)/.29)**2));
  const relief = (ring === 9 ? -.056 : ring === 8 ? -.022 : ring === 10 ? .024 : 0)*socket;
  return [width, relief + z ** (lowerJaw ? 0.91 : 0.90) + cheeks / 0.084 + chin, lift];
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
  const contour = Array.from({ length: 20 }, (_, side) => {
    const angle = side * Math.PI / 10;
    const horizontal = Math.cos(angle);
    const vertical = Math.sin(angle) * (almond ? 1 - 0.30 * Math.abs(horizontal) : 1);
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

// Un solo contorno con una comisura común y relieve a cada lado del cierre.
function mouth(material,depth,female) {
  const positions = [], indices = [];
  for (let i=0;i<=24;i++) {
    const t = i/12-1;
    const x = t*(female ? .027 : .029);
    const line = 1.602 + .0017*t*t;
    const taper = 1-.96*t*t;
    const arch = Math.exp(-(((Math.abs(t)-.32)/.23)**2));
    const h = taper*(female ? .0083 : .0067);
    const rows = [[-h,.001],[-h*.56,.0037],[0,.0026],[h*.38,.0038],[h*(.70+.29*arch),.001]];
    for (const [j,[dy,dz]] of rows.entries()) {
      const y = line+dy;
      const v = positions.length/3;
      positions.push(x,y,depth(x,y)+.0011+taper*dz*1.13);
      if (i && j) indices.push(v-6,v-1,v,v-6,v,v-5);
    }
  }
  return rigidSurface(material,positions,indices,"head");
}

export function faceFeatures(m, female) {
  const rings = faceRings(female);
  const depth = (x, y) => faceDepth(rings, female, x, y);
  const skin = [...ears(m, female), sculptNose(m.skin,female,depth)];
  const eyes = [];
  skin.push(mouth(m.lip,depth,female));
  for (const sign of [-1, 1]) {
    const x = sign * 0.035;
    const y = 1.679;
    const eyeSlope = sign * (female ? 0.0024 : 0.0007);
    const eyePlane = (px, py) => depth(px, py) + .001;
    const irisDepth = (px, py) => eyePlane(px, py) + .0025;
    skin.push(
      faceFeature(m.lip, depth, x, (female ? 1.704 : 1.701) + sign*.0013, 0.026, female ? 0.0033 : 0.0053, 0.006,
        { curve: -.005, tilt: eyeSlope + sign*(female ? -.0022 : .001), almond: true, offset: .005 }),
    );
    eyes.push(
      faceFeature(m.lip, eyePlane, x, y+.0015, .021, .0092, .002, { tilt: eyeSlope, almond: true, offset: .0012 }),
      faceFeature(m.sclera, eyePlane, x, y, 0.0195, 0.0076, 0.0036, { tilt: eyeSlope, almond: true, offset: 0.0016 }),
      faceFeature(m.iris, irisDepth, x - sign * 0.0016, y, 0.0082, 0.0072, 0.002, { offset: 0.0016 }),
      faceFeature(m.pupil, irisDepth, x - sign * 0.0016, y, 0.0051, 0.0051, 0.0028, { offset: 0.0024 }),
      faceFeature(m.sclera, irisDepth, x-.002-sign*.0016, y+.002, .0022, .0022, .0035, {offset:.0032}),
    );
  }
  return { skin, eyes };
}

// El abanico de triángulos de la nariz sesga la luz hacia una mejilla.
// Reconstruir la pendiente a ambos lados con el mismo perfil de profundidad.
export function softenFace(skull, female) {
  const rings = faceRings(female);
  for (let i = 0; i < skull.positions.length; i += 3) {
    const [x, y, z] = skull.positions.slice(i, i + 3);
    if (z < .025 || y > 1.755 || y < 1.56 || (y<1.617 && z<.067)) continue;
    if (y < 1.59) {
      const nx = x * 14;
      const ny = Math.min(-.12, (y - 1.586) * 18);
      const length = Math.hypot(nx, ny, 1);
      skull.normals.splice(i, 3, nx / length, ny / length, 1 / length);
      continue;
    }
    const depth = (dx, dy) => faceDepth(rings, female, x + dx, y + dy);
    const dx = (depth(-.012, 0) - depth(.012, 0)) / .024;
    const dy = (depth(0, -.017) - depth(0, .017)) / .034;
    const nx = dx * .52 + x * 5;
    const ny = dy * .64;
    const length = Math.hypot(nx, ny, 1);
    skull.normals[i] = nx / length;
    skull.normals[i+1] = ny / length;
    skull.normals[i+2] = 1 / length;
  }
}
