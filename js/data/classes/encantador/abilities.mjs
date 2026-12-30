export const abilities = {
  "pulse": [
    "Disparo de pulsos",
    "enemy",
    5,
    1,
    "Ignora 1 de protección."
  ],
  "jet": [
    "Propulsor",
    "empty",
    4,
    1,
    "Desplazamiento mediante jetpack de Aura."
  ],
  "turret": [
    "Torreta automática",
    "empty",
    2,
    2,
    "Inmóvil. Carga una arrojadiza al desplegarla. Dispara una vez por fase enemiga si tiene munición y objetivo."
  ],
  "overload": [
    "Sobrecarga",
    "area",
    4,
    2,
    "Explosión de pulsos que daña a los enemigos de la zona."
  ],
  "enRepair": [
    "Robot de reparación",
    "ally",
    2,
    2,
    "Repara la armadura al iniciar el turno del portador."
  ],
  "enShoulder": [
    "Torreta de hombro",
    "ally",
    2,
    2,
    "Consume una arrojadiza. Dispara al terminar el turno del portador."
  ],
  "enIntense": [
    "Disparo de pulsos intensificado",
    "enemy",
    5,
    2,
    "Ignora la mitad de la protección."
  ],
  "enCharged": [
    "Disparo de pulsos cargado",
    "enemy",
    7,
    3,
    "Consume dos acciones."
  ],
  "enSuper": [
    "Superencantamiento",
    "self",
    0,
    1,
    "Potencia el siguiente golpe normal cuerpo a cuerpo sin reemplazar el encantamiento del arma."
  ],
  "enSkate": [
    "Patines propulsores",
    "self",
    0,
    1,
    "Sin acción. Concede un movimiento gratis este turno. Una vez por turno."
  ],
  "enGrenade": [
    "Granada mágica",
    "area",
    2,
    2,
    "Explota al inicio de tu próximo turno. Solo daña enemigos."
  ],
  "enContact": [
    "Mina de contacto",
    "empty",
    2,
    1,
    "Detona al pisarla un enemigo. Solo daña a quien la activa."
  ],
  "enProximity": [
    "Mina de proximidad",
    "empty",
    2,
    2,
    "Detona al acercarse un enemigo y daña a los enemigos en un radio de 1."
  ],
  "enEdge": [
    "Filo encantado",
    "ally",
    2,
    1,
    "Encanta arma · Desgarro"
  ],
  "enCrit": [
    "Precisión",
    "ally",
    2,
    1,
    "Encanta arma · daño crítico y progreso de críticos"
  ],
  "enFocus": [
    "Amplificación",
    "ally",
    2,
    1,
    "Encanta arma · daño de habilidades"
  ],
  "enBlunt": [
    "Contundencia",
    "ally",
    2,
    1,
    "Encanta arma · durabilidad y provocación"
  ],
  "enDrive": [
    "Propulsión",
    "ally",
    2,
    1,
    "Encanta arma · daño y alcance de arrojadizas"
  ],
  "enChannel": [
    "Canalización",
    "ally",
    2,
    1,
    "Encanta arma · Espíritu a cambio de daño"
  ],
  "enLife": [
    "Fortaleza",
    "ally",
    2,
    1,
    "Encanta armadura · Aguante"
  ],
  "enWill": [
    "Serenidad",
    "ally",
    2,
    1,
    "Encanta armadura · Espíritu"
  ],
  "enInsight": [
    "Clarividencia",
    "ally",
    2,
    1,
    "Encanta armadura · Astucia"
  ],
  "enAdapt": [
    "Adaptabilidad",
    "ally",
    2,
    1,
    "Encanta armadura · Versatilidad"
  ],
  "enSkill": [
    "Habilidad",
    "ally",
    2,
    1,
    "Encanta armadura · Destreza"
  ],
  "enLight": [
    "Ligereza",
    "ally",
    2,
    1,
    "Encanta armadura · Agilidad"
  ],
  "enTime": [
    "Tiempo bala",
    "self",
    0,
    3,
    "3 acciones. Requiere Disparo de pulsos y pistola. Seis disparos normales gratis durante este turno, incluso si agotas el Aura."
  ],
  "enSuit": [
    "Exotraje",
    "self",
    0,
    3,
    "3 acciones. 15 + nivel en PS propios, 3 de protección, +5 Fuerza, +3 al golpe cuerpo a cuerpo y −2 de movimiento (mínimo 1). Permite Eyección."
  ],
  "enMaster": [
    "Obra maestra",
    "ally",
    3,
    3,
    "3 acciones. +5 Agilidad, Versatilidad y Aguante para ti o un compañero hasta el final del combate. Conserva los demás encantamientos."
  ],
  "enEject": [
    "Eyección",
    "empty",
    4,
    0,
    "1 acción. Salta hasta 4 casillas y destruye el exotraje. Daño igual a tu nivel a enemigos adyacentes al punto de partida."
  ],
  "enHarpoon": [
    "Arpón",
    "enemy",
    1,
    1,
    "Ataque cuerpo a cuerpo. Ambos deben permanecer adyacentes. Patines permite arrastrar. Puedes soltar el cable gratis."
  ],
  "enDismantle": [
    "Robot desmantelador",
    "enemy",
    3,
    1,
    "Elimina durabilidad de inmediato y al inicio de cada turno del encantador. No daña los PS."
  ],
  "enMissile": [
    "Misil rápido",
    "enemy",
    3,
    2,
    "Sin acción. Explosión inmediata. El daño aumenta según el porcentaje de PS perdido por cada enemigo."
  ],
  "enFlare": [
    "Bengala",
    "area",
    5,
    1,
    "Ilumina una zona durante dos turnos."
  ],
  "enHeavy": [
    "Encantamiento pesado",
    "enemy",
    1,
    5,
    "Resta una acción por turno hasta terminar el combate. Solo contra rivales con dos o más acciones. Una vez por combate."
  ],
  "enImprove": [
    "Mejorar arma",
    "self",
    0,
    2,
    "+1 de daño cuerpo a cuerpo hasta el final del combate. Una vez por turno. Requiere arma cuerpo a cuerpo."
  ]
};

