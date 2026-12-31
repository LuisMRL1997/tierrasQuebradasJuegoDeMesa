export const abilities = {
  "strike": [
    "Golpe de Aura",
    "enemy",
    1,
    1,
    "Golpe físico reforzado por Aura."
  ],
  "cry": [
    "Grito de guerra",
    "self",
    0,
    1,
    "Potencia el siguiente ataque del grupo."
  ],
  "charge": [
    "Carga",
    "enemy",
    3,
    1,
    "Corre hacia un enemigo y golpéalo."
  ],
  "roar": [
    "Grito desafiante",
    "self",
    0,
    1,
    "Atrae la atención de los enemigos durante una ronda por nivel."
  ],
  "rage": [
    "Furia de Aura",
    "enemy",
    1,
    2,
    "Golpe cuerpo a cuerpo reforzado por Aura. Su daño escala con el rango, las estadísticas y el arma."
  ],
  "sniper": [
    "Disparo de francotirador",
    "enemy",
    1,
    3,
    "3 acciones · Daño del ataque a distancia + 15 + Astucia. Crítico garantizado sin alterar el contador. Alcance del arma +4."
  ],
  "bladeStorm": [
    "Filotormenta",
    "self",
    0,
    3,
    "2 acciones · Tres golpes cuerpo a cuerpo + Astucia contra todos los enemigos adyacentes. Entre giros puedes avanzar una casilla."
  ],
  "stampede": [
    "Estampida",
    "self",
    0,
    3,
    "1 acción · Grito de 3 + Astucia. Tú ahora y cada aliado alcanzado en su siguiente turno ganáis un movimiento gratis con +5 casillas."
  ],
  "adrenaline": [
    "Adrenalina",
    "self",
    0,
    2,
    "Acciones libres durante este turno."
  ],
  "disarm": [
    "Desarmar",
    "enemy",
    1,
    1,
    "Impide ataques básicos, lanzamientos y críticos durante el siguiente turno enemigo."
  ],
  "guardAura": [
    "Aura de protección",
    "self",
    0,
    2,
    "Protección móvil para el grupo."
  ],
  "baHymn": [
    "Himno",
    "self",
    0,
    1,
    "Recupera 1 FV en grupo y potencia la siguiente habilidad ofensiva. Una vez por combate."
  ],
  "baExecute": [
    "Ejecutar",
    "enemy",
    1,
    1,
    "Golpe contra un enemigo con menos del 50 % de PS. Una vez por turno."
  ],
  "baProvoke": [
    "Provocar",
    "enemy",
    4,
    1,
    "Obliga al enemigo a perseguirte. Una vez por combate."
  ],
  "focusShot": [
    "Disparo concentrado",
    "enemy",
    2,
    1,
    "Recupera 3 FV después del impacto."
  ],
  "heavyShot": [
    "Disparo potente",
    "enemy",
    2,
    3,
    "Disparo de gran potencia."
  ],
  "berserk": [
    "Berserker",
    "self",
    0,
    1,
    "Requiere arma cuerpo a cuerpo. Obtienes 2 de Ira si tienes el talento y 2 acciones físicas este turno. Una vez por combate."
  ],
  "baShock": [
    "Conmocionar",
    "enemy",
    4,
    1,
    "Grito dirigido que atonta al objetivo."
  ],
  "baClamor": [
    "Clamor de combate",
    "enemy",
    4,
    1,
    "Libera un grito reforzado por Aura que proyecta presión contra un adversario distante."
  ],
  "baRage": [
    "Rabia",
    "self",
    0,
    1,
    "Intensifica el Aura por músculos y articulaciones para golpear con mayor contundencia."
  ],
  "baFrenzyCombat": [
    "Frenesí de combate",
    "self",
    0,
    0,
    "Enfoca la Ira para superar sus límites de coordinación y precisión."
  ],
  "baFrenzyWar": [
    "Frenesí de guerra",
    "self",
    0,
    0,
    "Concentra la Ira en pecho y cuello y amplifica la voz mediante Aura."
  ],
  "baFrenzyChallenge": [
    "Frenesí de desafío",
    "self",
    0,
    0,
    "Refuerza el cuerpo y adopta una postura firme que invita al adversario a enfrentarlo."
  ],
  "baFury": [
    "Furia",
    "self",
    0,
    1,
    "Grito que daña a los enemigos cercanos. Frenesí de guerra recupera su uso y potencia su siguiente ejecución."
  ],
  "separate": [
    "Separación",
    "enemy",
    1,
    1,
    "Salta hacia atrás y lanza un arma si dispones de munición. Una vez por combate."
  ],
  "knockdown": [
    "Derribar",
    "enemy",
    1,
    1,
    "Aturde durante un turno. Una vez por combate."
  ],
  "lowKick": [
    "Patada",
    "enemy",
    1,
    1,
    "El objetivo pierde una acción y no puede usar habilidades en su siguiente turno. Una vez por combate."
  ],
  "shout": [
    "Fuerza implacable",
    "area",
    3,
    1,
    "Grito en cono que atonta."
  ],
  "maneuver": [
    "Maniobra",
    "enemy",
    1,
    1,
    "Lanza un arma arrojadiza y elige su rebote."
  ],
  "prepare": [
    "Preparación",
    "self",
    0,
    1,
    "Evita el siguiente ataque y responde."
  ],
  "intervene": [
    "Intervención",
    "ally",
    3,
    1,
    "Corre junto a un aliado e intercepta su próximo ataque recibido."
  ],
  "headhunter": [
    "Rebanacabezas",
    "enemy",
    1,
    1,
    "Lanza un arma arrojadiza con fuerza sobrenatural."
  ],
  "pummel": [
    "Zurrar",
    "enemy",
    1,
    1,
    "Golpea y debilita al enemigo."
  ]
};

