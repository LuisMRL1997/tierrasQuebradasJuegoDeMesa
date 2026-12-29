import { normalizeCreatureConfig } from "./schema.mjs";

const examples = [
  {
    id: "lobo_gris", name: "Lobo gris", species: "canine_wolf", build: "slim",
    coatColor: "#818C97", secondaryColor: "#414752", pattern: "dorsal", eyeColor: "#F5BD48",
    ears: "pointed", tail: "bushy",
  },
  {
    id: "tigre_dorado", name: "Tigre dorado", species: "feline_tiger", size: 1.06,
    coatColor: "#D88735", secondaryColor: "#35201B", pattern: "striped", eyeColor: "#D7BB59",
    ears: "rounded", tail: "long_feline",
  },
  {
    id: "oso_pardo", name: "Oso pardo", species: "ursid_bear", size: 1.10, build: "heavy",
    coatColor: "#695044", secondaryColor: "#AC8560", eyeColor: "#BD823D",
    ears: "rounded", tail: "short_stub",
  },
  {
    id: "ciervo_albo", name: "Ciervo albo", species: "ungulate_deer", size: 0.99, build: "slim",
    coatColor: "#BFAB8F", secondaryColor: "#EEE0C4", pattern: "spotted", eyeColor: "#AF763D",
    ears: "long_deer", tail: "short_stub", antlers: "stag_classic",
  },
  {
    id: "lobo_hielo", name: "Lobo de hielo", species: "canine_wolf", size: 1.04,
    coatColor: "#92B5CC", secondaryColor: "#365A79", pattern: "dorsal", eyeColor: "#88F2FF",
    ears: "pointed", tail: "bushy", fangs: "canine_fangs", elemental: "ice_crystals", elementalColor: "#62D3FF",
  },
];

export const creaturePresets = Object.freeze(Object.fromEntries(examples.map(input =>
  [input.id, Object.freeze(normalizeCreatureConfig(input))])));
