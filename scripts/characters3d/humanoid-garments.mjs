import { stitchShoulder } from "./humanoid-shoulders.mjs";
import { smoothNormals, loft as plainLoft } from "./mesh-builder.mjs";
import { handShape, digitPoses } from "./humanoid-hands.mjs";
import { footwear } from "./humanoid-footwear.mjs";
import { trousers as pants } from "./humanoid-legs.mjs";
import { baldric, satchel, wraps } from "./humanoid-leatherwork.mjs";
import { centered, limbRings, sides, tailored, torsoRings } from "./humanoid-meshes.mjs";
import { roundedLoft as loft } from "./rounded-loft.mjs";


const pair = make => sides.flatMap(make);
const tailoredLoft = (material, rows, sides = 12) => loft(material, rows, { sides, shape: tailored });

function paddedTorso(padding) {
  const female = torsoRings(true);
  return torsoRings().map(([y, x, z, w, d, bind], index) => [
    y, x, Math.max(z, female[index][2]), Math.max(w, female[index][3]) + padding,
    Math.max(d, female[index][4]) + padding, bind,
  ]);
}

function sleevelessShirt(torso, m) {
  const shoulder = torso.at(-2);
  shoulder[0] = 1.427;
  shoulder[3] = 0.177;
  shoulder[4] = 0.104;
  const collar = torso.at(-1);
  collar[0] = 1.475;
  collar[3] = 0.078;
  collar[4] = 0.070;
  const trim = [[1.463, 0, 0, 0.103, 0.081, collar[5]],
    [1.477, 0, 0, 0.079, 0.072, collar[5]]];
  return [
    loft(m.cloth, torso, { sides: 20, shape: tailored, cap: [true, false] }),
    loft(m.trim, trim, { sides: 20, shape: tailored, cap: [false, false] }),
  ];
}

// Perfiles en milímetros. Cada tramo sigue su hueso y los pesos solo
// cambian en la zona de flexión del codo y la inserción del deltoides.
function sleeveRings(side, long) {
  const sign = side === "l" ? 1 : -1;
  const arm = "upper_arm_" + side;
  const shoulder = "shoulder_" + side;
  const forearm = "forearm_" + side;
  const wrist = "hand_" + side;
  const lower = [
    [905,394,32,39,41,[wrist,forearm,.25]],
    [952,386,30,43,45,[forearm,wrist,.24]],
    [1023,364,22,53,56,[forearm]],
    [1075,349,14,60,60,[forearm]],
    [1115,337,9,54,54,[forearm,arm,.14]],
    [1145,327,3,52,53,[forearm,arm,.5]],
    [1175,315,8,57,57,[arm,forearm,.12]],
  ];
  const upper = [
    [1210,302,11,67,68,[arm]],
    [1254,285,12,70,73,[arm]],
    [1295,269,6,67,68,[arm]],
    [1338,250,0,73,79,[arm,shoulder,.15]],
    [1373,236,0,61,89,[arm,shoulder,.32]],
  ];
  return (long ? [...lower,...upper] : upper).map(([y,x,z,w,d,binding]) =>
    [y/1000,sign*x/1000,z/1000,w/1000,d/1000,binding]);
}

// Compartir vértices en la sisa mantiene las normales y los pesos
// continuos al ajustar la prenda al cuerpo y al mover los brazos.
function joinSleeve(chest, rows, side, top) {
  const sector = side === "l" ? 0 : 10;
  const arc = row => Array.from({length:7}, (_,i) => row*20+(sector+i+17)%20);
  const rim = [...arc(top), ...arc(top-1).reverse()];
  const sleeve = plainLoft(chest.material, rows, {sides:14, shape(x,z,i) {
    const tilt = i === rows.length-1 ? .021 : i === rows.length-2 ? .011 : 0;
    return [x,z,tilt*x*(side === "l" ? 1 : -1)];
  }});
  const targets = stitchShoulder(chest,sleeve,rim,side);
  const offset = chest.positions.length/3;
  const count = sleeve.positions.length/3-targets.length;
  for (const key of ["positions","normals","weights","joints"]) {
    const width = key === "weights" || key === "joints" ? 4 : 3;
    chest[key].push(...sleeve[key].slice(0,count*width));
  }
  chest.indices.push(...sleeve.indices.map(i => i<count ? offset+i : targets[i-count]));
}

