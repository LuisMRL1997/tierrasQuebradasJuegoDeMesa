import { rigCatalog } from "../creatures3d/catalog.mjs";

const anatomies = new Map();
const animations = new Map();

export function registerAnatomy(id, { intents = {} } = {}) {
  if (typeof id !== "string" || !id || anatomies.has(id)) {
    throw new RangeError(`Anatomía no válida o duplicada: ${id}`);
  }
  anatomies.set(id, new Map(Object.entries(intents)));
}

export function registerAnimation({
  id, label, anatomy, category, duration, loop = false, baseClip, tracks,
  releaseAt = null, impactAt = null, vfxAnchors = [], phases, ...metadata
}) {
  const validCue = cue => Number.isFinite(cue) && cue >= 0 && cue <= 1;
  if (!id || typeof id !== "string" || animations.has(id) || !label || !category
    || !anatomies.has(anatomy) || !Number.isFinite(duration) || duration <= 0
    || typeof loop !== "boolean" || (releaseAt !== null && !validCue(releaseAt))
    || (impactAt !== null && !validCue(impactAt))) {
    throw new RangeError(`Animación no válida o duplicada: ${id}`);
  }
  const entry = Object.freeze({
    id, label, anatomy, category, duration, loop, baseClip, tracks,
    releaseAt, impactAt, vfxAnchors: Object.freeze([...vfxAnchors]),
    ...(phases && { phases: Object.freeze({ ...phases }) }), ...metadata,
  });
  animations.set(id, entry);
  return entry;
}

export function getAnimation(id) {
  return animations.get(id) ?? null;
}

export function listAnimations({ anatomy, category, headCount } = {}) {
  return [...animations.values()].filter(entry =>
    (!anatomy || entry.anatomy === anatomy) && (!category || entry.category === category)
    && (headCount === undefined || entry.anatomy !== "hydra"
      || !entry.baseClip?.startsWith("attack_head_") || Number(entry.baseClip.split("_").at(-1)) <= headCount));
}

export function resolveIntent(anatomy, intent, options = {}) {
  const handler = anatomies.get(anatomy)?.get(intent);
  const id = typeof handler === "function" ? handler(options) : handler;
  return getAnimation(id)?.anatomy === anatomy ? id : null;
}

const rangedByGrip = new Map([
  ["bow", "ranged_bow_shoot"], ["pistol", "ranged_pistol_shoot"],
  ["rifle", "ranged_rifle_shoot"], ["blowgun", "ranged_blowgun_shoot"],
]);

registerAnatomy("humanoid", { intents: {
  idle: "idle", move: "walk", move_fast: "run", hit: "react_hit", stun: "react_stun",
  dodge: "defense_dodge", death: "death", roar: "cast_war_cry",
  attack_melee: ({ grip }) => ({
    unarmed: "melee_unarmed_jab", two_hand: "melee_2h_slash_h", one_hand: "melee_1h_slash_h",
  })[grip] ?? "attack_melee",
  attack_heavy: ({ grip }) => ({
    unarmed: "melee_unarmed_heavy", two_hand: "melee_2h_heavy",
  })[grip] ?? "melee_blunt_smash",
  attack_ranged: ({ grip }) => rangedByGrip.get(grip) ?? "ranged_throw",
  cast: ({ grip }) => grip === "staff" ? "cast_staff" : grip === "focus" ? "cast_focus" : "cast_one_hand",
  flight_takeoff: "flight_liftoff",
  flight_hover: ({ flightStyle }) => flightStyle === "tech" ? "flight_jetpack_hover"
    : flightStyle === "telekinesis" ? "flight_telekinesis_suspended" : "flight_hover_arcane",
  flight_land: "flight_land",
} });

function addHumanoid(category, rows) {
  for (const [id, label, duration, options] of rows) {
    registerAnimation({ id, label, category, duration, anatomy: "humanoid", ...options });
  }
}

