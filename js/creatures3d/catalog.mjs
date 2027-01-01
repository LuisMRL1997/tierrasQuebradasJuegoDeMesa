const path = "assets/characters3d/quadruped";
export const skeletonAsset = `${path}/skeleton.glb`;

const base = "assets/characters3d";
export const families = Object.freeze({
  quadruped: "Cuadrúpedos",
  avian: "Aves",
  arthropod: "Artrópodos",
  hydra: "Hidras",
  dragon: "Dragones",
  rodent: "Roedores",
  serpent: "Serpientes",
  cobra: "Cobras",
  crocodile: "Cocodrilos",
});

function entries(folder, definitions, family = "quadruped") {
  return Object.freeze(Object.fromEntries(definitions.map(([id, label, metadata]) => [
    id, Object.freeze({ id, label, family, asset: `${base}/${family}/${folder}/${id}.glb`, ...metadata }),
  ])));
}

const scale = (...axes) => ({ scale: Object.freeze(axes) });
export const species = Object.freeze({
  ...entries("bodies", [
    ["canine_wolf", "Lobo", scale(1, 1, 1)],
    ["feline_tiger", "Tigre", scale(1.12, 0.91, 1.18)],
    ["ursid_bear", "Oso", scale(1.31, 1.05, 1.04)],
    ["ungulate_deer", "Ciervo", scale(0.84, 1.26, 0.95)],
    ["feline_lion", "León", scale(1.18, 1.01, 1.12)],
    ["canine_fox", "Zorro", scale(0.78, 0.82, 0.91)],
    ["feline_lynx", "Lince", scale(0.91, 0.96, 0.89)],
  ]),
  ...entries("bodies", [["avian_falcon", "Halcón", scale(1, 1, 1)]], "avian"),
  ...entries("bodies", [["arthropod_beetle", "Escarabajo", scale(1, 1, 1)]], "arthropod"),
  ...entries("bodies", [
    ["hydra_water", "Hidra de agua", { ...scale(1, 1, 1), defaultHeadCount: 3 }],
    ["hydra_head", "Cabeza de hidra", { ...scale(0.88, 0.88, 0.88), defaultHeadCount: 1 }],
  ], "hydra"),
  ...entries("bodies", [
    ["dragon_neutral", "Dragón neutral", scale(1, 1, 1)],
    ["dragon_tempest", "Dragón de Tempestad", { ...scale(1, 1, 1), asset: `${base}/dragon/bodies/dragon_neutral.glb` }],
  ], "dragon"),
  ...entries("bodies", [["equine_horse", "Caballo", scale(1.08, 1.16, 1.1)]]),
  ...entries("bodies", [["rat", "Rata", scale(0.34, 0.34, 0.34)], ["mouse", "Ratón", scale(0.19, 0.19, 0.19)]], "rodent"),
  ...entries("bodies", [["snake", "Serpiente", scale(0.6, 0.6, 0.6)]], "serpent"),
  ...entries("bodies", [["king_cobra", "Cobra", scale(0.72, 0.72, 0.72)]], "cobra"),
  ...entries("bodies", [["crocodile", "Cocodrilo", scale(1, 1, 1)]], "crocodile"),
});

export const elementalLabels = Object.freeze({
  ice_crystals: "Cristales de hielo",
  fire_flames: "Llamas de fuego",
  earth_stones: "Piedras de tierra",
  storm_arcs: "Arcos de tormenta",
  water_mist: "Bruma de agua",
  air_wisps: "Espirales de aire",
});

