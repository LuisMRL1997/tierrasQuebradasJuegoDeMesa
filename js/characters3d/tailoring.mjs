// El mismo perfil se aplica a todas las capas en la pose de enlace.
// No desplazar las manos, los pies ni los anclajes de las armas.
const profiles = {
  humanoid_female: [
    [.54,1,1], [.735,1.047,1.06], [.795,1.088,1.08], [.866,1.06,1.09], [.98,.968,.99], [1.085,.77,.82],
    [1.17,.78,.88], [1.25,.86,1.055], [1.31,.91,1.055], [1.4,.885,.93], [1.49,1,1],
  ],
  humanoid_male: [
    [.54,1,1], [.85,.976,1], [1.08,.90,.97], [1.2,.965,1.01], [1.285,1.0,.84], [1.352,1,1.05],
    [1.39,.94,1.0], [1.49,1,1],
  ],
};

// Dar forma solo a la parte posterior. Las dos curvas se unen bajo
// la costura y se funden con el muslo sin alterar el frontal ni el cinturón.
function rearContour(body,x,y,depth) {
  if (y<.63 || y>1.04) return 0;
  const female = body === "humanoid_female";
  const volume = female ? .086 : .058;
  const centre = female ? .86 : .875;
  const band = (offset,radius) => Math.exp(-((offset/radius)**2));
  const lobe = band(x-.089,female ? .087 : .076);
  const seam = band(x,.025)*band(y-.855,.069);
  const fold = band(y-.786-.72*(x-.095)**2,.021)*band(x-.092,.08);
  const profile = band(y-centre,female ? .101 : .09);
  const fade = Math.min(1,depth/.11,(y-.63)/.055,(1.04-y)/.07);
  return fade*(volume*profile*(.53+.47*lobe)-.013*seam-.009*fold);
}

export function fittedPoint(body, x, y, z) {
  const profile = profiles[body];
  if (y <= profile[0][0] || y >= profile.at(-1)[0]) return [x,y,z];
  const upper = profile.findIndex(row => row[0] >= y);
  const [bottom, width, depth] = profile[upper-1];
  const [top, nextWidth, nextDepth] = profile[upper];
  const u = (y-bottom)/(top-bottom);
  const t = u*u*(3-2*u);
  // El antebrazo pasa junto a la cintura. Mantener su trayectoria independiente.
  const outer = Math.min(1, Math.max(0, (Math.abs(x)-.265)/.09));
  const arm = outer * Math.min(1, Math.max(0, (1.32-y)/.14));
  const sx = width + t*(nextWidth-width);
  const sz = depth + t*(nextDepth-depth);
  // Suaviza el pliegue frontal donde se unen los muslos con la cadera.
  const bridge = body === "humanoid_female" && z > 0 && y > .72 && y < .85
    ? .065 * Math.exp(-(((y-.795)/.031)**2)) * Math.min(1,Math.abs(x)/.09) * (1-arm) : 0;
  const seat = z < 0 ? rearContour(body,Math.abs(x),y,-z)*(1-arm) : 0;
  return [x*(sx+arm*(1-sx)), y, z*(sz+bridge+arm*(1-sz))-seat];
}

// Ajustar la manga alrededor del eje hombro-codo-muñeca. Aplicar el
// estrechamiento de la cintura al brazo produciría una segunda articulación.
export function fittedArm(body, x, y, z) {
  const female = body === "humanoid_female";
  const t = Math.max(0, Math.min(1, (y-.926)/.474));
  const width = 1 - (female ? .10 : -.075)*Math.min(1,t*3);
  const axis = y < 1.145 ? .394-(y-.926)*.306 : .327-(y-1.145)*.388;
  const centre = Math.sign(x)*axis;
  const shift = Math.sign(x)*t*(female ? .029 : .014);
  return [centre-shift+(x-centre)*width,y,z*width];
}

export function fitGeometry(source, body, bones) {
  if (!source.boundingBox) source.computeBoundingBox();
  const { min, max } = source.boundingBox;
  if (min.y >= 1.49 || max.y <= .54) return source;
  const geometry = source.clone();
  const position = geometry.attributes.position;
  for (let i=0; i<position.count; i++) {
    const joint = bones[geometry.attributes.skinIndex.getX(i)].name;
    const fit = /^(upper_arm|forearm|shoulder|hand)_[lr]$/.test(joint) ? fittedArm : fittedPoint;
    position.setXYZ(i, ...fit(body, position.getX(i), position.getY(i), position.getZ(i)));
  }
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  geometry.computeBoundingBox();
  return geometry;
}