addHumanoid("movement", [
  ["idle", "Reposo", 3.6, { loop: true, baseClip: "idle" }],
  ["walk", "Caminar", 1.04, { loop: true, baseClip: "walk" }],
  ["run", "Correr", 0.64, { loop: true }],
  ["turn_left", "Girar a la izquierda", 0.52],
  ["turn_right", "Girar a la derecha", 0.52],
  ["jump", "Saltar", 0.9],
  ["walk_back", "Retroceder", 1.1, { loop: true }],
  ["combat_enter", "Entrar en guardia", 0.48],
  ["combat_idle", "Guardia", 1.75, { loop: true }],
  ["combat_exit", "Salir de guardia", 0.48],
  ["fall", "Caer", 0.84, { impactAt: 0.72 }],
  ["death", "Muerte", 1.45],
]);

addHumanoid("melee", [
  ["attack_melee", "Ataque básico", 1.1, { baseClip: "attack_melee", impactAt: 0.52 / 1.1 }],
  ["melee_unarmed_jab", "Puñetazo rápido", 0.48, { impactAt: 0.42 }],
  ["melee_unarmed_heavy", "Puñetazo cargado", 0.86, { impactAt: 0.54 }],
  ["melee_1h_slash_h", "Corte horizontal a una mano", 0.86, { impactAt: 0.52 }],
  ["melee_1h_slash_v", "Corte vertical a una mano", 0.92, { impactAt: 0.52 }],
  ["melee_1h_thrust", "Estocada a una mano", 0.76, { impactAt: 0.48 }],
  ["melee_2h_slash_h", "Corte horizontal a dos manos", 1.02, { impactAt: 0.54 }],
  ["melee_2h_slash_v", "Corte vertical a dos manos", 1.07, { impactAt: 0.54 }],
  ["melee_2h_heavy", "Golpe cargado a dos manos", 1.28, { impactAt: 0.58 }],
  ["melee_blunt_smash", "Golpe contundente", 1.02, { impactAt: 0.55 }],
  ["melee_kick", "Patada", 0.84, { impactAt: 0.5, vfxAnchors: ["socket_foot_r", "target"] }],
  ["melee_spin_attack", "Ataque giratorio", 1.05, { impactAt: 0.56 }],
  ["melee_charge", "Embestida", 1.05, { impactAt: 0.72 }],
  ["defense_shield_block", "Bloquear con escudo", 0.67, { vfxAnchors: ["socket_arm_l"] }],
  ["defense_dodge", "Esquivar", 0.65, { vfxAnchors: ["tile"] }],
  ["react_hit", "Recibir daño", 0.46, { vfxAnchors: ["socket_torso"] }],
  ["react_stun", "Aturdimiento", 1.4, { vfxAnchors: ["socket_head"] }],
].map(([id, label, duration, entry]) => [id, label, duration, {
  vfxAnchors: id.startsWith("melee_unarmed") ? ["socket_hand_r", "target"] : ["weapon_tip", "target"],
  ...entry,
}]));

addHumanoid("ranged", [
  ["ranged_throw", "Lanzar proyectil", 0.86, 0.49, "hand_r"],
  ["ranged_bow_shoot", "Disparar con arco", 1.32, 0.59, "weapon_tip", "bow"],
  ["ranged_pistol_shoot", "Disparar con pistola", 0.76, 0.53, "weapon_muzzle", "pistol"],
  ["ranged_rifle_shoot", "Disparar con arma larga", 1.04, 0.58, "weapon_muzzle", "rifle"],
  ["ranged_blowgun_shoot", "Disparar con cerbatana", 1.12, 0.61, "weapon_muzzle", "blowgun"],
].map(([id, label, duration, releaseAt, projectileOrigin, grip]) => [id, label, duration, {
  releaseAt, projectileOrigin, grip, vfxAnchors: [projectileOrigin, "target", "tile"],
  phases: { preparation: 0, execution: releaseAt, recovery: releaseAt + 0.12 },
}]));

