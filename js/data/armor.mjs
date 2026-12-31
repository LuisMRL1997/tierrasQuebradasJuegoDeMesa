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

export const CROCODILE_CUIRASS_ID = catalog.ARM.push({ ...CROCODILE_CUIRASS }) - 1;
export const UNIQUE_ARMOR = new Set([CROCODILE_CUIRASS_ID]);

export const ARM = catalog.ARM;
export const ARMOR_BUCKETS_55 = catalog.ARMOR_BUCKETS_55;
export const LEGACY_ARMOR_REQUIREMENTS_55 = catalog.LEGACY_ARMOR_REQUIREMENTS_55;
