// Tintes lineales sobre el color elegido por el jugador. Se hornean en el
// GLB para que creador, retratos y combate compartan el mismo sombreado.
const band = (v, centre, radius) => Math.exp(-(((v - centre) / radius) ** 2));
const grey = value => [value, value, value];

function skin(x, y, z) {
  const throat = .33 * band(y, 1.516, .045);
  const front = Math.max(0, Math.min(1, z / .063));
  const orbit = front * band(x, .037, .030) * band(y, 1.684, .018);
  const blush = front * band(x, .052, .029) * band(y, 1.65, .023);
  const nostril = band(x,.010,.0036)*band(y,1.634,.0028)*front;
  const shade = 1 - throat - .42*nostril - .16 * band(y, 1.55, .025) - .14 * band(y, 1.78, .048);
  return [shade - .31*orbit, shade - .40*orbit - .11*blush, shade - .38*orbit - .08*blush];
}

function tone(name, x, y, z, normal, category) {
  if (name === "skin") return skin(x, y, z);
  if (name === "lip") {
    // Cejas, párpados y orejas comparten material. Conservar su tono original.
    if (y > 1.62) {
      const k = y < 1.69 ? .19 : .36;
      return [.16*k, .076*k, .052*k];
    }
    const d = y-1.602-.0017*(x/.027)**2;
    const shade = (d<0 ? .98 : .73) * (1-.70*band(d,0,.00085));
    return [.56*shade,.098*shade,.115*shade];
  }
  if (name === "sclera") return grey(.94-.32*band(y,1.687,.005));
  if (name === "hair") {
    const strand = Math.cos(360*x + 130*z + y*19);
    return grey(.68 + .14*strand + .17*band(y,1.79,.061) + .08*normal);
  }
  if (name === "cloth") {
    const rear = Math.max(0,Math.min(1,-z/.093));
    const centre = band(x,0,.016)*band(y,.856,.066);
    const fold = band(y,.79+.78*(x-.093)**2,.021)*band(x,.092,.085);
    const shade = .96 - .31*band(y,1.04,.06) - .22*band(y,1.42,.045)
      - (category === "pants" ? rear*(.45*centre+.28*fold) : .24*band(y,.84,.065)) - .19*band(y,.45,.045);
    return grey(shade * (.88 + .12*normal));
  }
  return grey(.86 + .12*normal);
}

export function tintSurfaces(parts, materials, category) {
  const names = new Map([...materials].map(([key, index]) => [index, key]));
  for (const part of parts) {
    const name = names.get(part.material);
    if (!["skin","lip","hair","cloth","sclera","leather"].includes(name)) continue;
    const colors = [];
    for (let i=0; i<part.positions.length; i+=3) {
      const [x,y,z] = part.positions.slice(i,i+3);
      const tint = tone(name, Math.abs(x), y, z, part.normals[i+2], category);
      colors.push(...tint.map(value => Math.max(0, Math.min(1, value))));
    }
    part.colors = colors;
  }
}