addHumanoid("magic", [
  ["cast_one_hand", "Lanzar con una mano", 0.92, 0.52, "socket_hand_r"],
  ["cast_two_hands", "Lanzar con ambas manos", 1.12, 0.55, "socket_hand_r", "socket_hand_l"],
  ["cast_channel", "Canalizar", 1.86, 0.3, "socket_hand_r", "socket_hand_l"],
  ["cast_staff", "Lanzar con bastón", 1.24, 0.57, "weapon_tip"],
  ["cast_focus", "Lanzar con foco", 1.06, 0.51, "weapon_tip"],
  ["cast_device", "Activar dispositivo", 0.96, 0.61, "weapon_muzzle"],
  ["cast_summon", "Invocar", 1.54, 0.65, "tile"],
  ["cast_self_buff", "Potenciarse", 1.04, 0.55, "socket_torso"],
  ["cast_ally_ward", "Proteger aliado", 1.05, 0.52, "socket_hand_l", "target"],
  ["cast_heal", "Sanar", 1.2, 0.58, "socket_hand_r", "target"],
  ["cast_war_cry", "Grito de combate", 1.02, 0.52, "socket_head"],
  ["cast_nova", "Liberar energía", 1.24, 0.57, "socket_torso", "tile"],
  ["cast_transform", "Transformarse", 1.45, 0.62, "socket_torso"],
].map(([id, label, duration, releaseAt, ...vfxAnchors]) => [id, label, duration, {
  releaseAt, vfxAnchors, loop: id === "cast_channel",
}]));

addHumanoid("flight", [
  ["flight_liftoff", "Elevarse", 0.96],
  ["flight_hover_arcane", "Levitación arcana", 1.8, true],
  ["flight_glide", "Deslizarse en suspensión", 1.15, true],
  ["flight_ascend", "Ascender", 1.02],
  ["flight_descend", "Descender", 1.02],
  ["flight_cast", "Lanzar en suspensión", 1.12, false, "arcane", 0.55],
  ["flight_land", "Aterrizar", 0.88],
  ["flight_telekinesis_suspended", "Suspensión telequinética involuntaria", 1.24, true, "telekinesis"],
  ["flight_jetpack_hover", "Suspensión con propulsor", 1.16, true, "tech"],
  ["flight_jetpack_dash", "Desplazarse con propulsor", 0.82, false, "tech"],
].map(([id, label, duration, loop = false, flightStyle = "arcane", releaseAt = null]) =>
  [id, label, duration, { loop, flightStyle, releaseAt, supportsVisualHeight: true,
    vfxAnchors: id === "flight_cast"
      ? ["socket_hand_r", "socket_hand_l", "socket_torso", "socket_back", "socket_foot_l", "socket_foot_r"]
      : ["socket_back", "socket_foot_l", "socket_foot_r", "socket_hand_l", "socket_hand_r", "socket_torso"],
  }]));

const creatureDurations = {
  quadruped: { idle: 2.4, walk: 1.16, run: 0.68, attack_bite: 1.18, attack_claw: 1.15, hit: 0.74, death: 1.65 },
  avian: { idle: 2.7, takeoff: 1.38, fly: 0.93, land: 1.44, attack: 0.93, fall: 1.15 },
  arthropod: { idle: 2.2, walk: 0.86, attack: 0.78, hit: 0.5, death: 1.24 },
  hydra: { idle: 3.1, walk: 1.44, attack_head_1: 1.02, attack_head_2: 1.02, attack_head_3: 1.02, hit: 0.52, death: 1.85 },
  dragon: { idle: 2.7, takeoff: 1.38, fly: 1.18, land: 1.44, walk: 1.19, attack_bite: 0.9, attack_breath: 1.56, hit: 0.55, death: 1.5 },
  rodent: { idle: 2.1, walk: 0.62, attack: 0.66, hit: 0.48, death: 1.2 },
  serpent: { idle: 3, walk: 1.5, attack: 0.9, hit: 0.55, death: 1.6 },
  cobra: { idle: 3, walk: 1.6, attack: 1, hit: 0.55, death: 1.6 },
  crocodile: { idle: 2.8, walk: 0.95, attack: 0.88, hit: 0.55, death: 1.4 },
};
const creatureAttacks = {
  quadruped: { attack_bite: 0.48, attack_claw: 0.57 },
  avian: { attack: 0.50 },
  arthropod: { attack: 0.50 },
  hydra: { attack_head_1: 0.54, attack_head_2: 0.54, attack_head_3: 0.54, attack_breath: 0.52 },
  dragon: { attack_bite: 0.50, attack_breath: 0.55 },
  rodent: { attack: 0.50 },
  serpent: { attack: 0.50 },
  cobra: { attack: 0.50 },
  crocodile: { attack: 0.50 },
};
const creatureHead = { quadruped: "socket_jaw", avian: "socket_beak", hydra: "socket_head_1", dragon: "socket_jaw",
  rodent: "socket_jaw", serpent: "socket_jaw", cobra: "socket_jaw", crocodile: "socket_jaw" };
