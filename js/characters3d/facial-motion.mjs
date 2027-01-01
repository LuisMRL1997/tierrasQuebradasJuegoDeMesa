// Tiempo del mezclador visual. La pausa detiene también la expresión.
export function expressionAt(time) {
  const phase = time % 8.8;
  const distance = Math.min(Math.abs(phase-2.45),Math.abs(phase-6.39),Math.abs(phase-6.68));
  const blink = Math.max(0,1-distance/.112);
  const glance = Math.tanh(8*Math.sin(time*1.85)) * (.55+.35*Math.cos(time*2.3));
  const smile = (.5+.5*Math.sin(time*1.1-.8))**2;
  return [blink,glance*(1-blink),smile*(1-blink)];
}

// Las piezas clonadas conservan la geometría de caché hasta abrir el visor.
// Los desplazamientos se calculan una vez en la pose de enlace.
export function prepareExpression(mesh, eyes) {
  const geometry = mesh.geometry.clone();
  const position = geometry.attributes.position;
  const targets = [position.clone(),position.clone(),position.clone()];
  for (let i=0; i<position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const iris = ["iris","pupil"].includes(mesh.material.name);
    const brow = !eyes && y>1.69 && z>.04;
    const mouth = !eyes && y<1.62 && z>.05;
    const line = 1.677+.001*Math.abs(x)/.035;
    targets[0].setXYZ(i,0,eyes ? .94*(line-y) : brow ? -.001 : 0,0);
    const shift = eyes && iris ? .0031 : 0;
    targets[1].setXYZ(i,shift,iris ? -.00065 : brow ? .0014*Math.sign(x) : 0,-shift*x*10);
    targets[2].setXYZ(i,mouth ? x*.065 : 0,
      mouth ? .003*(x/.03)**2 : brow ? .0015 : eyes ? .14*(line-y) : 0,0);
  }
  geometry.morphTargetsRelative = true;
  geometry.morphAttributes.position = targets;
  mesh.geometry = geometry;
  mesh.updateMorphTargets();
  return geometry;
}
