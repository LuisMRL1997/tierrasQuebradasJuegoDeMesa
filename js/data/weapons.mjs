export const WEAP = [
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
    "Pistola de pulsos",
    2,
    4,
    1,
    "Alcance movimiento +1; exclusiva de Encantadores."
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

export const WREQ = [0, 1, 1, 0, 0, 0, 0, 1, 1, 1, 2, 2];

export const WEAPON_ATTRS = {
  9: { 1: 2 },
  10: { 7: 2 },
  11: { 8: 3 }
};

export const OFFHAND = {
  none: { name: "Libre", desc: "Sin equipo auxiliar." },
  shield: {
    name: "Escudo antidisturbios",
    desc: "Bloquea 1 daño del primer golpe que atraviese la armadura cada ronda."
  },
  knife: {
    name: "Cuchillo auxiliar",
    desc: "+1 daño de ataques y habilidades."
  },
  focus: {
    name: "Foco portátil",
    desc: "+2 Astucia.",
    attrs: { 3: 2 }
  },
  manual: {
    name: "Manual de sellos",
    desc: "+2 Maestría.",
    attrs: { 8: 2 }
  },
  cell: {
    name: "Reserva de canalización",
    desc: "+2 Espíritu.",
    attrs: { 5: 2 }
  }
};
