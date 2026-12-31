// Material que pisan los pies: las piezas colocadas sobre el suelo mandan sobre el terreno pintado.
import { objectBox, terrainAt } from './collision.mjs';

const MATERIALS = {
  madera: 'wood', ladrillo: 'stone', piedra: 'stone', hormigon: 'stone', arenisca: 'stone',
  chapa: 'metal', rustico: 'dirt'
};
const PIECES = {
  suelo: object => MATERIALS[object.options?.material] ?? 'stone',
  rejilla_paso: () => 'metal',
  charco: () => 'water'
};

function covers(map, object, x, z) {
  const { size: [width, , depth], angle } = objectBox(map, object);
  const dx = x - object.x;
  const dz = z - object.z;
  return Math.abs(dx * Math.cos(angle) - dz * Math.sin(angle)) <= width / 2
    && Math.abs(dx * Math.sin(angle) + dz * Math.cos(angle)) <= depth / 2;
}

export function surfaceAt(map, x, z) {
  // Una rejilla o un charco pesan más que la losa que tienen debajo, se coloquen en el orden que sea.
  const under = (map.objects ?? []).filter(object => PIECES[object.type] && covers(map, object, x, z));
  const piece = under.findLast(object => object.type !== 'suelo') ?? under.at(-1);
  return piece ? PIECES[piece.type](piece) : terrainAt(map, x, z).type;
}
