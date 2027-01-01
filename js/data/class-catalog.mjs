import { CLASS_THEMES } from './class-themes.mjs';

function codex(energyTitle, loreIntro, { darkAspect, overexertion } = {}) {
  return {
    energyTitle,
    lore: [loreIntro, darkAspect, overexertion].filter(Boolean).join(' '),
    loreIntro,
    darkAspect,
    overexertion
  };
}

export const C = {
  "aruspice": {
    "name": "Teurgo",
    "energy": "Radiancia",
    "color": CLASS_THEMES.aruspice.accent,
    ...codex("Radiancia", "Canalizan una energía dorada que les permite sanar heridas, potenciar otras magias, controlar la vegetación y generar llamas sagradas.", {
      darkAspect: "Su faceta oscura, el Pecado, se especializa en el sufrimiento y la manipulación de la sangre y la carne.",
      overexertion: "El abuso de la Radiancia provoca un intenso calor corporal."
    }),
    "mark": "✦",
    "role": "Sanación y apoyo",
    "attrs": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "skills": [
      "tiger",
      "spiral",
      "heal",
      "boost",
      "calm",
      "herbal",
      "bear",
      "lash",
      "wounds",
      "agony",
      "fury",
      "scratch",
      "vine",
      "bindVines",
      "tearFlesh",
      "bloodPrice",
      "rejuvenate",
      "expiation",
      "penance",
      "thorns",
      "seed",
      "flower",
      "bird",
      "corona",
      "bloodcorrupt",
      "wolf",
      "radTransfusion",
      "radPrayer",
      "radConsecration",
      "radGrass",
      "radDrainingSeeds",
      "radTempt"
    ]
  },
  "conjurador": {
    "name": "Zahorí",
    "energy": "Barión",
    "color": CLASS_THEMES.conjurador.accent,
    ...codex("Barión", "Conjuran los elementos de la naturaleza, como el fuego, el agua, el hielo, la tierra y la electricidad. Pueden invocar familiares elementales y combinar distintas afinidades.", {
      darkAspect: "Su faceta oscura, el Caos, altera las propiedades naturales de los elementos.",
      overexertion: "El abuso del Barión provoca mareos, náuseas y agotamiento."
    }),
    "mark": "◆",
    "role": "Elementos y familiares",
    "attrs": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "skills": [
      "bomb",
      "beetle",
      "normal"
    ]
  },
  "evocador": {
    "name": "Hechicero",
    "energy": "Éter",
    "color": CLASS_THEMES.evocador.accent,
    ...codex("Éter", "Crean barreras protectoras, estructuras cristalinas y manifestaciones espectrales. Poseen una estrecha conexión con el mundo espiritual y pueden preservar la vida.", {
      darkAspect: "Su faceta oscura, la nigromancia, permite controlar espíritus, reanimar cadáveres y poseer a los vivos.",
      overexertion: "El abuso del Éter provoca frío e inmovilidad."
    }),
    "mark": "⬡",
    "role": "Protección y liberación",
    "attrs": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "skills": [
      "evAegis",
      "evHaven",
      "evBurst",
      "evWither",
      "evBone",
      "evGrowth",
      "evSleep",
      "evDivine",
      "evFinal",
      "evshield",
      "evwall",
      "evpreserve",
      "evanchor",
      "evcrystal",
      "evlance",
      "evpath",
      "evchill",
      "evmist",
      "evprison",
      "evbind",
      "evraise",
      "evmortify",
      "evshock",
      "evimpact",
      "evguard",
      "evwave",
      "evrupture",
      "evtear",
      "evrain",
      "evrevive",
      "evpossess",
      "evShockWave",
      "evEnergyDischarge"
    ]
  },
  "arcanista": {
    "name": "Arcanista",
    "energy": "Energía Arcana",
    "color": CLASS_THEMES.arcanista.accent,
    ...codex("Arcano", "Manipulan el espacio y el tiempo mediante la telequinesis, la teletransportación y la creación de singularidades.", {
      darkAspect: "Su faceta oscura, el Abismo, permite absorber energía y alterar la realidad.",
      overexertion: "El uso excesivo de lo Arcano provoca la pérdida progresiva de los sentidos."
    }),
    "mark": "✧",
    "role": "Daño y espacio-tiempo",
    "attrs": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "skills": [
      "acDis",
      "acVoid",
      "acSing",
      "acDrain",
      "acVolley",
      "acExtract",
      "acEmbed",
      "acPush",
      "acPull",
      "acCollision",
      "acTeleport",
      "acSlow",
      "acHaste",
      "acZone",
      "acSheep",
      "acClone",
      "acGravity",
      "acSwap",
      "acCollapse",
      "acHug",
      "acTouch",
      "acVamp",
      "acChrono",
      "acHyper",
      "acWish",
      "acHole",
      "acOmni",
      "acUbi",
      "acSleep",
      "acPhotonGeyser",
      "acTransfusion",
      "acStrangle",
      "acDrainForce",
      "acDrainWill",
      "acAbyssDevour",
      "acDrainSoul",
      "acSingularCut",
      "acGravityPull",
      "acPetrify",
      "acTimeRewind",
      "acStar"
    ]
  },
  "barbaro": {
    "name": "Bárbaro",
    "energy": "Aura",
    "color": CLASS_THEMES.barbaro.accent,
    ...codex("Aura interna", "Canalizan el Aura a través de sus cuerpos para adquirir fuerza, velocidad, agilidad y resistencia sobrehumanas. Despiertan su poder mediante el entrenamiento y la disciplina, aunque sus reservas de energía se agotan rápidamente."),
    "mark": "⚔",
    "role": "Combate y gritos",
    "attrs": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "skills": [
      "adrenaline",
      "disarm",
      "guardAura",
      "sniper",
      "bladeStorm",
      "stampede",
      "baHymn",
      "baExecute",
      "baProvoke",
      "focusShot",
      "heavyShot",
      "berserk",
      "baShock",
      "baFury",
      "separate",
      "knockdown",
      "lowKick",
      "shout",
      "maneuver",
      "prepare",
      "charge",
      "intervene",
      "headhunter",
      "cry",
      "pummel",
      "baClamor",
      "baRage",
      "baFrenzyCombat",
      "baFrenzyWar",
      "baFrenzyChallenge"
    ]
  },
  "encantador": {
    "name": "Encantador",
    "energy": "Aura",
    "color": CLASS_THEMES.encantador.accent,
    ...codex("Aura externa", "Canalizan el Aura hacia objetos inanimados, otorgándoles propiedades sobrenaturales. Destacan por su ingenio y capacidad inventiva, desarrollando armas, armaduras y dispositivos tecnológicos potenciados mediante la magia."),
    "mark": "⚙",
    "role": "Artilugios y drones",
    "innate": "Ingenio innato: dispone de 3 acciones base por turno en lugar de 2.",
    "attrs": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "skills": [
      "pulse",
      "jet",
      "enRepair",
      "enShoulder",
      "enIntense",
      "enCharged",
      "enSuper",
      "enSkate",
      "enGrenade",
      "enContact",
      "enProximity",
      "enEdge",
      "enCrit",
      "enFocus",
      "enBlunt",
      "enDrive",
      "enChannel",
      "enLife",
      "enWill",
      "enInsight",
      "enAdapt",
      "enSkill",
      "enLight",
      "enTime",
      "enSuit",
      "enMaster",
      "enHarpoon",
      "enDismantle",
      "enMissile",
      "enFlare",
      "enHeavy",
      "enImprove"
    ]
  },
  "mistico": {
    "name": "Místico",
    "energy": "Eco",
    "color": CLASS_THEMES.mistico.accent,
    ...codex("Eco", "Reproducen las facultades de otros magos mediante vínculos afectivos.", {
      darkAspect: "Su poder nace de la admiración y el afecto, aunque su faceta oscura les permite apropiarse de poderes ajenos y adoptar la apariencia de otras personas.",
      overexertion: "Su mayor peligro es perder su propia identidad."
    }),
    "mark": "◎",
    "role": "Imitación de magia",
    "attrs": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "skills": [
      "link",
      "imitate"
    ]
  }
};

export const SIGN = {
  "aruspice": "Curación restaura 1 PS extra.",
  "conjurador": "Escarabajo: +3 PS y +2 de daño.",
  "evocador": "Liberación otorga 3 de barrera extra.",
  "arcanista": "Cronosfera amplía su radio a 2.",
  "barbaro": "Inflige +2 de daño mientras tienes un Frenesí activo.",
  "encantador": "Dron y torreta: +3 PS y +2 de daño.",
  "mistico": "Eco aprendido alcanza el 100 % del daño base."
};

export const ADV = {
  "aruspice": [
    "lily",
    "blood"
  ],
  "conjurador": [
    "tempest",
    "deform"
  ],
  "evocador": [],
  "arcanista": [],
  "barbaro": [
    "roar",
    "rage"
  ],
  "encantador": [
    "turret",
    "overload"
  ],
  "mistico": []
};

export const ULT = [
  "corona",
  "bloodcorrupt",
  "wolf",
  "evrain",
  "evrevive",
  "evpossess",
  "acChrono",
  "acHyper",
  "acWish",
  "acHole",
  "acOmni",
  "acUbi",
  "sniper",
  "bladeStorm",
  "stampede",
  "enTime",
  "enSuit",
  "enMaster"
];
