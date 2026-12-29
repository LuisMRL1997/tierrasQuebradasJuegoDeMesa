import { MINIATURES } from "../data/miniatures.mjs";
import { normalizeMonsterConfig } from "./schema.mjs";

// Los colores de cada entidad salen de su miniatura para conservar la identidad del modo clásico.
function colors(id, accent = "#D8CFBA") {
  const { primary, secondary, glow } = MINIATURES[id];
  return { primary, secondary, accent, glow };
}

const miniatureColor = (id, key) => MINIATURES[id][key].toUpperCase();

const clothed = (shirt, pants, extra = {}) => ({
  shirt, pants, boots: "boots_high", shirtColor: shirt === "none" ? "#453F3A" : "#4A3F36",
  pantsColor: "#2F2C2A", ...extra,
});

const humanoid = (id, group, character, extra = {}) => ({
  id, name: MINIATURES[id]?.name ?? extra.name, group, base: "humanoid",
  palette: MINIATURES[id] ? colors(id) : undefined, ...extra,
  character: { ...(MINIATURES[id] && { skinColor: MINIATURES[id].primary.toUpperCase() }), ...character },
});

const robotParts = ["robot_head", "robot_torso", "robot_limbs"];

const archetype = (id, kit, extra = {}) => humanoid(id, "archetype", {
  ...clothed("long_sleeve", "long"), skinColor: "#B98563", belt: "belt_leather", ...kit,
}, extra);

