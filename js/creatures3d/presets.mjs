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
  {
    id: "leon_fuego", name: "León de fuego", species: "feline_lion", ears: "rounded",
    tail: "lion_tuft", crest: "mane", coatColor: "#C88642", secondaryColor: "#77381C",
    elemental: "fire_flames", elementalColor: "#FF6824",
  },
  {
    id: "zorro_blanco", name: "Zorro blanco", species: "canine_fox", ears: "pointed",
    tail: "bushy", coatColor: "#F6EEE6", secondaryColor: "#A7B9CB", eyeColor: "#93D5EA",
  },
  {
    id: "lince_tormenta", name: "Lince de tormenta", species: "feline_lynx", ears: "tufted",
    tail: "short_stub", pattern: "spotted", coatColor: "#AD927A", secondaryColor: "#3D334B",
    elemental: "storm_arcs", elementalColor: "#AE9AFF",
  },
  {
    id: "oso_tierra", name: "Oso de tierra", species: "ursid_bear", ears: "rounded", tail: "short_stub",
    build: "heavy", coatColor: "#705446", secondaryColor: "#A99774",
    elemental: "earth_stones", elementalColor: "#B28656",
  },
  {
    id: "halcon_aire", name: "Halcón de aire", species: "avian_falcon", pattern: "feathered",
    coatColor: "#8296B1", secondaryColor: "#E1D9C8", beak: "falcon_hook", crest: "falcon_crest",
    tail: "falcon_fan", claws: "falcon_talons", elemental: "air_wisps", elementalColor: "#BDE7F6",
  },
  {
    id: "escarabajo_espinoso", name: "Escarabajo espinoso", species: "arthropod_beetle",
    coatColor: "#3C5144", secondaryColor: "#7E9A66", plates: "beetle_carapace",
    spines: "beetle_spines", horns: "beetle_horn",
  },
  {
    id: "hidra_agua", name: "Hidra de agua", species: "hydra_water", headCount: 3,
    pattern: "scaled", coatColor: "#408798", secondaryColor: "#89CDB7",
    elemental: "water_mist", elementalColor: "#65D5E9",
  },
  {
    id: "cabeza_hidra", name: "Cabeza de hidra", species: "hydra_head", headCount: 1,
    pattern: "scaled", coatColor: "#4A8060", secondaryColor: "#B2C783",
  },
  {
    id: "dragon_neutral", name: "Dragón neutral", species: "dragon_neutral", pattern: "scaled",
    coatColor: "#9B6054", secondaryColor: "#E0B37E", horns: "dragon_horns", spines: "dragon_spines",
  },
  {
    id: "dragon_tempest", name: "Dragón de Tempestad", species: "dragon_tempest", pattern: "scaled",
    coatColor: "#525B89", secondaryColor: "#A49AC7", horns: "dragon_horns",
    plates: "dragon_plates", crest: "dragon_crest", elemental: "storm_arcs", elementalColor: "#B69BFF",
  },
  {
    id: "caballo_castano", name: "Caballo castaño", species: "equine_horse", coatColor: "#8A4B28", secondaryColor: "#2B1A12",
    eyeColor: "#4A2F1C", ears: "equine", tail: "horse_tail", crest: "horse_mane",
  },
  {
    id: "caballo_negro", name: "Caballo negro", species: "equine_horse", coatColor: "#26211F", secondaryColor: "#100D0C",
    eyeColor: "#4A2F1C", ears: "equine", tail: "horse_tail", crest: "horse_mane",
  },
  {
    id: "caballo_blanco", name: "Caballo tordo blanco", species: "equine_horse", coatColor: "#D9D5CC", secondaryColor: "#9A9690", pattern: "spotted",
    eyeColor: "#4A2F1C", ears: "equine", tail: "horse_tail", crest: "horse_mane",
  },
  {
    id: "caballo_palomino", name: "Caballo palomino", species: "equine_horse", coatColor: "#C99A55", secondaryColor: "#EFE4C8",
    eyeColor: "#4A2F1C", ears: "equine", tail: "horse_tail", crest: "horse_mane",
  },
  {
    id: "caballo_pinto", name: "Caballo pinto", species: "equine_horse", coatColor: "#EDE6DA", secondaryColor: "#5A3520", pattern: "spotted",
    eyeColor: "#4A2F1C", ears: "equine", tail: "horse_tail", crest: "horse_mane", build: "heavy",
  },
  {
    id: "rata_parda", name: "Rata parda", species: "rat", coatColor: "#6B5A4C", secondaryColor: "#B9A58F",
    eyeColor: "#2A0F0C",
  },
  {
    id: "rata_negra", name: "Rata negra", species: "rat", coatColor: "#35302D", secondaryColor: "#6D625A",
    eyeColor: "#B02A1E",
  },
  {
    id: "raton_gris", name: "Ratón gris", species: "mouse", coatColor: "#9A928A", secondaryColor: "#E6DED4",
    eyeColor: "#1C0E0C",
  },
  {
    id: "serpiente_verde", name: "Serpiente de pradera", species: "snake", coatColor: "#66743A",
    secondaryColor: "#2F361C", pattern: "scaled", eyeColor: "#D9B23C",
  },
  {
    id: "serpiente_coral", name: "Serpiente coral", species: "snake", coatColor: "#A93A2A",
    secondaryColor: "#1B1614", pattern: "striped", eyeColor: "#E0C36A",
  },
  {
    id: "cobra_dorada", name: "Cobra", species: "king_cobra", coatColor: "#8D7238",
    secondaryColor: "#3A2A16", pattern: "scaled", eyeColor: "#E5A21E",
  },
  {
    id: "cocodrilo_alcantarillas", name: "Cocodrilo de las alcantarillas", species: "crocodile",
    coatColor: "#5B773F", secondaryColor: "#ACA66D", pattern: "scaled", eyeColor: "#E5AB43",
  },
];

export const creaturePresets = Object.freeze(Object.fromEntries(examples.map(input =>
  [input.id, Object.freeze(normalizeCreatureConfig(input))])));
