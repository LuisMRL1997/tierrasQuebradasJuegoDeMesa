const humanoidPath = "assets/characters3d/humanoid";

function group(folder, materials, entries) {
  return Object.freeze(Object.fromEntries(entries.map(([id, label, hidesBodyParts = []]) => [
    id,
    Object.freeze({
      id,
      label,
      asset: `${humanoidPath}/${folder}/${id}.glb`,
      materials: Object.freeze(materials),
      hidesBodyParts: Object.freeze(hidesBodyParts.map(part => `body_${part}`)),
      skeleton: "humanoid",
    }),
  ])));
}

const arms = ["upper_arm_l", "upper_arm_r"];
const forearms = ["forearm_l", "forearm_r"];
const hands = ["hand_l", "hand_r"];
const thighs = ["thigh_l", "thigh_r"];
const calves = ["shin_l", "shin_r"];
const feet = ["foot_l", "foot_r"];

export const components = Object.freeze({
  body: group("bodies", { skin: "skinColor", iris: "eyeColor" }, [
    ["humanoid_male", "Cuerpo masculino"],
    ["humanoid_female", "Cuerpo femenino"],
  ]),
  hair: group("hair", { hair: "hairColor" }, [
    ["short", "Cabello corto"], ["long", "Cabello largo"], ["ponytail", "Coleta"],
    ["crop", "Rapado"], ["crest", "Cresta"], ["sweep", "Raya lateral"],
    ["knot", "Moño alto"], ["plaits", "Trenzas gemelas"], ["bob", "Melena corta"],
    ["curls", "Rizos"], ["braid", "Trenza de guardia"], ["shag", "Despeinado"],
  ]),
  beard: group("beard", { hair: "beardColor" }, [
    ["full", "Barba completa"], ["goatee", "Perilla"],
    ["moustache", "Bigote"], ["handlebar", "Bigote imperial"], ["chops", "Patillas"],
    ["pointed", "Barba en punta"], ["fork", "Barba partida"], ["braided", "Barba trenzada"],
    ["boxed", "Barba recortada"],
  ]),
  shirt: group("shirts", { cloth: "shirtColor" }, [
    ["sleeveless", "Chaleco sin mangas", ["torso"]],
    ["short_sleeve", "Camisa de manga corta", ["torso"]],
    ["long_sleeve", "Camisa de manga larga", ["torso", ...arms, ...forearms]],
    ["tunic", "Túnica de viaje", ["torso"]],
  ]),
  pants: group("pants", { cloth: "pantsColor" }, [
    ["shorts", "Pantalones cortos", ["pelvis"]],
    ["long", "Pantalones largos", ["pelvis", ...thighs, ...calves]],
  ]),
  boots: group("footwear", { leather: "bootsColor" }, [
    ["shoes", "Zapatos", feet], ["boots_low", "Botas bajas", feet],
    ["boots_high", "Botas altas", feet],
    ["leather", "Botas de cuero", feet],
  ]),
  gloves: group("accessories", { leather: "glovesColor" }, [
    ["gloves_fingerless", "Guantes sin dedos"], ["gloves_full", "Guantes completos", hands],
  ]),
  belt: group("accessories", { leather: "beltColor" }, [["belt_leather", "Cinturón de cuero"]]),
  cape: group("accessories", { cloth: "capeColor" }, [["cape_cloak", "Capa de viaje"]]),
});

export const builds = Object.freeze({
  slim: Object.freeze({ label: "Delgada", scale: Object.freeze([0.91, 1, 0.92]) }),
  standard: Object.freeze({ label: "Media", scale: Object.freeze([1, 1, 1]) }),
  broad: Object.freeze({ label: "Ancha", scale: Object.freeze([1.1, 1, 1.08]) }),
});

export const equipmentSockets = Object.freeze({
  socket_head: "Cabeza",
  socket_torso: "Torso",
  socket_back: "Espalda",
  socket_shoulder_l: "Hombro izquierdo",
  socket_shoulder_r: "Hombro derecho",
  socket_arm_l: "Brazo izquierdo",
  socket_arm_r: "Brazo derecho",
  socket_hand_l: "Mano izquierda",
  socket_hand_r: "Mano derecha",
  socket_waist: "Cintura",
  socket_hip_l: "Cadera izquierda",
  socket_hip_r: "Cadera derecha",
  socket_leg_l: "Pierna izquierda",
  socket_leg_r: "Pierna derecha",
  socket_foot_l: "Pie izquierdo",
  socket_foot_r: "Pie derecho",
});

export const skeletonFamilies = Object.freeze({
  humanoid: Object.freeze({
    label: "Humanoide",
    asset: `${humanoidPath}/skeleton.glb`,
    sockets: equipmentSockets,
    animations: Object.freeze({ idle: "Reposo", walk: "Caminar", attack_melee: "Ataque cuerpo a cuerpo" }),
  }),
  quadruped: Object.freeze({ label: "Cuadrúpedo", asset: "assets/characters3d/quadruped/skeleton.glb" }),
  avian: Object.freeze({ label: "Ave", asset: null }),
});
