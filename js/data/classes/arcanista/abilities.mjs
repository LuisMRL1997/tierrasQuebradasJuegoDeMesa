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
    "Fisura breve que sigue el arma y se cierra al instante, sin alterar los taquiones."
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
    3,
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
    "Consume 1 taquión · Oveja durante dos turnos; cualquier daño rompe el efecto. No jefes. Una vez por combate."
  ],
  "acClone": [
    "Reflejo exacto",
    "empty",
    1,
    1,
    "Consume 1 taquión · Copia de 1 PS que atrae ataques. Dura hasta tu siguiente turno. Una vez por turno."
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
    "Consume 2 taquiones · Radio 3: doble nivel de daño, atrae hasta 3 casillas e inmoviliza junto al centro."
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
    "area",
    3,
    2,
    "Inflige 3 de daño base en radio 1. +1 daño y alcance por nivel. Consume 1 taquión."
  ],
  "acSleep": [
    "Dormir",
    "enemy",
    2,
    1,
    "Envuelve al adversario en un letargo breve que adormece su respuesta."
  ],
  "acPhotonGeyser": [
    "Géiser fotónico",
    "enemy",
    3,
    1,
    "Una concentración de energía arcana con aspecto de galaxia erupciona sobre el objetivo."
  ],
  "acTransfusion": [
    "Transfusión de taquiones",
    "self",
    0,
    0,
    "Disuelve una estrella orbital para reponer el cuerpo y la mente con energía arcana."
  ],
  "acStrangle": [
    "Estrangulamiento",
    "enemy",
    2,
    1,
    "Oprime el espacio en torno al blanco hasta dejarlo sin aliento."
  ],
  "acDrainForce": [
    "Drenar fuerza",
    "enemy",
    2,
    1,
    "Filamentos violetas sustraen el ímpetu de las técnicas enemigas y lo atraen hacia ti."
  ],
  "acDrainWill": [
    "Drenar voluntad",
    "enemy",
    2,
    0,
    "Arranca una chispa de determinación mediante corrientes del Abismo."
  ],
  "acAbyssDevour": [
    "Devoración abisal",
    "enemy",
    1,
    2,
    "Las corrientes violetas absorben vitalidad y condensan un taquión al instante."
  ],
  "acDrainSoul": [
    "Drenar alma",
    "enemy",
    2,
    1,
    "Dos estrellas alimentan un sifón profundo de vitalidad y voluntad."
  ],
  "acSingularCut": [
    "Corte singular",
    "enemy",
    1,
    1,
    "Un tajo adyacente que pliega el espacio-tiempo a lo largo de la hoja."
  ],
  "acGravityPull": [
    "Atracción gravitatoria",
    "enemy",
    3,
    1,
    "Un anillo de gravedad azul arrastra y sacude al enemigo hacia ti."
  ],
  "acPetrify": [
    "Petrificación",
    "enemy",
    2,
    2,
    "Tres estrellas inmovilizan la materia del adversario hasta convertirlo en piedra."
  ],
  "acTimeRewind": [
    "Retroceso temporal",
    "ally",
    2,
    2,
    "Invierte brevemente el flujo del tiempo alrededor de un aliado para devolverlo a su estado previo."
  ]
};

// Clasificación explícita: ARC contiene las 42 habilidades aprendibles del arcanista.
export const ARC_IDS = [
  "acDis", "acVoid", "acSing", "acDrain", "acGather", "acVolley", "acExtract", "acEmbed",
  "acPush", "acPull", "acCollision", "acTeleport", "acSlow", "acHaste", "acZone", "acSheep",
  "acClone", "acGravity", "acSwap", "acCollapse", "acHug", "acTouch", "acVamp", "acChrono",
  "acHyper", "acWish", "acHole", "acOmni", "acUbi",
  "acSleep", "acPhotonGeyser", "acTransfusion", "acStrangle", "acDrainForce", "acDrainWill",
  "acAbyssDevour", "acDrainSoul", "acSingularCut", "acGravityPull", "acPetrify", "acTimeRewind", "acStar"
];

