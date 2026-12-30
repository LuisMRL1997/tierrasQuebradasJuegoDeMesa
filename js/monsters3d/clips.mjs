// Animaciones de los rigs propios. Humanoides y animales reutilizan las suyas.
import { registerAnatomy, registerAnimation } from "../animations3d/catalog.mjs";

const axes = { x: 0, y: 1, z: 2 };

// keys: ángulos en grados repartidos uniformemente.
function turn(joint, axis, ...keys) {
  const values = keys.flatMap(degrees => {
    const half = degrees * Math.PI / 360;
    const q = [0, 0, 0, Math.cos(half)];
    q[axes[axis]] = Math.sin(half);
    return q;
  });
  return { joint, property: "quaternion", keys: keys.length, values };
}

// keys: posiciones locales absolutas.
const move = (joint, ...keys) => ({ joint, property: "position", keys: keys.length, values: keys.flat() });

const hover = [0, 0.72, 0];
const lifted = [0, 0.8, 0];

const rigs = {
  turret: {
    idle: ["Vigilancia", 3.2, [turn("yaw", "y", 0, 28, 0, -28, 0)]],
    move: ["Reorientar", 1.1, [turn("yaw", "y", 0, 70, 0)]],
    attack: ["Girar y disparar", 1, [turn("yaw", "y", -30, 0, 0, 0, 0), move("barrel", [0, 0.14, 0.08], [0, 0.14, 0.08], [0, 0.14, -0.05], [0, 0.14, 0.08], [0, 0.14, 0.08])]],
    activate: ["Activar", 1.1, [turn("barrel", "x", 35, -8, 0), turn("yaw", "y", 0, 180, 360)]],
    hit: ["Recibir daño", 0.5, [turn("yaw", "z", 0, 14, -8, 0)]],
    stun: ["Sobrecarga", 1.2, [turn("barrel", "x", 0, 28, 20, 28, 0)]],
    death: ["Apagado", 1.3, [turn("mount", "z", 0, 12, 68, 74), turn("barrel", "x", 0, 34, 46, 46)]],
  },
  drone: {
    idle: ["Flotar", 2.4, [move("hull", hover, lifted, hover), turn("rotor_l", "y", 0, 170, 340, 510, 720), turn("rotor_r", "y", 0, -170, -340, -510, -720)]],
    move: ["Volar", 0.9, [move("hull", hover, lifted, hover), turn("hull", "x", 16, 20, 16), turn("rotor_l", "y", 0, 170, 340, 510, 720), turn("rotor_r", "y", 0, -170, -340, -510, -720)]],
    attack: ["Descarga", 0.9, [move("hull", hover, [0, 0.78, -0.08], [0, 0.66, 0.2], hover), turn("arm_r", "x", 0, 25, -70, 0)]],
    repair: ["Reparar", 1.6, [turn("arm_l", "x", 0, -55, -38, -60, -38, 0), turn("arm_r", "x", 0, -38, -62, -38, -55, 0), turn("head", "x", 0, 20, 20, 20, 20, 0)]],
    activate: ["Activar", 1.2, [move("hull", [0, 0.2, 0], lifted, hover), turn("hull", "y", 0, 180, 360)]],
    hit: ["Recibir daño", 0.5, [turn("hull", "z", 0, 27, -18, 0)]],
    stun: ["Sobrecarga", 1.2, [turn("hull", "z", 0, 18, -18, 14, 0), turn("head", "y", 0, -40, 40, -20, 0)]],
    death: ["Caída", 1.2, [move("hull", hover, [0, 0.55, 0], [0, 0.24, 0], [0, 0.2, 0]), turn("hull", "z", 0, 30, 85, 96)]],
  },
  crawler: {
    idle: ["Reposo", 2, [turn("head", "y", 0, 14, 0, -14, 0), turn("segment_3", "y", 0, -9, 0, 9, 0)]],
    move: ["Reptar", 0.8, [turn("segment_2", "y", 0, 22, 0, -22, 0), turn("segment_3", "y", -22, 0, 22, 0, -22), turn("segment_4", "y", 0, -26, 0, 26, 0)]],
    attack: ["Morder", 0.8, [move("segment_1", [0, 0.17, 0.3], [0, 0.3, 0.18], [0, 0.17, 0.55], [0, 0.17, 0.3]), turn("head", "x", 0, -30, 22, 0)]],
    hit: ["Recibir daño", 0.5, [turn("segment_1", "z", 0, 28, -15, 0)]],
    stun: ["Aturdimiento", 1.2, [turn("head", "z", 0, 30, -30, 20, 0)]],
    death: ["Muerte", 1.2, [turn("segment_1", "z", 0, 60, 150, 165), turn("segment_3", "y", 0, 30, 40, 40)]],
  },
  static: {
    idle: ["Reposo", 3, [turn("crown", "z", 0, 5, 0, -5, 0), turn("branch_l", "z", 0, 7, 0, -4, 0), turn("branch_r", "z", 0, -7, 0, 4, 0)]],
    attack: ["Pulso", 1, [turn("crown", "x", 0, -20, 28, 0), turn("branch_l", "z", 0, 25, -10, 0), turn("branch_r", "z", 0, -25, 10, 0)]],
    hit: ["Recibir daño", 0.5, [turn("core", "z", 0, 9, -6, 0)]],
    death: ["Derrumbe", 1.3, [turn("core", "z", 0, 10, 55, 80), move("core", [0, 0.45, 0], [0, 0.4, 0], [0, 0.18, 0], [0, 0.1, 0])]],
  },
};

const looped = new Set(["idle", "move"]);
const intentNames = {
  idle: "idle", move: "move", move_fast: "move", hit: "hit", stun: "stun", death: "death",
  attack_melee: "attack", attack_heavy: "attack", attack_ranged: "attack",
};

for (const [anatomy, clips] of Object.entries(rigs)) {
  const intents = Object.fromEntries(Object.entries({
    ...intentNames,
    cast: clips.activate ? "activate" : "attack",
    ...(clips.repair && { repair: "repair" }),
    ...(clips.activate && { activate: "activate" }),
    ...(anatomy === "drone" && { flight_hover: "idle" }),
  }).filter(([, name]) => clips[name]).map(([intent, name]) => [intent, `${anatomy}_${name}`]));
  registerAnatomy(anatomy, { intents });
  for (const [name, [label, duration, tracks]] of Object.entries(clips)) {
    const strike = name === "attack" ? 0.5 : null;
    registerAnimation({
      id: `${anatomy}_${name}`, anatomy, label, duration, loop: looped.has(name), category: "creature",
      releaseAt: strike, vfxAnchors: strike ? ["socket_head", "target"] : ["socket_back"],
      tracks: tracks.map(({ joint, property, keys, values }) => ({
        joint, property, values, times: Array.from({ length: keys }, (_, i) => duration * i / (keys - 1)),
      })),
    });
  }
}
