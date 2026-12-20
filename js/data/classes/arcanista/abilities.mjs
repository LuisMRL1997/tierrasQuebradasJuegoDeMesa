export const abilities = {
  "laser": [
    "Desintegrar",
    "enemy",
    5,
    1,
    "Rayo arcano que atraviesa parte de la armadura."
  ],
  "teleport": [
    "Teletransporte",
    "empty",
    4,
    1,
    "Salta a una casilla libre."
  ],
  "chrono": [
    "Cronosfera",
    "area",
    4,
    2,
    "Detiene a los enemigos en un radio de 1 casilla durante su turno."
  ],
  "stars": [
    "Lluvia de estrellas",
    "area",
    5,
    2,
    "1 PS fijo por objetivo en radio 1."
  ],
  "drain": [
    "Vampirismo",
    "enemy",
    3,
    2,
    "Oscuridad · roba hasta 4 PS y 1 FV."
  ],
  "acDis": [
    "Desintegrar",
    "enemy",
    3,
    1,
    "4 daño base. +1 daño y alcance/rango."
  ],
  "acVoid": [
    "Corte de vacío",
    "enemy",
    1,
    1,
    "4 daño base; crítico garantizado. Una vez por turno."
  ],
  "acSing": [
    "Singularidad",
    "empty",
    2,
    2,
    "4 daño en radio 2; atrae una casilla. Una vez por combate."
  ],
  "acDrain": [
    "Drenar vida",
    "enemy",
    1,
    1,
    "2 daño base y hasta 2 PS recuperados; +1 ambos/rango."
  ],
  "acGather": [
    "Recolectar",
    "self",
    0,
    1,
    "Cinco piedras y una más por nivel adicional. Sin acción, una vez por turno."
  ],
  "acVolley": [
    "Ráfaga",
    "enemy",
    0,
    2,
    "3 proyectiles (4 a rango 3, 5 a rango 5); daño normal +2, +1 a rangos 2 y 4. Una vez por turno."
  ],
  "acExtract": [
    "Extracción",
    "enemy",
    2,
    1,
    "Recupera proyectiles propios incrustados; daño por proyectil igual al rango."
  ],
  "acEmbed": [
    "Incrustar",
    "enemy",
    2,
    1,
    "Destruye proyectiles propios incrustados; daño por proyectil igual a rango +2."
  ],
  "acPush": [
    "Empuje",
    "enemy",
    1,
    1,
    "2 daño, empuja 2 casillas, choque +2. Una vez por turno."
  ],
  "acPull": [
    "Atracción",
    "enemy",
    3,
    1,
    "Atrae 3 casillas (+1/rango). Una vez por turno."
  ],
  "acCollision": [
    "Colisión",
    "enemy",
    2,
    2,
    "5 daño, desplaza 3 casillas en dirección elegida; choque 3 daño. Una vez por turno."
  ],
  "acTeleport": [
    "Teletransporte",
    "empty",
    2,
    1,
    "Teletransporta al aliado elegido hasta su movimiento +2 (+1/rango), sin acción. Una vez por turno."
  ],
  "acSlow": [
    "Ralentizar",
    "enemy",
    2,
    1,
    "−1 movimiento y alcance hasta final del combate; un objetivo activo."
  ],
  "acHaste": [
    "Aceleración",
    "ally",
    1,
    2,
    "Dos acciones adicionales en el turno del beneficiario. Una vez por combate."
  ],
  "acZone": [
    "Distorsión",
    "empty",
    2,
    1,
    "Zona 3×3: cada casilla cuesta doble movimiento enemigo. Dura dos rondas. Una vez por combate."
  ],
  "acSheep": [
    "Polimorfia",
    "enemy",
    2,
    2,
    "Oveja durante dos turnos; cualquier daño rompe el efecto. No jefes. Una vez por combate."
  ],
  "acClone": [
    "Reflejo exacto",
    "empty",
    1,
    1,
    "Copia de 1 PS que atrae ataques. Dura hasta tu siguiente turno. Una vez por turno."
  ],
  "acGravity": [
    "Gravedad",
    "enemy",
    0,
    1,
    "3 daño; durante próximo turno enemigo pierde PS por casilla recorrida. Una vez por turno."
  ],
  "acSwap": [
    "Intercambio",
    "enemy",
    0,
    1,
    "2 daño e intercambia posiciones; +2 daño/rango."
  ],
  "acCollapse": [
    "Colapso",
    "enemy",
    0,
    2,
    "6 daño + casillas recorridas este turno (máx. 6). Una vez por combate."
  ],
  "acHug": [
    "Abrazo del vacío",
    "enemy",
    0,
    1,
    "3 daño; si mata, recupera 1 FV. Una vez por turno."
  ],
  "acTouch": [
    "Toque del vacío",
    "enemy",
    0,
    1,
    "3 daño; crítico recupera 1 FV y 2 PS. Una vez por turno."
  ],
  "acVamp": [
    "Vampirismo",
    "self",
    0,
    2,
    "Robo de vida cuerpo a cuerpo 50%, +10%/rango, turno actual y siguiente. Sin acción, una vez por combate."
  ],
  "acChrono": [
    "Cronósfera",
    "self",
    0,
    3,
    "Todos los enemigos pierden su próximo turno."
  ],
  "acHyper": [
    "Hipernova",
    "empty",
    0,
    3,
    "Rayo hasta el borde del tablero: 8 + doble nivel, atraviesa enemigos. Elige dirección."
  ],
  "acWish": [
    "Deseo",
    "enemy",
    3,
    4,
    "Elimina enemigo no jefe, sin cadáver. Requiere 4 acciones."
  ],
  "acHole": [
    "Agujero negro",
    "empty",
    3,
    3,
    "Radio 3: doble nivel de daño, atrae hasta 3 casillas e inmoviliza junto al centro."
  ],
  "acOmni": [
    "Omnicorte",
    "enemy",
    2,
    3,
    "Hasta 5 cortes: nivel +3, máximo 2 por enemigo. Elige cada objetivo."
  ],
  "acUbi": [
    "Ubicuidad",
    "empty",
    2,
    3,
    "Cinco copias de 1 PS, dos rondas; intercambio gratuito con una por turno."
  ],
  "acOmniNext": [
    "Continuar Omnicorte",
    "enemy",
    10,
    0,
    "Elige el siguiente enemigo o termina la secuencia."
  ],
  "acUbiSwap": [
    "Intercambiar reflejo",
    "ally",
    10,
    0,
    "Intercambia gratuitamente la posición con una copia."
  ],
  "acStar": [
    "Lluvia de estrellas",
    "enemy",
    2,
    0,
    "Proyectil de Maestría: 1 daño fijo, sin acción ni FV."
  ]
};

// Clasificación explícita: ARC contiene solo las 29 habilidades aprendibles del arcanista.
export const ARC_IDS = [
  "acDis", "acVoid", "acSing", "acDrain", "acGather", "acVolley", "acExtract", "acEmbed",
  "acPush", "acPull", "acCollision", "acTeleport", "acSlow", "acHaste", "acZone", "acSheep",
  "acClone", "acGravity", "acSwap", "acCollapse", "acHug", "acTouch", "acVamp", "acChrono",
  "acHyper", "acWish", "acHole", "acOmni", "acUbi"
];

// Acciones auxiliares internas del arcanista: siguen en S y en sus mecanismos especiales.
export const ARC_AUXILIARY_IDS = ["acOmniNext", "acUbiSwap", "acStar"];

// Nombres históricos conservados en S para migraciones y el Eco del místico.
export const ARC_LEGACY_IDS = ["laser", "teleport", "chrono", "stars", "drain"];

export const ARC = Object.fromEntries(
  ARC_IDS.map(key => [key, abilities[key]])
);