const creatureIntents = {
  quadruped: { attack_melee: "attack_bite", attack_heavy: "attack_claw" },
  avian: { move_fast: "fly", attack_melee: "attack", attack_heavy: "attack" },
  arthropod: { attack_melee: "attack", attack_heavy: "attack" },
  hydra: { attack_melee: "attack_head_1", attack_heavy: "attack_head_2", attack_ranged: "attack_breath" },
  rodent: { move_fast: "walk", attack_melee: "attack", attack_heavy: "attack" },
  serpent: { move_fast: "walk", attack_melee: "attack", attack_heavy: "attack" },
  cobra: { move_fast: "walk", attack_melee: "attack", attack_heavy: "attack" },
  crocodile: { move_fast: "walk", attack_melee: "attack", attack_heavy: "attack" },
  dragon: { move_fast: "fly", attack_melee: "attack_bite", attack_heavy: "attack_bite", attack_ranged: "attack_breath", roar: "roar" },
};
const creatureAdditions = {
  quadruped: {},
  avian: { walk: ["Caminar", 0.98], hit: ["Recibir daño", 0.51], death: ["Muerte", 1.33] },
  arthropod: { run: ["Correr", 0.53] },
  hydra: { run: ["Deslizarse rápido", 0.79], attack_breath: ["Ataque de aliento", 1.45] },
  dragon: { roar: ["Rugir", 1.32] },
  rodent: {},
  serpent: {},
  cobra: {},
  crocodile: {},
};

for (const [anatomy, rig] of Object.entries(rigCatalog)) {
  const flying = "fly" in rig.animations;
  const intents = {
    idle: "idle", move: "walk", move_fast: "run", hit: "hit", stun: "stun", dodge: "dodge", death: "death",
    ...creatureIntents[anatomy],
    ...(flying && { flight_takeoff: "takeoff", flight_hover: "fly", flight_land: "land" }),
  };
  registerAnatomy(anatomy, { intents: Object.fromEntries(Object.entries(intents)
    .map(([intent, name]) => [intent, `${anatomy}_${name}`])) });

  const base = Object.entries(rig.animations).map(([name, label]) => [name, label, creatureDurations[anatomy][name], name]);
  const additions = Object.entries({
    stun: ["Aturdimiento", 1.12], dodge: ["Esquivar", 0.64], ...creatureAdditions[anatomy],
  }).map(([name, [label, duration]]) => [name, label, duration]);
  for (const [name, label, duration, baseClip] of [...base, ...additions]) {
    const attackAt = creatureAttacks[anatomy][name];
    const breath = name === "attack_breath";
    const roar = name === "roar";
    const head = creatureHead[anatomy] ?? "socket_head";
    registerAnimation({
      id: `${anatomy}_${name}`, anatomy, label, duration, baseClip, category: "creature",
      loop: ["idle", "walk", "run", "fly"].includes(name),
      releaseAt: breath ? attackAt : roar ? 0.45 : null, impactAt: attackAt && !breath ? attackAt : null,
      ...(breath && { projectileOrigin: head }),
      vfxAnchors: attackAt ? [head, "target"] : [roar ? head : name === "dodge" ? "tile" : "socket_back"],
    });
  }
}
