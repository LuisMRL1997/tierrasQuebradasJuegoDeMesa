// Catálogo puro de rigs y piezas rígidas. Cada pieza cuelga de articulaciones por nombre,
// así que la misma pieza sirve a cualquier rig que las tenga.
const base = "assets/characters3d/monsters";

const rig = (label, joints) => Object.freeze({ label, asset: `${base}/rigs/${joints.id}.glb`, joints: joints.list });
const joints = (id, list) => ({ id, list: Object.freeze(list) });

// [nombre, padre, traslación local]
export const nodeRigs = Object.freeze({
  turret: rig("Torreta", joints("turret", [
    ["root", null, [0, 0, 0]], ["mount", "root", [0, 0.42, 0]], ["yaw", "mount", [0, 0.1, 0]],
    ["barrel", "yaw", [0, 0.14, 0.08]], ["socket_muzzle", "barrel", [0, 0, 0.52]],
    ["socket_head", "yaw", [0, 0.36, 0]], ["socket_back", "yaw", [0, 0.1, -0.22]],
  ])),
  drone: rig("Dron flotante", joints("drone", [
    ["root", null, [0, 0, 0]], ["hull", "root", [0, 0.72, 0]], ["head", "hull", [0, 0.13, 0.12]],
    ["arm_l", "hull", [0.2, -0.04, 0.03]], ["arm_r", "hull", [-0.2, -0.04, 0.03]],
    ["rotor_l", "hull", [0.34, 0.14, -0.03]], ["rotor_r", "hull", [-0.34, 0.14, -0.03]],
    ["socket_head", "head", [0, 0.16, 0]], ["socket_back", "hull", [0, 0.02, -0.2]],
  ])),
  crawler: rig("Reptante segmentado", joints("crawler", [
    ["root", null, [0, 0, 0]], ["segment_1", "root", [0, 0.17, 0.3]], ["head", "segment_1", [0, 0.04, 0.2]],
    ["segment_2", "segment_1", [0, -0.01, -0.24]], ["segment_3", "segment_2", [0, -0.02, -0.23]],
    ["segment_4", "segment_3", [0, -0.02, -0.2]],
    ["socket_head", "head", [0, 0.17, 0]], ["socket_back", "segment_2", [0, 0.18, 0]],
  ])),
  static: rig("Estructura inmóvil", joints("static", [
    ["root", null, [0, 0, 0]], ["core", "root", [0, 0.45, 0]], ["crown", "core", [0, 0.35, 0]],
    ["branch_l", "core", [0.14, 0, 0]], ["branch_r", "core", [-0.14, 0, 0]],
    ["socket_head", "crown", [0, 0.2, 0]], ["socket_back", "core", [0, 0, -0.15]],
  ])),
});

export const bases = Object.freeze({
  humanoid: "Humanoide", creature: "Criatura (rig animal)",
  ...Object.fromEntries(Object.entries(nodeRigs).map(([id, item]) => [id, item.label])),
});

export const groups = Object.freeze({
  humanoid_monster: "Monstruos humanoides", aberration: "Aberraciones y mutantes",
  demon: "Demonios", undead: "Muertos vivientes", construct: "Robots y construcciones",
  folk: "Pueblos y habitantes", summon: "Otras invocaciones", boss: "Jefes", archetype: "Arquetipos enemigos",
});

const partRows = [
  // Organismos
  ["horns_curved", "Cuernos curvos"], ["horns_straight", "Cuernos rectos"], ["tusks", "Colmillos"],
  ["maw", "Mandíbula monstruosa"], ["claws", "Garras"], ["brute_hand", "Brazo deforme"],
  ["hump", "Joroba"], ["growths", "Protuberancias"], ["back_spines", "Espinas dorsales"],
  ["bone_plates", "Placas óseas"], ["eyes_glow", "Ojos luminosos"], ["extra_eyes", "Ojos adicionales"],
  ["tentacles", "Tentáculos"], ["demon_tail", "Cola demoníaca"], ["wings", "Alas membranosas"],
  ["ember_crown", "Brasas"], ["hood", "Capucha"], ["mantle", "Hombreras de guardián"],
  // Muertos vivientes
  ["skull", "Calavera"], ["ribcage", "Caja torácica"], ["bone_limbs", "Huesos de las extremidades"],
  // Sobre rigs animales
  ["beast_spikes", "Púas de bestia"], ["beast_tumors", "Ojos y tumores de bestia"],
  ["shell_tentacles", "Tentáculos de artrópodo"], ["acid_sacs", "Sacos de ácido"],
  // Construcciones
  ["robot_head", "Cabeza sensora"], ["robot_torso", "Chasis y núcleo"], ["robot_limbs", "Extremidades mecánicas"],
  ["robot_armor", "Placas de protección"], ["arm_cannon", "Cañón de brazo"], ["repair_tool", "Herramienta de reparación"],
  ["exosuit_frame", "Armazón de exotraje"], ["shoulder_turret", "Torreta de hombro"], ["companion_drone", "Dron de reparación acoplado"],
  ["turret_tripod", "Trípode"], ["turret_gun", "Cabezal artillado"],
  ["drone_hull", "Chasis de dron"], ["drone_rotors", "Rotores"], ["drone_tools", "Brazos de dron"],
  // Pueblos y habitantes
  ["pointed_ears", "Orejas puntiagudas"], ["goblin_ears", "Orejas de duende"], ["goblin_nose", "Nariz de duende"],
  ["fairy_wings", "Alas de hada"], ["rat_head", "Cabeza de rata"], ["rat_tail", "Cola de rata"],
  ["patches", "Remiendos"], ["rags", "Jirones"], ["wool_cap", "Gorro de lana"],
  // Otras entidades
  ["crawler_body", "Cuerpo segmentado"], ["plant_body", "Tallo y flor"], ["crystal_wall", "Muro de cristales"],
];

export const monsterParts = Object.freeze(Object.fromEntries(partRows.map(([id, label]) =>
  [id, Object.freeze({ id, label, asset: `${base}/parts/${id}.glb` })])));

export const paletteFields = Object.freeze({
  primary: "Principal", secondary: "Secundario", accent: "Acento", glow: "Luz",
});

export const finishes = Object.freeze({
  organic: Object.freeze({ label: "Orgánico", roughness: 0.82, metalness: 0 }),
  bone: Object.freeze({ label: "Hueso", roughness: 0.7, metalness: 0 }),
  metal: Object.freeze({ label: "Metal", roughness: 0.42, metalness: 0.55 }),
  crystal: Object.freeze({ label: "Cristal", roughness: 0.18, metalness: 0.2 }),
});

// Escalas locales por articulación humanoide.
export const proportions = Object.freeze({
  head: Object.freeze({ label: "Cabeza", joints: ["head"] }),
  torso: Object.freeze({ label: "Torso", joints: ["chest"] }),
  arms: Object.freeze({ label: "Brazos", joints: ["upper_arm_l", "upper_arm_r"] }),
  hands: Object.freeze({ label: "Manos", joints: ["hand_l", "hand_r"] }),
  legs: Object.freeze({ label: "Piernas", joints: ["thigh_l", "thigh_r"] }),
  arm_l: Object.freeze({ label: "Brazo izquierdo (asimetría)", joints: ["shoulder_l"] }),
  arm_r: Object.freeze({ label: "Brazo derecho (asimetría)", joints: ["shoulder_r"] }),
});
