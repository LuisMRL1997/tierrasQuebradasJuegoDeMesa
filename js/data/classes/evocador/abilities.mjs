export const abilities = {
  "viridian": [
    "Lanza viridian",
    "enemy",
    4,
    1,
    "Proyectil de Éter condensado."
  ],
  "barrier": [
    "Barrera de Éter",
    "empty",
    3,
    1,
    "Crea un obstáculo durante 2 rondas."
  ],
  "liberate": [
    "Liberación",
    "ally",
    4,
    1,
    "Libera de ataduras y otorga protección temporal."
  ],
  "ward": [
    "Santuario",
    "ally",
    4,
    2,
    "Protege con 7 puntos de barrera y libera ataduras."
  ],
  "dominate": [
    "Dominación",
    "enemy",
    3,
    2,
    "Muerte · obliga al objetivo a atacar a un enemigo cercano."
  ],
  "evAegis": [
    "Égida",
    "self",
    0,
    3,
    "Escudos para el grupo."
  ],
  "evHaven": [
    "Santuario",
    "area",
    2,
    2,
    "Zona de protección."
  ],
  "evBurst": [
    "Explosión cadavérica",
    "skeleton",
    2,
    1,
    "Sacrifica un esqueleto aliado."
  ],
  "evWither": [
    "Marchitamiento espiritual",
    "enemy",
    2,
    2,
    "Entumecimiento al atacar."
  ],
  "evBone": [
    "Armadura ósea",
    "ally",
    2,
    1,
    "Sacrifica un esqueleto para proteger a un aliado."
  ],
  "evGrowth": [
    "Cristalización forzada",
    "enemy",
    2,
    2,
    "Genera cristales automáticamente."
  ],
  "evSleep": [
    "Hibernación",
    "ally",
    1,
    2,
    "Invulnerable hasta el inicio del próximo turno."
  ],
  "evDivine": [
    "Escudo divino",
    "self",
    0,
    5,
    "Invulnerabilidad personal."
  ],
  "evFinal": [
    "Sacrificio final",
    "ally",
    2,
    5,
    "Muere para proteger a un compañero."
  ],
  "evshield": [
    "Escudo",
    "ally",
    1,
    1,
    "Armadura mágica de protección y durabilidad."
  ],
  "evwall": [
    "Muro de cristal",
    "empty",
    2,
    2,
    "Tres segmentos destructibles; un muro activo."
  ],
  "evpreserve": [
    "Preservación",
    "ally",
    1,
    2,
    "Evita una muerte. Una vez por combate."
  ],
  "evanchor": [
    "Anclaje espiritual",
    "ally",
    1,
    1,
    "Libera e impide inmovilización hasta tu próximo turno."
  ],
  "evcrystal": [
    "Misil de cristal",
    "enemy",
    2,
    1,
    "Incrusta un cristal de Éter."
  ],
  "evlance": [
    "Lanza de cristal",
    "enemy",
    3,
    2,
    "Dos cristales e inmovilización. Una vez por combate."
  ],
  "evpath": [
    "Senda espectral",
    "ally",
    1,
    1,
    "+1 casilla al moverse. Atraviesa obstáculos y enemigos, inflige 2 + Astucia del lanzador y reduce la amenaza hasta moverse, atacar o comenzar el turno siguiente."
  ],
  "evchill": [
    "Toque gélido",
    "enemy",
    0,
    1,
    "Reduce movimiento y daño del próximo ataque."
  ],
  "evmist": [
    "Misil de niebla",
    "enemy",
    2,
    1,
    "Acumula Entumecimiento espiritual."
  ],
  "evprison": [
    "Aprisionar",
    "enemy",
    1,
    2,
    "Inmoviliza y causa daño durante dos turnos. Acumula Resonancia por impacto."
  ],
  "evbind": [
    "Ataduras",
    "enemy",
    2,
    1,
    "Reduce 2 casillas de movimiento durante dos turnos. Acumula Resonancia por impacto."
  ],
  "evraise": [
    "Levantar muerto",
    "corpseEnemy",
    1,
    2,
    "Invoca un esqueleto desde un cadáver."
  ],
  "evmortify": [
    "Mortificar",
    "enemy",
    1,
    1,
    "Castiga acciones ofensivas durante dos turnos."
  ],
  "evshock": [
    "Choque etéreo",
    "enemy",
    0,
    1,
    "Marca de Resonancia con represalia."
  ],
  "evimpact": [
    "Impacto resonante",
    "enemy",
    0,
    1,
    "Activa una Resonancia."
  ],
  "evguard": [
    "Golpe protector",
    "enemy",
    0,
    1,
    "Golpea y genera o repara el escudo propio."
  ],
  "evwave": [
    "Onda etérea",
    "self",
    0,
    2,
    "Aplica Resonancia a enemigos adyacentes."
  ],
  "evrupture": [
    "Ruptura espiritual",
    "enemy",
    0,
    1,
    "Acumula Entumecimiento espiritual."
  ],
  "evtear": [
    "Desgarro espiritual",
    "enemy",
    0,
    2,
    "Castiga cada ataque durante dos turnos."
  ],
  "evrain": [
    "Lluvia de cristales",
    "self",
    0,
    3,
    "Definitiva de cristalización en área."
  ],
  "evrevive": [
    "Reanimar",
    "corpseAlly",
    2,
    3,
    "Definitiva: devuelve a la vida a un aliado."
  ],
  "evpossess": [
    "Posesión",
    "enemy",
    2,
    3,
    "Definitiva: controla un turno de un enemigo."
  ],
  "evShockWave": ["Onda de choque", "enemy", 2, 1, "Daño mágico y una carga adicional por estructura."],
  "evEnergyDischarge": ["Descarga de energía", "enemy", 2, 1, "Daño mágico y libera la Resonancia corporal alrededor del objetivo."]
};

