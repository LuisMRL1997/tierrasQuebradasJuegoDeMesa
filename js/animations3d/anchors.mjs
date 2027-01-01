import { weapons } from "../characters3d/equipment-catalog.mjs";
import { equipmentOffset } from "../characters3d/hand-grip.mjs";

const humanoid = {
  hand_r: "socket_hand_r", hand_l: "socket_hand_l", back: "socket_back", chest: "socket_torso",
  head: "socket_head", foot_l: "socket_foot_l", foot_r: "socket_foot_r",
};
const creature = {
  quadruped: { chest: "chest", foot_l: "paw_fl", foot_r: "paw_fr", jaw: "socket_jaw" },
  avian: { chest: "chest", foot_l: "foot_l", foot_r: "foot_r", jaw: "socket_beak" },
  arthropod: { chest: "thorax", foot_l: "leg_l_1c", foot_r: "leg_r_1c", jaw: "head" },
  hydra: { chest: "chest", head: "socket_head_1", jaw: "socket_head_1" },
  dragon: { chest: "chest", foot_l: "paw_fl", foot_r: "paw_fr", jaw: "socket_jaw" },
  rodent: { chest: "chest", foot_l: "paw_fl", foot_r: "paw_fr", jaw: "socket_jaw" },
  serpent: { chest: "mid", jaw: "socket_jaw" },
  cobra: { chest: "front_3", jaw: "socket_jaw" },
  crocodile: { chest: "chest", foot_l: "paw_fl", foot_r: "paw_fr", jaw: "socket_jaw" },
  turret: { chest: "yaw", jaw: "socket_muzzle" },
  drone: { chest: "hull", jaw: "head" },
  crawler: { chest: "segment_1", jaw: "head" },
  static: { chest: "core", jaw: "crown" },
};
const zero = Object.freeze([0, 0, 0]);
const weaponAnchors = {
  one_hand: ["socket_hand_r", [0, 0, 0.56]],
  two_hand: ["socket_hand_r", [0, 0, 0.82]],
  bow: ["socket_hand_l", [0, 0, 0.17]],
  pistol: ["socket_hand_r", [0, 0.05, 0.26]],
  rifle: ["socket_hand_r", [0, 0.06, 0.68]],
  staff: ["socket_hand_r", [0, 0, 0.81]],
  focus: ["socket_hand_r", [0, 0, 0.14]],
  blowgun: ["socket_hand_r", [0, 0.04, 0.6]],
};

// Coordinates in the rigid GLB's local frame (the assembler mounts it directly to the socket).
// Bow origin is the arrow guide; emitter/ muzzle positions follow their authored geometry.
const modelOrigins = {
  machete_industrial: [-0.04, 0, 0.538], baston_conductor: [0, 0, 0.81],
  hacha_demolicion: [0.265, 0, 0.548], pistola: [0, 0.079, 0.235],
  foco_canalizacion: [0, 0, 0.292], cuchillo_tactico: [-0.014, 0, 0.29],
  porra_acero: [0, 0, 0.467], pica_industrial: [0, 0, 1.039],
  arco_compuesto: [0.032, 0.09, 0.06], cuchilla_vibratoria: [-0.043, 0, 0.467],
  carabina_resortes: [0, 0.077, 0.56], amplificador_campo: [0, 0, 0.52],
  espadon: [0, 0, 0.86], hacha_mano: [0.178, 0, 0.285], hacha_guerra: [0.249, 0, 0.545],
  martillo_mano: [0.136, 0, 0.33], martillo_guerra: [0.182, 0, 0.59],
  hoz: [0.234, 0, 0.292], guadana: [0.467, 0, 0.437],
  cuchillo_carnicero: [0.098, 0, 0.37], cuchilla_verdugo: [0.148, 0, 0.76],
  daga: [0, 0, 0.331], katana: [0.082, 0, 0.85], lanza: [0, 0, 1.068],
  varita_magica: [0, 0, 0.324], cuchilla_demolicion: [-0.025, 0, 0.599],
  daga_serpiente: [0.002, 0, 0.392],
};

export function getAnchor(name, { anatomy = "humanoid", grip, weapon, weaponAnchors: overrides } = {}) {
  if (name === "target" || name === "tile") return { name, type: name, socket: null, offset: zero };
  if (typeof name !== "string" || !name) return null;
  if (name === "weapon_tip" || name === "weapon_muzzle") {
    if (anatomy !== "humanoid") return null;
    const fallback = name === "weapon_tip" ? weaponAnchors.one_hand : weaponAnchors.pistol;
    const model = Object.hasOwn(modelOrigins, weapon)
      ? [weapons[weapon].socket, modelOrigins[weapon].map((value, axis) => value + equipmentOffset(weapon)[axis])] : null;
    const [socket, offset] = overrides?.[name] ?? model ?? (Object.hasOwn(weaponAnchors, grip) ? weaponAnchors[grip] : fallback);
    return { name, type: "socket", socket, offset: [...offset] };
  }
  const sockets = anatomy === "humanoid" ? humanoid : {
    back: "socket_back", head: "socket_head", ...(Object.hasOwn(creature, anatomy) && creature[anatomy]),
  };
  const socket = name.startsWith("socket_") ? name : Object.hasOwn(sockets, name) ? sockets[name] : null;
  return socket ? { name, type: "socket", socket, offset: zero } : null;
}

export function resolveAnchor(name, { getSocket, root, target, tile, ...options } = {}) {
  const anchor = getAnchor(name, options);
  if (!anchor) return null;
  const node = anchor.type === "target" ? target : anchor.type === "tile" ? tile
    : getSocket?.(anchor.socket) ?? root?.getObjectByName?.(anchor.socket);
  return node == null ? null : { ...anchor, node };
}