export const TACHION_CAPACITY = 5;
export const TACHION_CHARGE_THRESHOLD = 3;

export const AC_TACHION_COST = {
  acStar: 1,
  acSheep: 1,
  acClone: 1,
  acHole: 2,
  acPhotonGeyser: 1,
  acTransfusion: 1,
  acStrangle: 1,
  acDrainSoul: 2,
  acSingularCut: 1,
  acGravityPull: 1,
  acPetrify: 3,
  acTimeRewind: 2
};

export const ARC_RANGE_RULES = {
  acStar: { move: 1, bonus: 2, perRank: 1 },
  acSleep: { move: 1, bonus: 2, perRank: 1 },
  acPhotonGeyser: { move: 1, bonus: 3, perRank: 1 },
  acTransfusion: { fixed: 0 },
  acStrangle: { move: 1, bonus: 2, perRank: 1 },
  acDrainForce: { move: 1, bonus: 2, perRank: 1 },
  acDrainWill: { move: 1, bonus: 2, perRank: 1 },
  acAbyssDevour: { move: 1, bonus: 1, perRank: 1 },
  acDrainSoul: { move: 1, bonus: 2, perRank: 1 },
  acSingularCut: { fixed: 1 },
  acGravityPull: { move: 1, bonus: 3, perRank: 1 },
  acPetrify: { move: 1, bonus: 2, perRank: 1 },
  acTimeRewind: { move: 1, bonus: 2, perRank: 1 }
};

// Acciones auxiliares internas del arcanista: siguen en S y en sus mecanismos especiales.
export const ARC_AUXILIARY_IDS = ["acOmniNext", "acUbiSwap"];

// Nombres históricos conservados en S para migraciones y el Eco del místico.
export const ARC_LEGACY_IDS = ["laser", "teleport", "chrono", "stars", "drain"];

export const ARC = Object.fromEntries(
  ARC_IDS.map(key => [key, abilities[key]])
);

// Metadatos de progresión de esta clase (docs/progression-metadata.md).
const ranks = start => Array.from({length:5}, (_, i) => start + i*2);
const technique = (start, categories, advice = {}) => ({levels:ranks(start), categories, ...advice});
const ultimate = (start, categories, advice = {}) => ({levels:[start], categories:['ultimate', ...categories], ...advice});
const withSkills = (reason, ...keys) => [{when:{any:keys.map(skill=>({skill}))}, reason}];
const close = withSkills('Aprovechas mejor esta técnica con ataques adyacentes o acercamientos ofensivos.',
  'acVoid','acHug','acTouch','acCollapse','acSingularCut');
const projectiles = withSkills('Combina con Ráfaga y las técnicas que aprovechan proyectiles incrustados.',
  'acVolley','acExtract','acEmbed');
const arcaneDrain = withSkills('Combina con los drenajes del Abismo.',
  'acDrain','acDrainForce','acDrainWill','acAbyssDevour','acDrainSoul');
// Afinidad con el recurso de clase; Ráfaga y Corte de vacío no generan taquiones.
export const AC_TACHION_GENERATOR_IDS = ['acDis','acSing','acDrain','acPush','acPull','acCollision','acGravity',
  'acSwap','acCollapse','acHug','acTouch','acHyper','acDrainForce','acDrainWill'];
const tachions = withSkills('Conviene aprender una técnica que genere taquiones para poder usar esta habilidad.',
  ...AC_TACHION_GENERATOR_IDS,'acAbyssDevour');
const initial = ['initialOffense','offense'];
const alternatives = (other, reason) => [{when:{skill:other},reason}];
const projectileInvestment = {any:[{skill:'acExtract'},{skill:'acEmbed'},{talent:'acCarve'},{talent:'acCarve2'},{talent:'acCarve3'}]};

