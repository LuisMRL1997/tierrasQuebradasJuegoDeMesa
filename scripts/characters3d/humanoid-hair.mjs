import { strand, styleLocks, beardLocks } from "./humanoid-locks.mjs";
import { centered } from "./humanoid-meshes.mjs";
import { roundedLoft as loft } from "./rounded-loft.mjs";
import { combineSurfaces, smoothNormals } from "./mesh-builder.mjs";

function locks(m, long) {
  return [-1, 1].flatMap(sign => (long ? [0, 1] : [0]).map(index => {
    const bend = index * 0.020;
    return loft(m.hair, [
      [long ? 1.355 + bend * 2 : 1.646, sign * (0.104 - bend), long ? -0.139 : -0.034, 0.007, 0.008,
        long ? ["head", "chest", 0.48] : ["head"]],
      [long ? 1.408 + bend : 1.687, sign * (0.108 - bend), long ? -0.108 : -0.012, 0.019, 0.025,
        long ? ["head", "chest", 0.36] : ["head"]],
      [long ? 1.524 : 1.752, sign * (0.091 - bend), long ? -0.073 : 0.009, 0.024, 0.031, ["head", "neck", long ? 0.17 : 0]],
      [1.786, sign * (0.052 - bend), -0.027, 0.025, 0.037, ["head"]],
    ], { sides: 8, shape: (x, z) => [x, z, sign * x * 0.011] });
  }));
}

function haircut(id, m) {
  const close = ["crop", "crest"].includes(id);
  const hairline = 1.693;
  const parts = [
    loft(m.hair, centered("head", [
      [hairline, .094, .084, -.002],
      [1.718, .105, .105, -.010],
      [1.752, 0.108, 0.108, -0.014],
      [1.784, 0.098, 0.104, -0.011],
      [1.820, 0.082, 0.084, -0.006],
      [1.844, 0.057, 0.063, -0.006],
      [1.852, 0.031, 0.036, -0.009],
      [close ? 1.842 : 1.854, 0.008, 0.010, -0.011],
    ]), {
      sides: 24,
      cap: [false, true],
      shape: (x, z, ring, angle) => {
        const wave = 1 + Math.cos(7 * angle + ring * 0.42) * 0.017;
        const swept = Math.max(0, z) * (0.019 * Math.sin(3 * angle + 0.8) + 0.012 * x);
        const edge = ring === 0 ? 0.058 * z - .011 * Math.max(0,z)**2 + swept * .4 : ring === 1 ? .04 * z - .008 * Math.max(0,z)**2 + swept * .4 : swept * .15;
        const size = close ? .963 : wave;
        const crown = ring === 7 ? 0 : close ? -.012 * ring / 7 : .003 * x * (7-ring)/7;
        return [x * size, z * size, edge + (ring === 0 ? -.016 * Math.max(0,-z) : 0) + crown];
      },
    }),
  ];
  if (["plaits","knot","ponytail","long","braid"].includes(id)) {
    for (const sign of [-1,1]) {
      for (let i=0; i<5; i++) {
        const x = sign*(10+i*17);
        const z = 90-i*i*2.8;
        parts.push(strand(m.hair, [
          [1742-i*6, x+sign*14,z-4,5,7],
          [1753-i*5,x+sign*8,z,15,13],[1788-i*3,x-5,z-7,22,20],
          [1822-i*2,x*.76-8,z*.61,21,26],[1846-i*3,x*.44-5,5,14,22],
        ]));
      }
      parts.push(strand(m.hair, [
        [1616,sign*83,64,3],[1667,sign*90,65,10,12],[1726,sign*83,52,13,16],[1787,sign*64,25,17,19],
      ]));
    }
  }
  if (id === "long") {
    parts.push(loft(m.hair, centered("head", [
      [1.354, 0.124, 0.053, -0.123, ["head", "chest", 0.50]],
      [1.429, 0.119, 0.058, -0.103, ["head", "chest", 0.38]],
      [1.535, 0.104, 0.062, -0.079, ["head", "neck", 0.23]],
      [1.651, 0.103, 0.067, -0.065],
      [1.729, 0.089, 0.062, -0.052],
    ]), { sides: 16, shape: (x, z, ring, theta) => [
      x, z * (1 + 0.12 * Math.cos(theta * 7 + ring * 0.4)), ring < 2 ? 0.017 * Math.cos(theta * 3) : 0,
    ] }));
  }
  if (["short","long"].includes(id)) parts.push(...locks(m, id === "long"));
  else parts.push(...styleLocks(id, m));
  if (id === "ponytail") {
    parts.push(loft(m.hair, centered("head", [
      [1.437, 0.007, 0.006, -0.173, ["head", "neck", 0.38]],
      [1.474, 0.017, 0.016, -0.185, ["head", "neck", 0.31]],
      [1.522, 0.025, 0.022, -0.183, ["head", "neck", 0.21]],
      [1.574, 0.035, 0.031, -0.174, ["head", "neck", 0.10]],
      [1.635, 0.038, 0.039, -0.152],
      [1.702, 0.024, 0.027, -0.119],
      [1.727, 0.023, 0.025, -0.101],
    ]), { sides: 12, shape: (x, z, ring, theta) => [x * (1 + 0.08 * Math.cos(theta * 4 + ring * 0.22)), z] }));
    parts.push(loft(m.trim, centered("head", [
      [1.692, 0.027, 0.027, -0.126],
      [1.713, 0.027, 0.031, -0.111],
    ]), { sides: 9 }));
  }
  // Acercar la coronilla al cráneo sin mover las patillas ni las puntas largas.
  // Por encima de la base del peinado, conservar la altura propia del moño y la cresta.
  for (const part of parts) {
    const {positions,indices} = part;
    for (let i=1;i<positions.length;i+=3) {
      const height = Math.max(0,positions[i]-1.715);
      positions[i] -= Math.min(height,.14)*.30;
    }
    part.normals = smoothNormals(positions,indices);
  }
  return combineSurfaces(parts);
}

function beard(id, m) {
  if (id !== "goatee") return combineSurfaces(beardLocks(id, m));
  return combineSurfaces([
    ...beardLocks(id, m),
    loft(m.hair, centered("head", [
      [1.511, .007, .006, .085],
      [1.558, .029, .025, .073],
      [1.593, .024, .014, .084],
    ])),
  ]);
}

export const hairMeshes = { hair: haircut, beard };
