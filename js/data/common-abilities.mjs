export const commonAbilities = {
  "gold": [
    "Tajo dorado",
    "enemy",
    1,
    1,
    "Daño radiante a corta distancia."
  ],
  "hit": [
    "Ataque básico",
    "enemy",
    1,
    0,
    "Ataque con el arma."
  ],
  "move": [
    "Mover",
    "empty",
    2,
    0,
    "Avanza hasta 2 casillas por una ruta libre."
  ],
  "gel": [
    "Gel congelante",
    "enemy",
    3,
    0,
    "Consume un frasco e inmoviliza."
  ],
  "rest": [
    "Descansar",
    "self",
    0,
    0,
    "Recupera Voluntad. Cuesta una acción."
  ],
  "throwKnife": [
    "Lanzar cuchillo",
    "enemy",
    2,
    0,
    "Daño del arma principal +2; alcance movimiento +1. Consume una acción."
  ],
  "repair": [
    "Reparar",
    "self",
    0,
    0,
    "Recupera hasta 3 puntos de durabilidad. Cuesta una acción."
  ],
  "throwStone": [
    "Lanzar piedra",
    "enemy",
    1,
    0,
    "Daño del arma principal +0; alcance movimiento. Consume una acción."
  ],
  "throwShuriken": [
    "Lanzar shuriken",
    "enemy",
    3,
    0,
    "Daño del arma principal +4; alcance movimiento +2. Consume una acción."
  ],
  "throwDisc": [
    "Lanzar disco cortante",
    "enemy",
    4,
    0,
    "Daño del arma principal +6; alcance movimiento +3. Consume una acción."
  ],
  "throwTomahawk": [
    "Lanzar tomahawk",
    "enemy",
    2,
    0,
    "Daño del arma principal +8; alcance movimiento +1. Consume una acción."
  ],
  "collectStones": [
    "Recoger piedras",
    "self",
    0,
    0,
    "Recoge 5 piedras. Consume una acción."
  ],
  "relicDrain": [
    "Súplica del Núcleo",
    "enemy",
    3,
    0,
    "Roba 1 PS a hasta tres enemigos cercanos y distribuye lo robado entre los aliados heridos. No consume FV ni acciones."
  ]
};

const select = keys => Object.fromEntries(keys.map(key => [key, commonAbilities[key]]));
export const commonActions = select(["rest","throwKnife","repair","throwStone","throwShuriken","throwDisc","throwTomahawk","collectStones"]);

// Metadatos de progresión de las habilidades comunes (docs/progression-metadata.md).
export const skillMetadata = {};
