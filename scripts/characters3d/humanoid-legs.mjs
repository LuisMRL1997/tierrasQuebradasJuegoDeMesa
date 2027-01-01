import { trouserDetails } from "./trouser-details.mjs";
import { loft, smoothNormals } from "./mesh-builder.mjs";
import { jointIndex } from "./skeleton-humanoid.mjs";

// Altura, desplazamiento lateral, avance, radios y mezcla con el hueso
// superior. Perfiles en mm para compartir las referencias entre piel y tela.
const calf = [
  [127,128,-3,35,39,.83], [163,127,-6,34,37,1],
  [207,127,-9,38,44,1], [263,128,-15,49,56,1],
  [307,129,-18,57,64,1], [338,127,-15,60,65,1],
  [375,124,-6,57,59,1], [413,120,4,49,50,1],
  [447,118,13,48,51,.83],
];
const thigh = [
  [478,118,18,54,59,.5], [502,117,17,57,59,.72],
  [527,115,11,56,60,.83], [562,112,8,64,70,.96],
  [615,111,6,75,82,1], [676,111,2,88,92,1],
  [728,111,-1,96,98,1], [765,111,-2,101,102,.94],
  [800,110,-2,105,105,.82], [850,110,0,106,107,.65],
  [904,107,0,94,94,.35],
];

export function legProfiles(side, fabric = false) {
  const s = side === "l" ? 1 : -1;
  const foot = "foot_"+side;
  const shin = "shin_"+side;
  const upper = "thigh_"+side;
  function rows(profile, padding, binding) {
    return profile.map(([y,x,z,w,d,k]) =>
      [y/1000,s*x/1000,z/1000,(w+padding)/1000,(d+padding)/1000,binding(y,k)]);
  }
  return {
    calf: rows(calf,fabric ? 8 : 0,(y,k) => y<400 ? [foot,shin,k] : [upper,shin,k]),
    thigh: rows(thigh,fabric ? 9 : 0,(y,k) => y<670 ? [shin,upper,k] : ["pelvis",upper,k]),
  };
}

// Desde la entrepierna cada arco exterior forma media cintura. Los arcos
// interiores se unen una sola vez, sin caras dobles dentro del pantalón.
export function trousers(id,m) {
  const positions = [], joints = [], weights = [], indices = [];
  const seam = new Map();
  const sides = 48;
  for (const side of ["l","r"]) {
    const sign = side === "l" ? 1 : -1;
    const {calf,thigh} = legProfiles(side,true);
    const rows = id === "long" ? [...calf,...thigh.slice(0,8)] : thigh.slice(4,8);
    const fork = rows.length;
    for (const [y,w,d,share] of [[795,220,109,.57],[810,222,112,.66],[819,225,116,.72],[831,227,117,.79],[850,229,122,.88],[866,230,125,.93],
      [882,230,127,.96],[901,229,128,.99],[918,226,128,1],[940,221,126,1],[966,213,122,1],[1039,178,117,1]]) {
      rows.push([y/1000,sign*w/2000,0,w/2000,d/1000,["thigh_"+side,"pelvis",share]]);
    }
    const mesh = loft(m.cloth,rows,{sides,cap:[true,false],shape(x,z,i) {
      if (i<fork-2) return [x,z];
      const a = Math.atan2(z,sign*x);
      const outside = Math.abs(a)<=2*Math.PI/3+1e-6;
      const u = outside ? Math.max(0, Math.cos(a*.75)) : 0;
      const v = outside ? Math.sin(a*.75) : Math.sign(a)*(3-Math.abs(a)*3/Math.PI);
      const t = i>=fork ? 1 : i===fork-1 ? .48 : .09;
      const front = v>0 ? v*(1-.135*(1-u*u)) : v;
      return [x*(1-t)+sign*(2*u-1)*t,z*(1-t)+front*t];
    }});
    const remap = [];
    for (let i=0;i<mesh.positions.length/3;i++) {
      const [x,y,z] = mesh.positions.slice(i*3,i*3+3);
      const row = Math.floor(i/sides);
      const centre = Math.abs(x)<1e-7 && row>=fork;
      const key = row+":"+Math.round(z*1e6);
      const sector = i%sides;
      const inside = Math.abs(sector-(sign===1 ? sides/2 : 0));
      if (centre && row>fork && Math.min(inside,sides-inside)<sides/6) continue;
      if (centre && seam.has(key)) {
        remap[i] = seam.get(key);
        continue;
      }
      remap[i] = positions.length/3;
      const crease = (line, slope) => Math.exp(-(((y-line-slope*Math.abs(x))/.013)**2));
      const folds = z>0 && y>.68 ? Math.min(1,Math.abs(x)*13)*z*
        (.048*crease(.8,.28)-.052*crease(.81,.28)+.033*crease(.845,.24)) : 0;
      positions.push(centre ? 0 : x,y,z+folds);
      if (centre) {
        seam.set(key,remap[i]);
        joints.push(jointIndex.pelvis,0,0,0);
        weights.push(1,0,0,0);
      } else {
        joints.push(...mesh.joints.slice(i*4,i*4+4));
        weights.push(...mesh.weights.slice(i*4,i*4+4));
      }
    }
    for (let i=0;i<mesh.indices.length;i+=3) {
      const face = mesh.indices.slice(i,i+3).map(index => remap[index]);
      if (!face.includes(undefined) && !face.every(v => positions[v*3] === 0)) indices.push(...face);
    }
  }
  const surface = {material:m.cloth,positions,indices,joints,weights,normals:smoothNormals(positions,indices)};
  return [surface,...trouserDetails(surface,m)];
}
