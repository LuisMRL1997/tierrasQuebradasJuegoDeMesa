import { roundedLoft } from "./rounded-loft.mjs";
import { frontPoint } from "./front-point.mjs";
import { loft, smoothNormals } from "./mesh-builder.mjs";

// Horma en milímetros. Talón y puntera no tienen el mismo ancho ni la
// misma altura. El arco deja la zona media de la suela separada del suelo.
export function footSection(x,z,sign) {
  const heel = .74+.26*Math.min(1,Math.max(0,z+.63));
  const arch = Math.max(0,-sign*x)*Math.exp(-(((z+.19)/.35)**2));
  const width = Math.sign(x)*Math.abs(x)**.81;
  const length = Math.sign(z)*Math.abs(z)**.84;
  return [width*(heel-.15*arch)-sign*.08*Math.max(0,z),length];
}

export function bareFoot(side) {
  const s = side==="l" ? 1 : -1;
  const bone = "foot_"+side;
  const rows = [[6,52,53,115],[14,52,58,120],[29,50,58,120],[40,44,55,112],
    [48,31,51,97],[60,16,46,79],[74,6,42,62],[89,0,39,51],[105,-3,38,45]];
  return rows.map(([y,z,w,d])=>[y/1000,s*.128,z/1000,w/1000,d/1000,[bone,"shin_"+side,Math.max(0,(y-60)/100)]]);
}

function boot(m,side,id) {
  const s = side==="l" ? 1 : -1;
  const foot = "foot_"+side;
  const shin = "shin_"+side;
  const high = id==="boots_high";
  const top = high ? 403 : id==="shoes" ? 133 : 221;
  function ring([y,z,w,d,x=128]) {
    const share = Math.min(1,Math.max(0,(y-64)/75));
    return [y/1000,s*x/1000,z/1000,w/1000,d/1000,[foot,shin,share]];
  }
  function last(x,z) {
    const [u,v] = footSection(x,z,s);
    const rise = .012*Math.max(0,z)**6 + .008*Math.exp(-(((z+.2)/.23)**2));
    return [u,v,rise];
  }
  const sole = [[-3,53,61,127],[6,53,64,129],[19,53,65,130],[24,53,63,128]];
  const upper = [[20,53,61,126],[32,53,63,127],[48,51,63,125],[58,47,61,117],
    [65,35,57,104],[79,18,53,85],[103,5,49,68],[126,-1,48,58],
    [150,-4,48,54],[176,-5,51,56],[208,-9,54,59],[246,-13,60,66,127],
    [289,-16,70,76,128],[323,-17,74,81,128],[353,-12,73,78,126],[386,-1,67,70,122]];
  const shaft = upper.filter(row=>row[0]<top);
  const edge = high ? [403,1,66,69,121] : id==="shoes" ? [133,-1,49,56] : [221,-9,56,62];
  shaft.push(edge);
  const parts = [
    roundedLoft(m.sole,sole.map(ring),{sides:18,shape:last}),
    roundedLoft(m.leather,shaft.map(ring),{sides:18,shape(x,z,i){
      const t = Math.min(1,i/7);
      const [u,v,y] = last(x,z);
      return [u*(1-t)+x*t,v*(1-t)+z*t,y*(1-t)];
    }}),
    roundedLoft(m.trim,[[19,53,66,131],[25,53,66,131]].map(ring),{sides:18,shape:last}),
  ];
  const [,z,w,d,x] = edge;
  parts.push(roundedLoft(m.leather,[[top-37,z-4,w+5,d+5,x],[top-31,z-4,w+9,d+8,x],
    [top-5,z,w+8,d+8,x],[top,z,w+6,d+6,x]].map(ring),{sides:16,cap:[false,true]}));
  parts.push(loft(m.trim,[[top-10,z,w+9,d+9,x],[top-5,z,w+9,d+9,x]].map(ring),{sides:21}));
  for (const [h,centre,width,depth,axis] of [[137,-2,53,61,128],[330,-16,78,84,128]]) {
    if (h+25>=top) continue;
    parts.push(roundedLoft(m.sole,[[h,centre,width,depth,axis],[h+22,centre,width,depth,axis]].map(ring),{sides:16}));
    parts.push(loft(m.metal,[[h-2,centre+depth-4,17,6,axis+29],[h+23,centre+depth-4,17,6,axis+29]].map(ring)));
    parts.push(loft(m.leather,[[h+3,centre+depth,12,5,axis+29],[h+18,centre+depth,12,5,axis+29]].map(ring)));
  }
  // Tiras cruzadas sobre el empeine real, incluidas las variantes bajas.
  for (let i=0;i<4;i++) {
    const h = 68+i*12;
    if (h+20>=top) continue;
    const positions=[],indices=[],joints=[],weights=[];
    for (let j=0; j<=10; j++) {
      for (const edge of [0,1]) {
        const x = s*.128 + (j-5)*.005;
        const y = (h+(j-5)*(i%2 ? .85 : -.85)+edge*4)/1000;
        const {z,blend} = frontPoint(parts[1],x,y);
        positions.push(x,y,z+.003);
        for (const [joint,weight] of blend) {
          joints.push(joint);
          weights.push(weight);
        }
        while (weights.length%4) {
          weights.push(0);
          joints.push(0);
        }
      }
      const k=j*2;
      if (j) indices.push(k-2,k,k-1,k-1,k,k+1);
    }
    parts.push({material:m.trim,positions,indices,joints,weights,normals:smoothNormals(positions,indices)});
  }
  return parts;
}

export function footwear(id,m) {
  return ["l","r"].flatMap(side=>boot(m,side,id));
}