export const parts = Object.freeze({
  ears: entries("ears", [["pointed", "Puntiagudas"], ["rounded", "Redondeadas"], ["long_deer", "Largas"], ["tufted", "Con penacho"], ["equine", "Equinas"]]),
  tail: Object.freeze({
    ...entries("tails", [["bushy", "Tupida"], ["long_feline", "Felina larga"], ["short_stub", "Corta"], ["spiked", "Espinada"], ["lion_tuft", "Borla leonina"], ["horse_tail", "Cola equina"]]),
    ...entries("tails", [["falcon_fan", "Abanico de plumas"]], "avian"),
  }),
  antlers: entries("antlers", [["stag_classic", "Clásica"], ["royal_branching", "Real ramificada"]]),
  fangs: entries("fangs", [["canine_fangs", "Caninos"], ["saber_fangs", "Dientes de sable"]]),
  horns: Object.freeze({
    ...entries("horns", [["curved_horns", "Curvados"], ["ram_horns", "De carnero"]]),
    ...entries("horns", [["beetle_horn", "Cuerno de escarabajo"]], "arthropod"),
    ...entries("horns", [["dragon_horns", "Cuernos dracónicos"]], "dragon"),
  }),
  accessory: entries("accessories", [["leather_collar", "Collar de cuero"], ["runic_harness", "Arnés rúnico"], ["saddle_cloth", "Gualdrapa"]]),
  crest: Object.freeze({
    ...entries("crest", [["mane", "Melena"], ["horse_mane", "Crin equina"]]),
    ...entries("crest", [["falcon_crest", "Penacho de halcón"]], "avian"),
    ...entries("crest", [["dragon_crest", "Cresta dracónica"]], "dragon"),
  }),
  beak: entries("beak", [["falcon_hook", "Ganchudo"], ["falcon_short", "Corto"]], "avian"),
  claws: entries("claws", [["falcon_talons", "Garras de halcón"]], "avian"),
  plates: Object.freeze({
    ...entries("plates", [["beetle_carapace", "Caparazón"], ["beetle_ridged", "Caparazón estriado"]], "arthropod"),
    ...entries("plates", [["dragon_plates", "Placas dracónicas"]], "dragon"),
  }),
  spines: Object.freeze({
    ...entries("spines", [["beetle_spines", "Espinas de escarabajo"]], "arthropod"),
    ...entries("spines", [["dragon_spines", "Espinas dracónicas"]], "dragon"),
  }),
  elemental: Object.freeze(Object.fromEntries(Object.entries(elementalLabels).map(([id, label]) => [id, Object.freeze({
    id, label, family: "quadruped", asset: `${path}/elemental/${id}.glb`,
    variants: Object.freeze(Object.fromEntries(Object.keys(families).map(family => [
      family, `${base}/${family}/elemental/${id}.glb`,
    ]))),
  })]))),
});

export function partAsset(part, family) {
  return part.variants ? part.variants[family] : part.family === family ? part.asset : undefined;
}

export const builds = Object.freeze({
  slim: Object.freeze({ label: "Esbelta", scale: Object.freeze([0.87, 1.03, 0.98]) }),
  standard: Object.freeze({ label: "Media", scale: Object.freeze([1, 1, 1]) }),
  heavy: Object.freeze({ label: "Robusta", scale: Object.freeze([1.15, 0.98, 1.04]) }),
});

export const patterns = Object.freeze({
  solid: "Liso",
  striped: "Rayado",
  spotted: "Moteado",
  dorsal: "Franja dorsal",
  scaled: "Escamas",
  feathered: "Plumas",
});

export const animations = Object.freeze({
  idle: "Reposo",
  walk: "Caminar",
  run: "Correr",
  attack_bite: "Mordisco",
  attack_claw: "Zarpazo",
  hit: "Recibir daño",
  death: "Muerte",
});

const clipLabels = {
  ...animations, takeoff: "Despegar", fly: "Volar", land: "Aterrizar", attack: "Ataque", fall: "Caída",
  attack_head_1: "Ataque · cabeza 1", attack_head_2: "Ataque · cabeza 2", attack_head_3: "Ataque · cabeza 3",
  attack_breath: "Ataque de aliento",
};
const rigClips = {
  quadruped: Object.keys(animations),
  avian: ["idle", "takeoff", "fly", "land", "attack", "fall"],
  arthropod: ["idle", "walk", "attack", "hit", "death"],
  hydra: ["idle", "walk", "attack_head_1", "attack_head_2", "attack_head_3", "hit", "death"],
  dragon: ["idle", "takeoff", "fly", "land", "walk", "attack_bite", "attack_breath", "hit", "death"],
  rodent: ["idle", "walk", "attack", "hit", "death"],
  serpent: ["idle", "walk", "attack", "hit", "death"],
  cobra: ["idle", "walk", "attack", "hit", "death"],
  crocodile: ["idle", "walk", "attack", "hit", "death"],
};

export const rigCatalog = Object.freeze(Object.fromEntries(Object.entries(rigClips).map(([family, names]) => [
  family, Object.freeze({
    asset: `${base}/${family}/skeleton.glb`,
    animations: Object.freeze(Object.fromEntries(names.map(name => [name, clipLabels[name]]))),
  }),
])));

export const hydraHeadsAsset = `${base}/hydra/parts/heads.glb`;

export const sockets = Object.freeze(["socket_head", "socket_ears", "socket_neck", "socket_back", "socket_tail", "socket_jaw"]);