export const enchants32 = {
  "enEdge": [
    "Filo encantado",
    "arma",
    "Desgarro"
  ],
  "enCrit": [
    "Precisión",
    "arma",
    "daño crítico y progreso de críticos"
  ],
  "enFocus": [
    "Amplificación",
    "arma",
    "daño de habilidades"
  ],
  "enBlunt": [
    "Contundencia",
    "arma",
    "durabilidad y provocación"
  ],
  "enDrive": [
    "Propulsión",
    "arma",
    "daño y alcance de arrojadizas"
  ],
  "enChannel": [
    "Canalización",
    "arma",
    "Espíritu a cambio de daño"
  ],
  "enLife": [
    "Fortaleza",
    "armadura",
    "Aguante"
  ],
  "enWill": [
    "Serenidad",
    "armadura",
    "Espíritu"
  ],
  "enInsight": [
    "Clarividencia",
    "armadura",
    "Astucia"
  ],
  "enAdapt": [
    "Adaptabilidad",
    "armadura",
    "Versatilidad"
  ],
  "enSkill": [
    "Habilidad",
    "armadura",
    "Destreza"
  ],
  "enLight": [
    "Ligereza",
    "armadura",
    "Agilidad"
  ]
};

// Clasificación explícita de tech32: 9 artilugios base + los 12 encantamientos de arma y armadura.
const TECH32_DEVICE_IDS = [
  "enRepair", "enShoulder", "enIntense", "enCharged", "enSuper",
  "enSkate", "enGrenade", "enContact", "enProximity"
];
export const TECH32_IDS = [...TECH32_DEVICE_IDS, ...Object.keys(enchants32)];

// Habilidades del encantador que permanecen en S pero fuera de tech32.
export const TECH32_EXCLUDED_IDS = [
  "enTime", "enSuit", "enMaster", "enEject", "enHarpoon",
  "enDismantle", "enMissile", "enFlare", "enHeavy", "enImprove"
];

export const tech32 = Object.fromEntries(
  TECH32_IDS.map(key => [key, abilities[key]])
);

// Metadatos de progresión de esta clase (docs/progression-metadata.md).
export const skillMetadata = {};
