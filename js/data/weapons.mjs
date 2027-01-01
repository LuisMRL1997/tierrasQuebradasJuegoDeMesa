import { appendWeaponEffects } from './equipment-effects.mjs';
import { buildWeaponsCatalog } from './equipment-generators.mjs';
import { SERPENT_DAGGER } from './unique-gear.mjs';

// Definiciones base de las familias de armas. Los grados Mk y la escala final
// de requisitos se generan de forma determinista en equipment-generators.mjs.
export const BASE_WEAP = [
  [
    "Machete industrial",
    2,
    1,
    1,
    "Equilibrado; permite equipo auxiliar."
  ],
  [
    "Bastón conductor",
    2,
    2,
    2,
    "Ataque a distancia: movimiento +1."
  ],
  [
    "Hacha de demolición",
    4,
    1,
    2,
    "Mayor daño cuerpo a cuerpo."
  ],
  [
    "Pistola",
    1,
    4,
    1,
    "Armas arrojadizas: +1 daño y +1 alcance (no acumulable con Arco de hielo)."
  ],
  [
    "Foco de canalización",
    1,
    2,
    1,
    "Alcance movimiento +1; permite equipo auxiliar."
  ],
  [
    "Cuchillo táctico",
    1,
    1,
    1,
    "+2 daño en críticos básicos."
  ],
  [
    "Porra de acero",
    2,
    1,
    1,
    "Ataque básico ignora 1 protección enemiga."
  ],
  [
    "Pica industrial",
    2,
    1,
    2,
    "Ataque básico cuerpo a cuerpo con 1 casilla extra."
  ],
  [
    "Arco compuesto",
    3,
    2,
    2,
    "Alcance movimiento +3."
  ],
  [
    "Cuchilla vibratoria",
    2,
    1,
    1,
    "+2 Agilidad; el primer ataque básico del turno inflige +1 daño."
  ],
  [
    "Carabina de resortes",
    3,
    2,
    2,
    "+2 Suerte; alcance movimiento +2."
  ],
  [
    "Amplificador de campo",
    2,
    2,
    2,
    "+3 Maestría; alcance movimiento +1."
  ]
];

export const BASE_WREQ = [0, 1, 1, 0, 0, 0, 0, 1, 1, 1, 2, 2];

export const BASE_WEAPON_ATTRS = {
  9: { 1: 2 },
  10: { 7: 2 },
  11: { 8: 3 }
};

const catalog = buildWeaponsCatalog(BASE_WEAP, BASE_WREQ, BASE_WEAPON_ATTRS);

const redesign = appendWeaponEffects(catalog);
export const WEAPON_EFFECTS = redesign.effects;
export const WEAPON_VISUALS = redesign.visuals;
export const LEGACY_WEAPON_COUNT = redesign.originalCount;
export const visibleWeapon = i => redesign.visibleFamilies.has(catalog.WEAPON_FAMILY[i]);

// Las piezas únicas se añaden tras los grados generados para no mover índices guardados.
export const SERPENT_DAGGER_ID = catalog.WEAP.push([...SERPENT_DAGGER]) - 1;
catalog.WREQ.push(0);
catalog.WEAPON_FAMILY.push(SERPENT_DAGGER_ID);
export const UNIQUE_WEAPONS = new Set([SERPENT_DAGGER_ID]);

export const WEAP = catalog.WEAP;
export const WREQ = catalog.WREQ;
export const WEAPON_ATTRS = catalog.WEAPON_ATTRS;
export const WEAPON_FAMILY = catalog.WEAPON_FAMILY;
export const SPELL_ADJUSTMENT_093 = catalog.SPELL_ADJUSTMENT_093;
export const LEGACY_WEAPON_REQUIREMENTS_55 = catalog.LEGACY_WEAPON_REQUIREMENTS_55;
