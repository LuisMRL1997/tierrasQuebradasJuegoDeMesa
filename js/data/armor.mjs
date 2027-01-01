import { COSTS_55 } from './equipment-progression.mjs';
import { buildArmorCatalog } from './equipment-generators.mjs';
import { CROCODILE_CUIRASS } from './unique-gear.mjs';

// Definiciones base de las armaduras. Los grados Mk y la escala final de
// requisitos se generan de forma determinista en equipment-generators.mjs.
export const BASE_ARM = [
  { name: "Ropa de aprendiz", armor: 0, dur: 0, req: 0, price: 0 },
  { name: "Chaleco estándar", armor: 1, dur: 3, req: 0, price: 0 },
  {
    name: "Traje de placas industriales",
    armor: 2,
    dur: 5,
    req: 0,
    price: 12,
    actions: -1
  },
  {
    name: "Abrigo ultraligero",
    armor: 0,
    dur: 2,
    req: 0,
    price: 12,
    actions: 1
  },
  { name: "Chaleco reforzado", armor: 1, dur: 6, req: 0, price: 10 },
  {
    name: "Gabardina de canalización",
    armor: 0,
    dur: 3,
    req: 0,
    price: 12,
    attrs: { 3: 2 }
  },
  {
    name: "Traje de operador",
    armor: 1,
    dur: 3,
    req: 1,
    price: 15,
    attrs: { 8: 3 }
  },
  {
    name: "Chaleco de asalto",
    armor: 1,
    dur: 4,
    req: 1,
    price: 15,
    attrs: { 4: 2 }
  },
  {
    name: "Abrigo de exploración",
    armor: 1,
    dur: 3,
    req: 0,
    price: 12,
    attrs: { 6: 2 }
  },
  {
    name: "Traje de aislamiento",
    armor: 1,
    dur: 3,
    req: 1,
    price: 15,
    attrs: { 5: 2 }
  },
  {
    name: "Chaqueta de puntería",
    armor: 0,
    dur: 3,
    req: 0,
    price: 12,
    attrs: { 7: 3 }
  }
];

const catalog = buildArmorCatalog(BASE_ARM);

// Se añade tras generar las bandas de enemigos, que así nunca la reparten.
export const CROCODILE_CUIRASS_ID = catalog.ARM.push({ ...CROCODILE_CUIRASS }) - 1;
export const UNIQUE_ARMOR = new Set([CROCODILE_CUIRASS_ID]);

// Retenemos los índices, nombres, precios y requisitos antiguos. Las familias
// redundantes pasan a ser variantes de uno de los seis tipos actuales.
const types = [
  null,
  { armor: 3, dur: 3 },
  { armor: 5, dur: 6, actions: -1 },
  { armor: 0, dur: 2, actions: 1 },
  { armor: 3, dur: 3 },
  { armor: 1, dur: 3, attr: 3 },
  { armor: 1, dur: 3, attr: 9 },
  { armor: 5, dur: 6, actions: -1 },
  { armor: 1, dur: 3, attr: 6 },
  { armor: 1, dur: 3, attr: 3 },
  { armor: 1, dur: 3, attr: 9 }
];
const representatives = new Set([0,1,2,3,5,8,10]);
const familyOf = item => BASE_ARM.findIndex(base => item.name.split(' Mk ')[0] === base.name);

export function redesignArmor(items) {
  return items.map(item => {
    const type = types[familyOf(item)];
    if (!type) return { ...item };
    const grade = COSTS_55.indexOf(item.req);
    const { attrs, actions, ...identity } = item;
    return {
      ...identity,
      armor: type.armor ? type.armor + Math.min(grade,2) + Math.floor(Math.max(0,grade-2)/2) : 0,
      dur: type.dur + 2 * grade,
      ...(type.actions ? { actions: type.actions } : {}),
      ...(type.attr !== undefined ? { attrs: { [type.attr]: 2 + grade } } : {})
    };
  });
}

// El equipo de enemigos conserva el balance anterior; sus identificadores no cambian.
export const ENEMY_ARM = catalog.ARM;
export const ARM = redesignArmor(catalog.ARM);
export const visibleArmor = i => !!ARM[i] && representatives.has(familyOf(ARM[i]));
export const ARMOR_BUCKETS_55 = catalog.ARMOR_BUCKETS_55;
export const LEGACY_ARMOR_REQUIREMENTS_55 = catalog.LEGACY_ARMOR_REQUIREMENTS_55;
