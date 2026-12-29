const path = "assets/characters3d/quadruped";
export const skeletonAsset = `${path}/skeleton.glb`;

export const families = Object.freeze({
  canine: "Caninos",
  feline: "Felinos",
  ursid: "Úrsidos",
  ungulate: "Ungulados",
});

function entries(folder, definitions) {
  return Object.freeze(Object.fromEntries(definitions.map(([id, label, metadata]) => [
    id, Object.freeze({ id, label, asset: `${path}/${folder}/${id}.glb`, ...metadata }),
  ])));
}

export const species = entries("bodies", [
  ["canine_wolf", "Lobo", { family: "canine", scale: Object.freeze([1, 1, 1]) }],
  ["feline_tiger", "Tigre", { family: "feline", scale: Object.freeze([1.12, 0.91, 1.18]) }],
  ["ursid_bear", "Oso", { family: "ursid", scale: Object.freeze([1.31, 1.05, 1.04]) }],
  ["ungulate_deer", "Ciervo", { family: "ungulate", scale: Object.freeze([0.84, 1.26, 0.95]) }],
]);

export const parts = Object.freeze({
  ears: entries("ears", [["pointed", "Puntiagudas"], ["rounded", "Redondeadas"], ["long_deer", "Largas"], ["tufted", "Con penacho"]]),
  tail: entries("tails", [["bushy", "Tupida"], ["long_feline", "Felina larga"], ["short_stub", "Corta"], ["spiked", "Espinada"]]),
  antlers: entries("antlers", [["stag_classic", "Clásica"], ["royal_branching", "Real ramificada"]]),
  fangs: entries("fangs", [["canine_fangs", "Caninos"], ["saber_fangs", "Dientes de sable"]]),
  horns: entries("horns", [["curved_horns", "Curvados"], ["ram_horns", "De carnero"]]),
  accessory: entries("accessories", [["leather_collar", "Collar de cuero"], ["runic_harness", "Arnés rúnico"], ["saddle_cloth", "Gualdrapa"]]),
  elemental: entries("elemental", [["ice_crystals", "Cristales de hielo"]]),
});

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

export const sockets = Object.freeze(["socket_head", "socket_ears", "socket_neck", "socket_back", "socket_tail", "socket_jaw"]);