function softenShoulders(mesh) {
  const {indices,positions} = mesh;
  const neighbors = Array.from({length:positions.length/3}, () => new Set());
  for (let i=0;i<indices.length;i+=3) {
    const face = indices.slice(i,i+3);
    for (const a of face) for (const b of face) if (a!==b) neighbors[a].add(b);
  }
  for (let pass=0;pass<6;pass++) {
    const prev = positions.slice();
    neighbors.forEach((near,v) => {
      const [x,y] = prev.slice(v*3,v*3+2);
      if (Math.abs(x)<.115 || y<1.24 || y>1.425) return;
      for (let axis=0;axis<3;axis++) {
        let delta = 0;
        for (const n of near) delta += prev[n*3+axis]-prev[v*3+axis];
        positions[v*3+axis] += delta*.42/near.size;
      }
    });
  }
  mesh.normals = smoothNormals(positions,indices);
}

export function shirt(id, m, { equipment = false, heavy = false } = {}) {
  const torso = paddedTorso(heavy ? 0.037 : 0.022);
  torso.at(-1)[0] = 1.479;
  torso.at(-1)[3] = 0.080;
  torso.at(-1)[4] = 0.073;
  if (id === "sleeveless") return sleevelessShirt(torso, m);
  if (id === "tunic") {
    torso.unshift(...centered("pelvis", [
      [0.792, 0.244, 0.154, -0.002, ["pelvis", "spine", 0.10]],
      [0.917, 0.236, 0.143, 0, ["pelvis", "spine", 0.15]],
    ]));
  }
  const shoulder = torso.at(-2);
  shoulder[3] *= .89;
  shoulder[0] -= .008;
  torso.splice(-1,0,[1.437,0,0,.153,.094,["chest"]]);
  const parts = [plainLoft(m.cloth, torso, {sides:20, shape:tailored})];
  if (id === "long_sleeve" && !equipment) parts.push(...baldric(m), ...pair(side => wraps(m,side)));
  // Cuello vuelto, tira de cierre y broches sobre la costura central.
  parts.push(tailoredLoft(m.leather, centered("chest", [
    [1.446,.159,.103], [1.474,.101,.09], [1.513,.086,.079],
  ]), 16));
  parts.push(tailoredLoft(m.trim, centered("chest", [
    [1.502,.088,.08], [1.515,.089,.082],
  ]), 16));
  if (id !== "tunic") {
    const hem = centered("pelvis", [
      [.955,.224,.145], [.982,.219,.144], [1.032,.197,.135],
    ]);
    parts.push(tailoredLoft(m.cloth, hem, 16));
    parts.push(tailoredLoft(m.leather, centered("pelvis", [
      [.951,.226,.147], [.966,.225,.147],
    ]), 16));
    const seam = [[1.18,.124],[1.285,.169],[1.352,.124],[1.409,.111],[1.446,.098]];
    parts.push(tailoredLoft(m.leather, centered("chest", seam.map(([y,z]) =>
      [y,.017,.009,z,["chest","spine",Math.max(0,(1.34-y)*5)]])),8));
    for (const [y,z] of seam.slice(1,-1)) {
      parts.push(loft(m.metal, centered("chest", [
        [y-.009,.007,.005,z+.008],[y,.012,.008,z+.009],[y+.009,.007,.005,z+.008],
      ]), {sides:8}));
    }
  }
  if (id !== "sleeveless") {
    parts.push(...pair(side => {
      const rows = sleeveRings(side,id === "long_sleeve").map(([y, x, z, w, d, bind]) =>
        [y, x, z, w + (heavy ? 0.008 : 0), d + (heavy ? 0.008 : 0), bind]);
      const cuff = rows.slice(0, 2).map(([y, x, z, w, d, bind], index, [first]) => [
        index ? Math.min(y, first[0] + 0.022) : y - 0.006, x, z, w + 0.005, d + 0.005, bind,
      ]);
      joinSleeve(parts[0],rows,side,torso.length-3);
      const pieces = [tailoredLoft(m.trim, cuff, 12)];
      if (id === "long_sleeve" && !equipment) {
        const sign = side === "l" ? 1 : -1;
        const fold = (h,w) => [h,sign*(.327-(h-1.145)*.388),.01,w,w+.003,["upper_arm_"+side]];
        pieces.push(tailoredLoft(m.cloth, [
          fold(1.188,.061),fold(1.194,.071),fold(1.21,.074),fold(1.222,.068),
        ],16));
        pieces.push(tailoredLoft(m.trim,[fold(1.191,.069),fold(1.197,.073)],16));
      }
      return pieces;
    }));
  }
  if (id === "tunic") {
    parts.push(plainLoft(m.trim, torso.slice(0, 2).map(([y, x, z, w, d, bind], index) => [
      index ? 0.817 : y - 0.002, x, z, 0.247, 0.158, bind,
    ]), {sides:20,shape:tailored}));
    for (const [y, z] of [[1.272, 0.162], [1.318, 0.157], [1.365, 0.126]]) {
      parts.push(loft(m.metal, centered("chest", [
        [y - 0.009, 0.009, 0.008, z],
        [y, 0.013, 0.012, z],
        [y + 0.009, 0.009, 0.008, z],
      ]), { sides: 6 }));
    }
  }
  softenShoulders(parts[0]);
  return parts;
}