const entries = [
  // Monstruos humanoides
  humanoid("bruto_deforme", "humanoid_monster", { pants: "shorts", pantsColor: "#3B2F28", skinColor: "#7D8A5E" }, {
    name: "Bruto deforme", size: 1.35, width: 1.3, proportions: { head: 0.8, torso: 1.2, arm_r: 1.3, hands: 1.35, legs: 0.85 },
    parts: ["hump", "tusks", "brute_hand", "back_spines"], palette: { primary: "#7D8A5E", secondary: "#3E4A2E", glow: "#E9D45C" },
  }),
  humanoid("merodeador_cornudo", "humanoid_monster", clothed("sleeveless", "long", { skinColor: "#8C7A9B", weapon: "cuchillo_tactico" }), {
    name: "Merodeador cornudo", parts: ["horns_straight", "claws", "eyes_glow"], proportions: { arms: 1.12 },
    palette: { primary: "#8C7A9B", secondary: "#3A3046" },
  }),

  // Jefes (diseños provisionales)
  humanoid("acechador", "boss", clothed("long_sleeve", "long", { shirtColor: "#23262D", pantsColor: "#1C1F24", cape: "cape_cloak", capeColor: "#1C1F24" }), {
    size: 1.12, width: 0.88, proportions: { arms: 1.3, legs: 1.1, hands: 1.2 }, parts: ["hood", "claws", "eyes_glow"],
  }),
  humanoid("aberracion", "aberration", { pants: "shorts", pantsColor: "#3C2B26" }, {
    size: 1.45, width: 1.25, proportions: { head: 0.8, torso: 1.2, arm_l: 1.45, arm_r: 0.75, hands: 1.2 },
    parts: ["maw", "extra_eyes", "tentacles", "growths", "brute_hand", "eyes_glow"],
  }),
  humanoid("custodio", "boss", clothed("long_sleeve", "long", { armorChest: "chest_pesado", armorLegs: "legs_pesado", armorBoots: "boots_pesado", armorBracers: "bracers_pesado", armorShoulders: "shoulders_pesado", armorHead: "head_pesado", weapon: "hacha_demolicion", armorPrimaryColor: "#9A8C68", armorSecondaryColor: "#454035", armorAccentColor: "#E8B86B" }), {
    size: 1.4, width: 1.22, parts: ["mantle", "eyes_glow"],
  }),
  humanoid("vigia_fundicion", "boss", {}, {
    hideBody: true, finish: "metal", size: 1.45, width: 1.2, proportions: { head: 0.9, arms: 1.15, hands: 1.2 },
    parts: [...robotParts, "robot_armor", "arm_cannon", "ember_crown"],
  }),
  humanoid("guardian_pozo", "boss", { pants: "long", pantsColor: "#222840" }, {
    size: 1.6, width: 1.28, proportions: { head: 0.85, torso: 1.22, arms: 1.25, hands: 1.3 },
    parts: ["mantle", "horns_curved", "tentacles", "bone_plates", "eyes_glow"],
  }),

  // Aberraciones y mutantes
  {
    id: "aberracion_disforme", name: "Aberración Disforme", group: "aberration", base: "creature",
    creature: { species: "arthropod_beetle", coatColor: "#6C4D7A", secondaryColor: "#261A2E", eyeColor: "#C580F0", horns: "beetle_horn" },
    parts: ["shell_tentacles", "acid_sacs"], palette: colors("aberracion_disforme"), size: 1.05,
  },
  humanoid("mutante_disforme", "aberration", { pants: "shorts", pantsColor: "#301B36" }, {
    size: 1.1, proportions: { arm_l: 1.35, arm_r: 0.85, head: 1.1 },
    parts: ["growths", "brute_hand", "extra_eyes", "tentacles", "back_spines"],
  }),
  {
    id: "bestia_caos", name: "Bestia del Caos", group: "aberration", base: "creature",
    creature: { species: "canine_wolf", build: "heavy", coatColor: "#8C4C42", secondaryColor: "#361B18", eyeColor: "#FF8A6B", tail: "spiked", horns: "ram_horns", fangs: "saber_fangs" },
    parts: ["beast_spikes", "beast_tumors"], palette: colors("bestia_caos"),
  },

  // Demonios
  humanoid("demonio_menor", "demon", { pants: "shorts", pantsColor: "#421818" }, {
    size: 0.8, proportions: { head: 1.2, hands: 1.25 }, parts: ["horns_curved", "demon_tail", "claws", "eyes_glow"],
  }),
  humanoid("demonio_invocado", "demon", { pants: "long", pantsColor: "#4A1A12", belt: "belt_leather" }, {
    size: 1.18, width: 1.12, proportions: { torso: 1.12 },
    parts: ["horns_straight", "wings", "demon_tail", "claws", "tusks", "ember_crown", "eyes_glow"],
  }),

  // Muertos vivientes
  humanoid("esqueleto", "undead", { weapon: "machete_industrial", offhand: "escudo_antidisturbios" }, {
    hideBody: true, finish: "bone", parts: ["skull", "ribcage", "bone_limbs", "eyes_glow"],
  }),

  // Robots y construcciones
  {
    id: "torreta", name: "Torreta Automática", group: "construct", base: "turret", finish: "metal",
    parts: ["turret_tripod", "turret_gun"], palette: colors("torreta"),
  },
  {
    id: "torreta_hombro", name: "Torreta de Hombro", group: "construct", base: "turret", finish: "metal", size: 0.6,
    parts: ["turret_gun"], palette: colors("torreta_hombro"),
  },
  {
    id: "robot_reparacion", name: "Robot de Reparación", group: "construct", base: "drone", finish: "metal",
    parts: ["drone_hull", "drone_rotors", "drone_tools"], palette: colors("robot_reparacion"),
  },
  humanoid("exotraje", "construct", clothed("long_sleeve", "long", { skinColor: "#C79470" }), {
    finish: "metal", parts: ["exosuit_frame"],
  }),
  humanoid("automata_bipedo", "construct", { weapon: "porra_acero" }, {
    name: "Autómata bípedo", hideBody: true, finish: "metal", parts: [...robotParts, "repair_tool"],
    palette: { primary: "#8D9AA3", secondary: "#343C44", accent: "#D99438", glow: "#8CF2C8" },
  }),
  {
    id: "robot_aracnido", name: "Robot arácnido", group: "construct", base: "creature", finish: "metal",
    creature: { species: "arthropod_beetle", coatColor: "#77818A", secondaryColor: "#31383F", eyeColor: "#8CF2C8", plates: "beetle_ridged" },
    palette: { primary: "#8D9AA3", secondary: "#343C44", accent: "#D99438", glow: "#8CF2C8" },
  },
  humanoid("coloso_mecanico", "construct", {}, {
    name: "Coloso mecánico", hideBody: true, finish: "metal", size: 1.9, width: 1.45,
    proportions: { head: 0.7, torso: 1.25, arms: 1.2, hands: 1.45 }, parts: [...robotParts, "robot_armor", "arm_cannon", "mantle"],
    palette: { primary: "#A0885A", secondary: "#3A3128", accent: "#C9B48A", glow: "#FF8A4C" },
  }),

  // Otras invocaciones
  {
    id: "herbal", name: "Herbal", group: "summon", base: "static", size: 0.85,
    parts: ["plant_body"], palette: colors("herbal", "#E9A0C0"),
  },
  {
    id: "parasito", name: "Parásito", group: "summon", base: "crawler", size: 0.85,
    parts: ["crawler_body"], palette: colors("parasito"),
  },
  humanoid("reflejo_arcano", "summon", clothed("tunic", "long", {
    hair: "long", hairColor: miniatureColor("reflejo_arcano", "glow"), shirtColor: miniatureColor("reflejo_arcano", "primary"),
    pantsColor: miniatureColor("reflejo_arcano", "secondary"), bootsColor: miniatureColor("reflejo_arcano", "secondary"),
  }), {
    finish: "crystal", opacity: 0.55, parts: ["eyes_glow"],
  }),
  {
    id: "muro_cristal", name: "Muro de Cristal", group: "summon", base: "static", finish: "crystal", opacity: 0.82,
    parts: ["crystal_wall"], palette: colors("muro_cristal", "#DDF6FF"),
  },
  {
    id: "arana_acido", name: "Araña de Ácido", group: "summon", base: "creature", size: 0.85,
    creature: { species: "arthropod_beetle", build: "slim", coatColor: "#5CA854", secondaryColor: "#1F3D1E", eyeColor: "#9EFF7A" },
    parts: ["acid_sacs"], palette: colors("arana_acido"),
  },

  // Arquetipos enemigos humanoides
  archetype("centinela", { weapon: "pica_industrial", offhand: "escudo_antidisturbios", armorChest: "chest_intermedio", armorHead: "head_intermedio", armorLegs: "legs_intermedio" }, { width: 1.1 }),
  archetype("devastador", { weapon: "hacha_demolicion", shirt: "sleeveless", armorShoulders: "shoulders_intermedio", beard: "full" }, { size: 1.1, width: 1.15 }),
  archetype("duelista", { weapon: "machete_industrial", offhand: "cuchillo_auxiliar", shirt: "short_sleeve", hair: "ponytail" }, { width: 0.93 }),
  archetype("hostigador", { weapon: "arco_compuesto", cape: "cape_cloak" }, { width: 0.93 }),
  archetype("taumaturgo", { weapon: "baston_conductor", shirt: "tunic", cape: "cape_cloak" }, { parts: ["hood"] }),
  archetype("auxiliar", { weapon: "baston_conductor", shirt: "tunic", armorChest: "chest_ligero", hair: "short" }),
  archetype("mistico_enemigo", { weapon: "foco_canalizacion", shirt: "tunic", hair: "long" }, { parts: ["eyes_glow"] }),
];

export const monsterPresets = Object.freeze(Object.fromEntries(entries.map(input =>
  [input.id, Object.freeze(normalizeMonsterConfig(input))])));
