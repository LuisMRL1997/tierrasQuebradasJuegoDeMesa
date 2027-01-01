// Proyecta cada puntada sobre el triángulo frontal y hereda la mezcla
// de huesos de la tela. Las costuras siguen a la pernera al caminar.
export function frontPoint(surface,x,y) {
  const {positions:p,indices,joints,weights} = surface;
  let hit;
  for (let k=0;k<indices.length;k+=3) {
    const a = indices[k]*3, b = indices[k+1]*3, c = indices[k+2]*3;
    if (Math.max(p[a+1],p[b+1],p[c+1])<y || Math.min(p[a+1],p[b+1],p[c+1])>y) continue;
    const dx = x-p[a], dy = y-p[a+1];
    const ux = p[b]-p[a], uy = p[b+1]-p[a+1];
    const vx = p[c]-p[a], vy = p[c+1]-p[a+1];
    const det = ux*vy-uy*vx;
    if (det<1e-10) continue;
    const u = (dx*vy-dy*vx)/det;
    const v = (dy*ux-dx*uy)/det;
    if (Math.min(u,v,1-u-v)<-1e-7) continue;
    const z = p[a+2]*(1-u-v)+p[b+2]*u+p[c+2]*v;
    if (hit && hit.z>=z) continue;
    const blend = new Map();
    for (const [index,f] of [[a,1-u-v],[b,u],[c,v]]) {
      for (let i=0;i<4;i++) {
        const n = index/3*4+i;
        if (weights[n]>0 && f>0) blend.set(joints[n],(blend.get(joints[n])??0)+weights[n]*f);
      }
    }
    hit = {z,blend};
  }
  if (!hit) throw new RangeError("Detalle fuera de la superficie");
  return hit;
}
