import { frontPoint } from "./front-point.mjs";
import { smoothNormals } from "./mesh-builder.mjs";

export function trouserDetails(surface,m) {
  const pieces = [];
  function strip(material,path,width,lift) {
    const positions=[],indices=[],joints=[],weights=[];
    for (const [i,[x,y]] of path.entries()) {
      for (const side of [-1,1]) {
        const px = (x+side*width/2)/1000;
        const {z,blend} = frontPoint(surface,px,y/1000);
        positions.push(px,y/1000,z+lift/1000);
        for (const [bone,value] of blend) {
          joints.push(bone);
          weights.push(value);
        }
        while (weights.length%4) {
          weights.push(0);
          joints.push(0);
        }
      }
      const n = i*2;
      if (i) indices.push(n-2,n-1,n,n,n-1,n+1);
    }
    pieces.push({material,positions,indices,joints,weights,normals:smoothNormals(positions,indices)});
  }
  const fly = [[1,818],[7,829],[11,845],[12,867],[12,883],[12,917],[12,940],[12,960]];
  strip(m.cloth,fly,29,2);
  strip(m.leather,fly.map(([x,y])=>[x-14,y]),3.5,3);
  for (const offset of [7,13]) {
    strip(m.leather,fly.map(([x,y])=>[x+offset,y]),1.7,3.2);
  }
  for (const s of [-1,1]) {
    const pocket = [[184,842],[177,854],[159,875],[142,895],[126,917],[116,942],[114,959]];
    strip(m.leather,pocket.map(([x,y])=>[s*x,y]),14,3);
    strip(m.trim,pocket.map(([x,y])=>[s*(x+4),y]),2.6,5);
    strip(m.leather,pocket.map(([x,y])=>[s*(x-12),y]),2.5,3);
    strip(m.metal,[[s*182,842],[s*182,850]],8,6);
  }
  return pieces;
}