function gloves(id, m) {
  return pair(side => {
    const shape = handShape(side,false,3);
    const full = id === "gloves_full";
    const hand = shape.palm.slice(full ? 0 : 1);
    const rows = [...hand,limbRings("hand",side,false,.006).at(-1)];
    const top = rows.at(-1);
    return [
      tailoredLoft(m.leather, rows, 10),
      tailoredLoft(m.trim, [[top[0] - 0.016, ...top.slice(1)], [top[0] + 0.005, ...top.slice(1)]], 10),
    ];
  });
}

export function fullGloveDigits(m) {
  return Object.assign({}, ...sides.map(side => digitPoses(`glove_hand_${side}`, m.leather, side, false, .0015)));
}

function belt(m) {
  const lower = ["pelvis", "spine", 0.24];
  const upper = ["pelvis", "spine", 0.31];
  return [
    ...satchel(m),
    tailoredLoft(m.leather, centered("pelvis", [
      [1.005, 0.217, 0.154, 0.004, lower],
      [1.020, 0.218, 0.154, 0.004, lower],
      [1.055, 0.201, 0.144, 0.003, upper],
      [1.061, 0.198, 0.143, 0.003, upper],
    ])),
    tailoredLoft(m.metal, centered("pelvis", [
      [1.005, 0.034, 0.011, 0.145, lower],
      [1.013, 0.048, 0.014, 0.156, lower],
      [1.050, 0.044, 0.014, 0.157, upper],
      [1.061, 0.033, 0.011, 0.145, upper],
    ]), 8),
  ];
}

function cloak(m) {
  const rows = centered("chest", [
    [0.615, 0.252, 0.027, -0.203, ["pelvis", "spine", 0.16]],
    [0.816, 0.238, 0.035, -0.202, ["pelvis", "spine", 0.26]],
    [1.051, 0.215, 0.044, -0.170, ["spine", "chest", 0.18]],
    [1.261, 0.208, 0.053, -0.110, ["spine", "chest", 0.82]],
    [1.380, 0.225, 0.064, -0.068],
    [1.439, 0.143, 0.060, -0.034],
    [1.452, 0.063, 0.061, -0.023],
  ]);
  return [
    loft(m.cloth, rows, {
      sides: 16,
      shape: (x, z, ring, angle) => [x, z + Math.sin(angle * 5) * (ring < 4 ? 0.18 : 0.02)],
    }),
    tailoredLoft(m.trim, rows.slice(-2), 10),
  ];
}

export const garmentMeshes = {
  shirt,
  pants,
  boots: footwear,
  gloves,
  belt: (_, material) => belt(material),
  cape: (_, material) => cloak(material),
};