export const EV_SKILLS = Object.fromEntries(
  Object.entries(abilities).filter(([key]) => key.startsWith('ev'))
);

// Metadatos de progresión de esta clase (docs/progression-metadata.md).
const anySkill = (...keys) => ({any:keys.map(skill=>({skill}))});
const affinity = (reason,...keys) => ({affinity:[{when:anySkill(...keys),reason}]});
const synergy = (reason,...keys) => ({synergies:[{when:anySkill(...keys),reason}]});
const linked = (reason,...keys) => ({...synergy(reason,...keys),incompatibleWith:[{when:{not:anySkill(...keys)},reason}]});
const skill = (start,categories,advice={},ranks=5) => ({
  levels:Array.from({length:ranks},(_,i)=>start+2*i),categories,...advice
});
const initial=['initialOffense','offense'];
const crystals=['evcrystal','evlance','evGrowth','evrain'];
const shields=['evshield','evguard','evAegis'];
const melee=['evshock','evguard','evrupture','evchill','evimpact','evtear','evwave','evpath'];
const mist=['evmist','evrupture','evWither','evtear','evchill','evpath'];
const resonance=['evshock','evwave'];
export const skillMetadata = {
  evcrystal:skill(1,initial,synergy('Acumula cristales con las demás técnicas cristalinas.',...crystals.slice(1))),
  evmist:skill(1,initial,synergy('Acumula Entumecimiento junto a otras técnicas espirituales.',...mist.slice(1))),
  evshock:skill(1,initial,{...affinity('Encaja con el combate cercano y las represalias.',...melee.filter(k=>k!=='evshock'),...shields),...synergy('Combina con Onda etérea e Impacto resonante.','evwave','evimpact')}),
  evguard:skill(1,[...initial,'defense'],synergy('Genera y repara Escudo.','evshield','evAegis','evshock')),
  evrupture:skill(1,initial,affinity('Acumula Entumecimiento en combate cercano.',...melee.filter(k=>k!=='evrupture'),'evmist','evWither')),
  evchill:skill(1,[...initial,'control'],affinity('Debilita a enemigos en combate cercano.',...melee.filter(k=>k!=='evchill'),'evbind')),
  evshield:skill(1,['initialSupport','defense','support'],synergy('Complementa la protección mediante Égida y Golpe protector.','evAegis','evguard','evshock')),
  evpath:skill(1,['mobility','support'],synergy('Facilita ataques físicos y atravesar enemigos.',...melee.filter(k=>k!=='evpath'))),
  evlance:skill(3,['offense','control'],synergy('Complementa la acumulación de cristales.','evcrystal','evGrowth','evrain')),
  evwall:skill(3,['defense','control'],synergy('Las estructuras generan Resonancia.','evShockWave','evshield','evAegis')),
  evanchor:skill(3,['defense','support']),
  evbind:skill(3,['control'],synergy('Carga Resonancia con los impactos de Onda de choque.','evShockWave','evprison')),
  evraise:skill(3,['support'],synergy('Permite sacrificar esqueletos y reforzar al grupo.','evBurst','evBone')),
  evmortify:skill(3,['offense','control'],synergy('Combina con represalias y debilitamiento.','evshock','evtear','evWither')),
  evimpact:skill(3,['offense'],affinity('Aprovecha marcas ofensivas de Resonancia.',...resonance)),
  evShockWave:skill(3,['offense'],affinity('Genera cargas extra en Aprisionar y Ataduras.','evprison','evbind')),
  evWither:skill(3,['control'],synergy('Acumula Entumecimiento con otras técnicas espirituales.',...mist.filter(k=>k!=='evWither'))),
  evAegis:skill(5,['defense','support'],synergy('Protege a todo el grupo y repara Escudos.',...shields.filter(k=>k!=='evAegis'))),
  evHaven:skill(5,['defense','support']),
  evBurst:skill(5,['offense'],linked('Necesita un esqueleto aliado: aprende Levantar muerto.','evraise')),
  evBone:skill(5,['defense','support'],linked('Necesita un esqueleto aliado: aprende Levantar muerto.','evraise')),
  evGrowth:skill(5,['offense'],synergy('Complementa la cristalización.',...crystals.filter(k=>k!=='evGrowth'))),
  evSleep:skill(5,['defense','support']),
  evpreserve:skill(5,['defense','support']),
  evprison:skill(5,['offense','control'],synergy('Completa el control con Ataduras y Onda de choque.','evbind','evShockWave')),
  evwave:skill(5,['offense'],synergy('Propaga marcas ofensivas de Resonancia.','evshock','evimpact')),
  evtear:skill(5,['offense','control'],affinity('Complementa ataques cercanos y represalias.',...melee.filter(k=>k!=='evtear'),'evmortify')),
  evEnergyDischarge:skill(5,['offense'],affinity('Aprovecha la Resonancia corporal al recibir impactos.','evguard','evshield','evshock','evpath')),
  evDivine:skill(7,['defense']),
  evFinal:skill(7,['defense','support']),
  evrain:skill(20,['ultimate','offense'],synergy('Definitiva de cristalización.',...crystals.filter(k=>k!=='evrain')),1),
  evrevive:skill(20,['ultimate','support'],{},1),
  evpossess:skill(20,['ultimate','offense','control'],synergy('Complementa la nigromancia y el control.','evraise','evprison','evmortify'),1)
};
