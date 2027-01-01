const equipmentPath = "assets/characters3d/equipment";

export const materialFinishes = Object.freeze(Object.fromEntries([
  ["matte", "Mate", 0.86, 0.08],
  ["satin", "Satinado", 0.52, 0.24],
  ["metallic", "Metálico", 0.28, 0.78],
  ["weathered", "Desgastado", 0.74, 0.42],
].map(([id, label, roughness, metalness]) => [id, Object.freeze({ label, roughness, metalness })])));

const weaponMaterials = Object.freeze({ primary: "weaponPrimaryColor", accent: "weaponAccentColor" });

export const weapons = Object.freeze(Object.fromEntries([
  ["machete_industrial", "Machete industrial", "one_hand"],
  ["baston_conductor", "Bastón conductor", "two_hand"],
  ["hacha_demolicion", "Hacha de demolición", "two_hand"],
  ["pistola", "Pistola", "one_hand"],
  ["foco_canalizacion", "Foco de canalización", "one_hand"],
  ["cuchillo_tactico", "Cuchillo táctico", "one_hand"],
  ["porra_acero", "Porra de acero", "one_hand"],
  ["pica_industrial", "Pica industrial", "two_hand"],
  ["arco_compuesto", "Arco compuesto", "two_hand", "socket_hand_l"],
  ["cuchilla_vibratoria", "Cuchilla vibratoria", "one_hand"],
  ["carabina_resortes", "Carabina de resortes", "two_hand"],
  ["amplificador_campo", "Amplificador de campo", "two_hand"],
  ["espadon", "Espadón", "two_hand", "socket_hand_r", 277],
  ["hacha_mano", "Hacha", "one_hand", "socket_hand_r", 298],
  ["hacha_guerra", "Hacha de guerra", "two_hand", "socket_hand_r", 320],
  ["martillo_mano", "Martillo", "one_hand", "socket_hand_r", 341],
  ["martillo_guerra", "Martillo de guerra", "two_hand", "socket_hand_r", 363],
  ["hoz", "Hoz", "one_hand", "socket_hand_r", 384],
  ["guadana", "Guadaña", "two_hand", "socket_hand_r", 406],
  ["cuchillo_carnicero", "Cuchillo de carnicero", "one_hand", "socket_hand_r", 427],
  ["cuchilla_verdugo", "Cuchilla de verdugo", "two_hand", "socket_hand_r", 449],
  ["daga", "Daga", "one_hand", "socket_hand_r", 470],
  ["katana", "Katana", "two_hand", "socket_hand_r", 492],
  ["lanza", "Lanza", "two_hand", "socket_hand_r", 513],
  ["varita_magica", "Varita mágica", "one_hand", "socket_hand_r", 534],
  ["cuchilla_demolicion", "Cuchilla de demolición", "one_hand", "socket_hand_r", 30],
  ["daga_serpiente", "Colmillo de serpiente pequeño", "one_hand", "socket_hand_r", 556],
].map(([id, label, grip, socket = "socket_hand_r", catalogIndex], index) => [id, Object.freeze({
  id, catalogIndex: catalogIndex ?? index, label, grip, socket,
  asset: `${equipmentPath}/weapons/${id}.glb`,
  materials: weaponMaterials,
  compatibleWithOffhand: grip === "one_hand",
})])));

const offhandMaterials = Object.freeze({ primary: "offhandPrimaryColor", accent: "offhandAccentColor" });

export const offhands = Object.freeze(Object.fromEntries([
  ["escudo_antidisturbios", "shield", "Escudo antidisturbios", "socket_arm_l"],
  ["cuchillo_auxiliar", "knife", "Cuchillo auxiliar", "socket_hand_l"],
  ["foco_portatil", "focus", "Foco portátil", "socket_hand_l"],
  ["manual_sellos", "manual", "Manual de sellos", "socket_hand_l"],
  ["reserva_canalizacion", "cell", "Reserva de canalización", "socket_hip_l"],
  ["incienso", "incenseGear", "Incienso", "socket_hand_l"],
  ["medallon_sanador", "healingMedal", "Medallón sanador", "socket_hand_l"],
  ["escudo_guardian", "wardShield", "Escudo", "socket_arm_l"],
  ["foco_concentracion", "concentration", "Foco de concentración", "socket_hand_l"],
  ["pistola_auxiliar", "auxPistol", "Pistola auxiliar", "socket_hand_l"],
].map(([id, catalogKey, label, socket]) => [id, Object.freeze({
  id, catalogKey, label, socket,
  asset: `${equipmentPath}/offhands/${id}.glb`,
  materials: offhandMaterials,
})])));

const armorMaterials = Object.freeze({
  armor_primary: "armorPrimaryColor",
  armor_secondary: "armorSecondaryColor",
  armor_accent: "armorAccentColor",
});

