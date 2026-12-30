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
export const skillMetadata = {};
