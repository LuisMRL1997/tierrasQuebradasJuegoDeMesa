import { rigidSurface } from "./mesh-builder.mjs";

// Perfil longitudinal del dorso, punta y columela en milímetros.
// Se interpolan anchura y relieve independientemente de la malla de las mejillas.
const profile = [
  [1623, 0, 8], [1628, 2, 9], [1631, 6, 8], [1634, 12, 9],
  [1638, 19, 10], [1642, 23, 11], [1646, 24, 11], [1651, 22, 10],
  [1660, 17, 9], [1671, 12, 9], [1682, 8, 10], [1694, 4, 11],
  [1705, 2, 12], [1715, 0, 12],
];

export function sculptNose(material, female, depth) {
  const positions = [];
  const indices = [];
  const stride = 33;
  for (const [i,[y, height, radius]] of profile.entries()) {
    for (let j=0; j<stride; j++) {
      const x = (j-16)*2;
      const width = female ? .94 : 1.05;
      const back = height*Math.exp(-((x/(radius*width))**2));
      const wing = 6.5*Math.exp(-(((Math.abs(x)-11*width)/6)**2 + ((y-1639)/6)**2));
      const rise = (female ? .91 : 1)*(back + wing);
      const z = depth(x/1000,y/1000) + (rise-.45)/1000;
      positions.push(x/1000,y/1000,z);
      if (i && j) {
        const k = i*stride+j;
        indices.push(k-stride-1,k-stride,k, k-stride-1,k,k-1);
      }
    }
  }
  const surface = rigidSurface(material,positions,indices,"head");
  // Fundir la luz de los bordes con el rostro y conservar el relieve central.
  for (let i=0; i<positions.length; i+=3) {
    const [x,y] = positions.slice(i,i+2);
    const weight = Math.min(1,(1.707-y)/.038) * Math.max(0,1-(x/.026)**2);
    const mix = .66*Math.max(0,weight);
    const nx = x*8 + mix*surface.normals[i];
    const ny = mix*surface.normals[i+1]*.74;
    const nz = (1-mix)+mix*surface.normals[i+2];
    const length = Math.hypot(nx,ny,nz);
    surface.normals.splice(i,3,nx/length,ny/length,nz/length);
  }
  return surface;
}