export const skillMetadata = {
  acDis: technique(1, initial, {
    redundantWith:alternatives('acVoid','Ya tienes otra ofensiva principal; Desintegrar ofrece alcance a cambio de daño de arma.'),
    obsoletedBy:[{when:{all:[{skill:'acVolley'},{not:{skill:'acDis'}},{not:{any:[{talent:'acCrit'},{talent:'acNova'}]}}]},
      reason:'Ráfaga ya cubre tu ofensiva a distancia; Desintegrar sería una alternativa que no necesitas aprender.'}]
  }),
  acVoid: technique(1, initial, {
    redundantWith:alternatives('acDis','Ya tienes una ofensiva principal a distancia. Corte de vacío exige enfrentarte cuerpo a cuerpo.'),
    synergies:withSkills('Se aprovecha al acercarte a los enemigos.','acPull','acTeleport')
  }),
  acVolley: technique(1, initial, {
    obsoletedBy:[{when:{all:[{skill:'acDis'},{not:{skill:'acVolley'}},{not:projectileInvestment}]},
      reason:'Desintegrar ya cubre el ataque a distancia y no has invertido en proyectiles.'}]
  }),
  acDrain: technique(1,['offense','support']),
  acPush: technique(1,['offense','control']),
  acPull: technique(1,['control','mobility'],{affinity:close}),
  acTeleport: technique(1,['mobility','support']),
  acTransfusion: technique(1,['support'],{affinity:tachions}),
  acSing: technique(3,['offense','control'],{synergies:withSkills('Agrupa enemigos para ataques de área.','acStar','acGravityPull')}),
  acExtract: technique(3,['offense'],{affinity:projectiles}),
  acEmbed: technique(3,['offense'],{affinity:projectiles}),
  acSlow: technique(3,['control']),
  acClone: technique(3,['defense','control'],{affinity:tachions}),
  acHug: technique(3,['offense'],{affinity:close}),
  acTouch: technique(3,['offense','support'],{affinity:close}),
  acPhotonGeyser: technique(3,['offense'],{affinity:tachions}),
  acStar: technique(3,['offense'],{affinity:tachions,synergies:withSkills('Los enemigos agrupados reciben el daño de área.','acSing','acGravityPull')}),
  acDrainForce: technique(3,['offense','control','support'],{affinity:arcaneDrain}),
  acDrainWill: technique(3,['offense','control','support'],{affinity:arcaneDrain}),
  acSleep: technique(3,['control']),
  acCollision: technique(5,['offense','control'],{synergies:withSkills('Combina desplazamientos y choques.','acPush')}),
  acZone: technique(5,['control'],{synergies:withSkills('Dificulta todavía más el movimiento enemigo.','acSlow','acGravity')}),
  acGravity: technique(5,['offense','control']),
  acSwap: technique(5,['offense','mobility'],{affinity:close}),
  acVamp: technique(5,['support'],{affinity:close}),
  acSheep: technique(5,['control'],{affinity:tachions}),
  acStrangle: technique(5,['offense','control'],{affinity:tachions}),
  acAbyssDevour: technique(5,['offense','support'],{affinity:arcaneDrain}),
  acSingularCut: technique(5,['offense'],{affinity:close}),
  acGravityPull: technique(5,['offense','control'],{affinity:tachions,synergies:withSkills('Atrae enemigos para golpes adyacentes o de área.','acVoid','acSing','acStar')}),
  acHaste: technique(7,['support']),
  acCollapse: technique(7,['offense'],{affinity:close}),
  acDrainSoul: technique(7,['offense','support'],{affinity:arcaneDrain}),
  acPetrify: technique(7,['control'],{affinity:tachions}),
  acTimeRewind: technique(7,['support','defense'],{affinity:tachions}),
  acChrono: ultimate(5,['control']),
  acHyper: ultimate(5,['offense']),
  acWish: ultimate(9,['offense']),
  acHole: ultimate(7,['offense','control'],{affinity:tachions}),
  acOmni: ultimate(5,['offense'],{affinity:close}),
  acUbi: ultimate(7,['defense','mobility'],{synergies:withSkills('Encaja en una build que usa copias y teletransporte.','acClone','acTeleport')})
};