// Metadatos de progresión de esta clase (docs/progression-metadata.md).
const anySkill=(...keys)=>({any:keys.map(skill=>({skill}))});
const synergy=(reason,...keys)=>({synergies:[{when:anySkill(...keys),reason}]});
const affinity=(reason,...keys)=>({affinity:[{when:anySkill(...keys),reason}]});
const skill=(start,categories,advice={},ranks=5)=>({
  levels:Array.from({length:ranks},(_,i)=>start+2*i),categories,...advice
});
const initial=['initialOffense','offense'];
const melee=['pummel','charge','rage','baExecute','disarm','berserk','knockdown','lowKick','bladeStorm'];
const throws=['headhunter','separate','maneuver','focusShot','heavyShot','sniper'];
const shouts=['baClamor','baShock','shout','baFury','cry','baHymn','roar','baProvoke','stampede'];
export const skillMetadata={
  pummel:skill(1,initial,synergy('Combina con Carga y Paliza.','charge')),
  headhunter:skill(1,initial,synergy('Aprovecha las arrojadizas y Separación.',...throws.filter(k=>k!=='headhunter'))),
  charge:skill(1,[...initial,'mobility'],synergy('Permite preparar Zurrar con Paliza.','pummel','baExecute')),
  baClamor:skill(1,initial,synergy('Genera Ira y complementa los gritos.',...shouts.filter(k=>k!=='baClamor'))),
  baRage:skill(1,['offense'],affinity('Potencia el daño con armas.',...melee,...throws)),
  baFrenzyCombat:skill(1,['offense'],affinity('Potencia Pericia y las técnicas con armas.',...melee,...throws)),
  intervene:skill(1,['defense','mobility']),
  cry:skill(1,['support']),
  rage:skill(3,['offense'],affinity('Complementa el combate cuerpo a cuerpo.',...melee.filter(k=>k!=='rage'))),
  baFury:skill(3,['offense'],synergy('Frenesí de guerra recupera su uso.','baFrenzyWar')),
  baShock:skill(3,['offense','control'],synergy('Combina con otras técnicas de grito.',...shouts.filter(k=>k!=='baShock'))),
  baProvoke:skill(3,['control','defense'],synergy('Protege al grupo mediante provocaciones.','baFrenzyChallenge','intervene','guardAura')),
  baFrenzyChallenge:skill(3,['defense','control'],synergy('Complementa la protección del grupo.','intervene','baProvoke','guardAura')),
  separate:skill(3,['mobility','offense'],synergy('Permite lanzar Rebanacabezas mediante Acrobacia.','headhunter')),
  disarm:skill(3,['offense','control'],affinity('Requiere combate cercano.',...melee.filter(k=>k!=='disarm'))),
  focusShot:skill(3,['offense'],affinity('Aprovecha ataques a distancia.',...throws.filter(k=>k!=='focusShot'))),
  guardAura:skill(3,['defense','support']),
  berserk:skill(3,['offense'],affinity('Requiere arma de cuerpo a cuerpo.',...melee.filter(k=>k!=='berserk'))),
  roar:skill(5,['control','defense'],synergy('Complementa las provocaciones.','baProvoke','baFrenzyChallenge')),
  baFrenzyWar:skill(5,['offense'],affinity('Refuerza tus gritos ofensivos.',...shouts)),
  baHymn:skill(5,['support']),
  shout:skill(5,['offense','control'],synergy('Complementa los gritos.',...shouts.filter(k=>k!=='shout'))),
  baExecute:skill(5,['offense'],affinity('Remata enemigos en combate cercano.',...melee.filter(k=>k!=='baExecute'))),
  knockdown:skill(5,['offense','control'],affinity('Complementa el combate cercano.',...melee.filter(k=>k!=='knockdown'))),
  lowKick:skill(5,['offense','control'],affinity('Complementa el combate cercano.',...melee.filter(k=>k!=='lowKick'))),
  adrenaline:skill(7,['support']),
  heavyShot:skill(7,['offense'],affinity('Aprovecha una build de ataques a distancia.',...throws.filter(k=>k!=='heavyShot'))),
  maneuver:skill(7,['offense'],affinity('Aprovecha las arrojadizas.',...throws.filter(k=>k!=='maneuver'))),
  prepare:skill(7,['defense','offense']),
  sniper:skill(20,['ultimate','offense'],affinity('Complementa las técnicas a distancia.',...throws.filter(k=>k!=='sniper')),1),
  bladeStorm:skill(20,['ultimate','offense'],affinity('Complementa el combate cercano.',...melee.filter(k=>k!=='bladeStorm')),1),
  stampede:skill(20,['ultimate','offense','support'],synergy('Complementa el repertorio de gritos.',...shouts.filter(k=>k!=='stampede')),1)
};
