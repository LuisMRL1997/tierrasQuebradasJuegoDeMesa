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
    "Encanta armadura · Pericia"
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
    "3 acciones. Requiere Disparo de pulsos. Seis disparos normales sin acción ni FV durante este turno; consumen munición, incluso si agotas el Aura."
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
    "Pericia"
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
const anySkill=(...keys)=>({any:keys.map(skill=>({skill}))});
const synergy=(when,reason)=>({synergies:[{when,reason}]});
const affinity=(when,reason)=>({affinity:[{when,reason}]});
const skill=(start,categories,advice={},ranks=5)=>({
  levels:Array.from({length:ranks},(_,i)=>start+i*2),categories,...advice
});
const initial=['initialOffense','offense'];
const support=['initialSupport','support'];
const pistol=synergy({weaponFamily:[3]},'La pistola aporta +1 daño y +1 alcance a la munición, pero no es obligatoria.');
const melee=affinity({not:{weaponFamily:[3]}},'Aprovecha un arma cuerpo a cuerpo.');
export const skillMetadata={
  pulse:skill(1,initial,pistol),
  turret:skill(1,initial,synergy({talent:'enCollector'},'Aprovecha la munición de Recolector.')),
  enGrenade:skill(1,initial),
  enSuper:skill(1,initial,melee),
  enImprove:skill(1,initial,melee),
  enRepair:skill(1,support),
  jet:skill(1,['mobility']),
  enEdge:skill(1,support),
  enFocus:skill(1,support),
  enLife:skill(1,support),
  enWill:skill(1,['support']),
  enIntense:skill(3,['offense'],pistol),
  enShoulder:skill(3,['offense'],synergy(anySkill('turret','enRepair'),'Complementa una build de artilugios.')),
  enSkate:skill(3,['mobility'],synergy({skill:'enHarpoon'},'Permite arrastrar con Arpón.')),
  enContact:skill(3,['offense','control']),
  enCrit:skill(3,['support']),
  enBlunt:skill(3,['support','control']),
  enDrive:skill(3,['support']),
  enInsight:skill(3,['support']),
  enSkill:skill(3,['support']),
  enHarpoon:skill(3,['offense','control'],synergy({skill:'enSkate'},'Combina con Patines.')),
  overload:skill(5,['offense']),
  enProximity:skill(5,['offense','control']),
  enDismantle:skill(5,['control']),
  enFlare:skill(5,['support']),
  enChannel:skill(5,['support']),
  enAdapt:skill(5,['support']),
  enLight:skill(5,['support','mobility']),
  enCharged:skill(7,['offense','control'],pistol),
  enMissile:skill(7,['offense'],synergy(anySkill('enGrenade','enFlare'),'Combina con granadas y bengalas mediante talentos.')),
  enHeavy:skill(7,['control']),
  enTime:skill(20,['ultimate','offense'],pistol,1),
  enSuit:skill(20,['ultimate','defense'],{},1),
  enMaster:skill(20,['ultimate','support'],{},1)
};