const tiers = ["ligero", "intermedio", "pesado"];
const sleeves = ["body_upper_arm_l", "body_upper_arm_r", "body_forearm_l", "body_forearm_r"];
const equippedPieces = {
  armorChest: [
    ["chest_camisa_liviana", "Camisa de manga corta", "weave"],
    ["chest_camisa_normal", "Camisa de manga larga", "weave", sleeves],
    ["chest_camisa_astucia", "Camisa de Astucia", "lightning", sleeves],
    ["chest_camisa_versatilidad", "Camisa de Versatilidad", "plaid", sleeves],
    ["chest_camisa_pericia", "Camisa de Pericia", "chevron", sleeves],
    ["chest_chaqueta_pesada", "Chaqueta de cuero pesada", "leather", sleeves],
    ["chest_cocodrilo", "Pechera de piel de cocodrilo", "scales"],
  ],
  armorGloves: [["gloves_cocodrilo", "Guantes de piel de cocodrilo", "scales", ["body_hand_l", "body_hand_r"]]],
  armorBoots: [["boots_cocodrilo", "Botas de piel de cocodrilo", "scales", ["body_foot_l", "body_foot_r"]]],
};

function equippedArmor(slot) {
  return (equippedPieces[slot] ?? []).map(([id, label, texture, covered = []]) => {
    const chest = slot === "armorChest";
    return [id, Object.freeze({
      id, label, texture, skeleton: "humanoid",
      asset: `${equipmentPath}/armor/${id}.glb`,
      materials: chest ? Object.freeze({ ...armorMaterials, armor_primary: "shirtColor" }) : armorMaterials,
      coversSlot: chest ? "shirt" : slot === "armorGloves" ? "gloves" : "boots",
      shortSleeves: id === "chest_camisa_liviana",
      hidesBodyParts: Object.freeze(chest ? ["body_torso", ...covered] : covered),
    })];
  });
}

const slotDefinitions = [
  ["armorHead", "head", ["Casquete de exploración", "Yelmo de asalto", "Casco industrial"]],
  ["armorShoulders", "shoulders", ["Hombreras flexibles", "Hombreras laminadas", "Hombreras de placas"]],
  ["armorChest", "chest", ["Chaleco reforzado", "Coraza laminada", "Peto de placas"]],
  ["armorBack", "back", ["Mochila de exploración", "Espaldera de asalto", "Espaldera industrial"]],
  ["armorBracers", "bracers", ["Brazales flexibles", "Brazales laminados", "Brazales de placas"]],
  ["armorGloves", "gloves", ["Mitones reforzados", "Guanteletes laminados", "Guanteletes de placas"]],
  ["armorBelt", "belt", ["Cinturón de exploración", "Cinturón de asalto", "Ceñidor industrial"]],
  ["armorLegs", "legs", ["Grebas de exploración", "Grebas laminadas", "Grebas de placas"]],
  ["armorBoots", "boots", ["Botas de exploración", "Botas reforzadas", "Botas de placas"]],
  ["armorAccessory", "accessory", ["Baliza de exploración", "Insignia de asalto", "Regulador industrial"]],
];

function hiddenParts(slot, tier) {
  if (slot === "armorBoots") return ["body_foot_l", "body_foot_r"];
  if (slot === "armorGloves" && tier !== "ligero") return ["body_hand_l", "body_hand_r"];
  if (slot === "armorChest" && tier === "pesado") return ["body_torso"];
  return [];
}

export const armorSlots = Object.freeze(Object.fromEntries(slotDefinitions.map(([slot, prefix, labels]) => [
  slot,
  Object.freeze(Object.fromEntries([...tiers.map((tier, index) => {
    const id = `${prefix}_${tier}`;
    return [id, Object.freeze({
      id, label: labels[index], tier,
      asset: `${equipmentPath}/armor/${id}.glb`,
      materials: armorMaterials,
      hidesBodyParts: Object.freeze(hiddenParts(slot, tier)),
      skeleton: "humanoid",
    })];
  }), ...equippedArmor(slot)])),
])));

export const armorSets = Object.freeze(Object.fromEntries([
  ["none", "Sin armadura", "#485258", "#252D34", "#C5904F", "matte"],
  ["ligero", "Exploración ligero", "#576650", "#343C33", "#C6A45F", "matte"],
  ["intermedio", "Asalto intermedio", "#455E70", "#202C37", "#4CBAB7", "satin"],
  ["pesado", "Placas industriales pesado", "#696E78", "#292C32", "#E28B43", "weathered"],
].map(([id, label, armorPrimaryColor, armorSecondaryColor, armorAccentColor, armorFinish]) => [id, Object.freeze({
  id, label, armorPrimaryColor, armorSecondaryColor, armorAccentColor, armorFinish,
  ...Object.fromEntries(slotDefinitions.map(([slot, prefix]) => [slot, id === "none" ? "none" : `${prefix}_${id}`])),
})])));

// Sin armadura solo cambia las ranuras, nunca la personalización del usuario.
export function armorSetPatch(id) {
  const set = armorSets[id];
  if (!Object.hasOwn(armorSets, id)) return null;
  const { id: _id, label, ...patch } = set;
  return id === "none"
    ? Object.fromEntries(Object.keys(armorSlots).map(slot => [slot, patch[slot]]))
    : patch;
}

export function isOffhandCompatible(weaponId, offhandId) {
  const hasWeapon = Object.hasOwn(weapons, weaponId);
  if (weaponId !== "none" && !hasWeapon) return false;
  if (offhandId === "none") return true;
  return Object.hasOwn(offhands, offhandId) && (!hasWeapon || weapons[weaponId].compatibleWithOffhand);
}
