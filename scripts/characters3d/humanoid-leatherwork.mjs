import { loft } from "./mesh-builder.mjs";
import { tailored } from "./humanoid-meshes.mjs";

function piece(material, rows, joint) {
  return loft(material, rows.map(([y,x,z,w,d,binding]) =>
    [y/1000,x/1000,z/1000,w/1000,d/1000,binding ?? [joint]]), { sides:12, shape:tailored });
}

function rivet(m, x, y, z, joint, r=7) {
  return piece(m.metal, [
    [y-r,x,z,r*.55,3], [y,x,z,r,6], [y+r,x,z,r*.55,3],
  ], joint);
}

export function baldric(m) {
  const rows = [
    [1030,158,112,32,14,["pelvis","spine",.32]],
    [1100,108,119,36,13,["spine"]],
    [1185,36,142,36,13,["spine","chest",.2]],
    [1240,-12,171,36,15,["spine","chest",.54]],
    [1285,-51,181,36,14,["spine","chest",.85]],
    [1352,-110,119,34,14], [1409,-157,90,29,16],
    [1421,-166,35,25,48], [1424,-165,0,23,28],
  ];
  const buckle = [[1300,-64,173,44,12],[1310,-73,166,44,13],
    [1332,-92,148,43,14],[1342,-101,138,43,10]];
  return [
    piece(m.leather, rows, "chest"),
    piece(m.metal, buckle, "chest"),
    piece(m.leather, [[1310,-73,178,32,7],[1332,-92,158,32,7]], "chest"),
    rivet(m,-46,1280,196,"chest"), rivet(m,-30,1262,193,"chest"),
    rivet(m,-134,1382,120,"chest"),
  ];
}

export function satchel(m) {
  return [
    piece(m.leather, [[917,-143,126,47,24],[937,-143,125,63,38],
      [1018,-140,127,60,34],[1041,-135,121,53,25]], "pelvis"),
    piece(m.leather, [[971,-143,165,30,9],[990,-141,159,62,14],
      [1025,-140,146,63,23],[1045,-139,133,56,9]], "pelvis"),
    rivet(m,-143,988,173,"pelvis",9),
    ...[-1,1].map(s => piece(m.leather, [
      [1002,72*s,144,11,12],[1066,72*s,137,11,13],
    ], "pelvis")),
  ];
}

export function wraps(m, side) {
  const s = side === "l" ? 1 : -1;
  const joint = "forearm_" + side;
  const rows = [[929,395*s,32,46,47],[962,385*s,29,50,52],
    [1023,364*s,22,60,62],[1050,355*s,18,64,65]];
  return [
    piece(m.leather, rows, joint),
    ...[0,2].map(i => {
      const [y,x,z,w,d] = rows[i];
      return piece(m.trim, [[y,x,z,w+4,d+4],[y+10,x-3*s,z,w+5,d+5]], joint);
    }),
    rivet(m,377*s,994,84,joint),
  ];
}
