import { loft, smoothNormals } from "./mesh-builder.mjs";

// Muestrear el contorno ya esculpido: las funciones de forma usan índices
// discretos. Mantener los pesos de la pose de enlace en los anillos originales.
export function roundedLoft(material, rings, options = {}) {
  const sides = Math.max(10, Math.round(1.3 * (options.sides ?? 10)));
  const cap = options.cap ?? [true,true];
  const base = loft(material, rings, { ...options, sides, cap:[false,false] });
  const positions = [];
  const indices = [];
  const joints = [];
  const weights = [];
  const last = rings.length - 1;
  const steps = rings.length > 20 ? 1 : rings.length > 2 ? 3 : 1;
  function sample(row, side, axis) {
    const index = Math.min(last, Math.max(0,row));
    return base.positions[3*(index*sides+side)+axis];
  }
  function bind(row, t) {
    const influence = new Map();
    for (const [index, scale] of [[row,1-t],[row+1,t]]) {
      if (!scale) continue;
      for (let k=0;k<4;k++) {
        const offset = index*sides*4+k;
        const joint = base.joints[offset];
        const weight = base.weights[offset]*scale;
        if (weight) influence.set(joint,(influence.get(joint) ?? 0)+weight);
      }
    }
    for (const [joint,weight] of influence) {
      joints.push(joint);
      weights.push(weight);
    }
    while (weights.length%4) {
      joints.push(0);
      weights.push(0);
    }
  }
  for (let i=0;i<=last*steps;i++) {
    const row = Math.floor(i/steps);
    const t = i/steps-row;
    for (let side=0;side<sides;side++) {
      for (let axis=0;axis<3;axis++) {
        const a = sample(row-1,side,axis);
        const b = sample(row,side,axis);
        const c = sample(row+1,side,axis);
        const d = sample(row+2,side,axis);
        // Hermite con tangentes acotadas para que los puños no abulten.
        const tangent = (u,v) => u*v <= 0 ? 0 : 2*u*v/(u+v);
        const start = row ? tangent(b-a,c-b) : c-b;
        const end = row+1 === last ? c-b : tangent(c-b,d-c);
        positions.push(b+(c-b)*t*t*(3-2*t)+t*(1-t)*((1-t)*start-t*end));
      }
      bind(row,t);
      if (!i) continue;
      const low = (i-1)*sides+side;
      const next = (i-1)*sides+(side+1)%sides;
      indices.push(low,low+sides,next,next,low+sides,next+sides);
    }
  }
  // Suavizar la transición entre anillos sin mover los extremos de la pieza.
  if (steps > 1) {
    const stride = 3*sides;
    for (let pass=0;pass<3;pass++) {
      const old = positions.slice();
      for (let j=stride;j<old.length-stride;j++) {
        positions[j] = .50*old[j] + .25*(old[j-stride]+old[j+stride]);
      }
    }
  }
  for (const [end,enabled] of cap.entries()) {
    if (!enabled) continue;
    const row = end*last;
    const [y,x,z] = rings[row];
    const centre = positions.length/3;
    positions.push(x,y,z);
    bind(row,0);
    for (let side=0;side<sides;side++) {
      const a = row*steps*sides+side;
      const b = row*steps*sides+(side+1)%sides;
      indices.push(centre,end ? b : a,end ? a : b);
    }
  }
  return {material,positions,indices,joints,weights,normals:smoothNormals(positions,indices)};
}
