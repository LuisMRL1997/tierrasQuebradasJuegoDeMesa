// Serpiente y cobra comparten la columna segmentada y el generador; la cobra levanta la parte anterior.
import { defineRig, eyes, sides } from "./creature-rig.mjs";
import { clip, cycle, pitch, pulse, ramp, yaw } from "./creature-motion.mjs";

const backCount = 7;
const flatFront = [[0, 0, 0.2], [0, 0, 0.2], [0, 0, 0.2], [0, 0, 0.19]];
const raisedFront = [[0, 0.03, 0.18], [0, 0.15, 0.10], [0, 0.19, 0.02], [0, 0.19, 0]];
const range = count => Array.from({ length: count }, (_, index) => index + 1);
const move = track => ["root", t => [0, 0, track(t)], "translation"];

function joints(front, neck) {
  return [
    ["root", null, [0, 0, 0]], ["mid", "root", [0, 0.1, 0]],
    ...front.map((offset, index) => [`front_${index + 1}`, index ? `front_${index}` : "mid", offset]),
    ["head", "front_4", neck], ["jaw", "head", [0, -0.035, 0.03]], ["tongue", "head", [0, -0.02, 0.13]],
    ...range(backCount).map(index => [`back_${index}`, index > 1 ? `back_${index - 1}` : "mid",
      [0, index > 4 ? -0.012 : 0, -0.2]]),
  ];
}
const sockets = [
  ["socket_head", "head", [0, 0.14, 0]], ["socket_jaw", "jaw", [0, 0, 0.14]],
  ["socket_back", "mid", [0, 0.14, 0]], ["socket_neck", "front_3", [0, 0, 0]],
];
const radii = [0.092, 0.087, 0.077, 0.065, 0.052, 0.038, 0.022, 0.006];

// Onda que viaja de la cabeza a la cola mediante giros relativos entre vértebras.
const slither = (amount, frontAmount = amount) => [
  ...range(backCount).map(index => yaw(`back_${index}`, t => cycle(t, -index * 1.15) * amount)),
  ...range(4).map(index => yaw(`front_${index}`, t => cycle(t, index * 1.15) * frontAmount)),
  yaw("mid", t => cycle(t, Math.PI / 2) * amount * 0.4),
];
const flick = pitch("tongue", t => cycle(t * 6) * 0.3 * pulse(Math.min(1, t * 2)));
const coil = amount => range(backCount).map(index => yaw(`back_${index}`, t => amount(t) * (index % 4 < 2 ? 1 : -1)));

function snake(family, { front, neck, hood = false, motion }) {
  const rig = defineRig(family, joints(front, neck), sockets);
  const { at, tube, surface } = rig;
  const belly = (row, angle) => Math.sin(angle) < -0.5 ? "markings" : "coat";

  function body() {
    const tail = range(backCount).reverse().map(index => {
      const radius = radii[index];
      return [...at(`back_${index}`), radius, radius * 0.92, `back_${index}`];
    });
    const spine = surface("coat", [
      ...tail,
      [...at("mid"), 0.096, 0.09, "mid"],
      ...range(4).map(index => [...at(`front_${index}`), 0.09 - index * 0.007, 0.085 - index * 0.007, `front_${index}`]),
      [...at("head", 0, 0, -0.03), 0.062, 0.055, "head"],
    ], { sides: 14, faceMaterial: belly });
    const skull = tube("coat", [
      ["head", 0, 0, -0.05, 0.058, 0.048], ["head", 0, 0.008, 0.03, 0.105, 0.062],
      ["head", 0, 0.002, 0.11, 0.072, 0.045], ["head", 0, -0.006, 0.17, 0.028, 0.022],
    ], { sides: 12, faceMaterial: belly });
    const jaw = tube("markings", [["jaw", 0, 0, -0.02, 0.07, 0.022], ["jaw", 0, -0.003, 0.11, 0.028, 0.012]]);
    const tongue = [
      tube("mouth", [["tongue", 0, 0, -0.05, 0.011, 0.005], ["tongue", 0, 0, 0.09, 0.008, 0.004]], { sides: 5 }),
      ...sides.map(([, sign]) => tube("mouth", [["tongue", 0, 0, 0.09, 0.006, 0.004],
        ["tongue", sign * 0.035, 0, 0.14, 0.002, 0.002]], { sides: 4 })),
    ];
    const fangs = sides.map(([, sign]) => tube("ivory", [
      ["head", sign * 0.035, -0.028, 0.13, 0.009, 0.009], ["head", sign * 0.033, -0.075, 0.12, 0.001, 0.001],
    ], { sides: 5 }));
    const expanded = hood ? [
      tube("coat", [
        ["front_1", 0, 0.05, 0.02, 0.09, 0.06], ["front_2", 0, 0.06, 0, 0.19, 0.05],
        ["front_3", 0, 0.08, 0, 0.29, 0.042], ["front_4", 0, 0.04, -0.005, 0.22, 0.042],
        ["head", 0, -0.04, -0.04, 0.06, 0.04],
      ], { sides: 20 }),
      tube("markings", [
        ["front_1", 0, 0.1, 0.065, 0.04, 0.012], ["front_2", 0, 0.08, 0.052, 0.11, 0.012],
        ["front_3", 0, 0.08, 0.048, 0.15, 0.012], ["front_4", 0, 0.02, 0.048, 0.07, 0.012],
      ], { sides: 12 }),
    ] : [];
    return [spine, skull, jaw, ...tongue, ...fangs, ...expanded, ...eyes(rig, "head", 0.074, 0.028, 0.075, 0.019)];
  }

  const effects = [
    ["mid", at("mid", 0, 0.13, 0), 0.16], ["back_3", at("back_3", 0, 0.11, 0), 0.13], ["head", at("head", 0, 0.14, 0), 0.12],
  ];
  return { rig, body, effects, motion };
}

export const serpent = snake("serpent", {
  front: flatFront, neck: [0, 0, 0.17],
  motion: {
    idle: clip(3, flick, ...range(backCount).map(index => yaw(`back_${index}`, t => (index % 4 < 2 ? 0.6 : -0.6) + cycle(t, -index) * 0.03)),
      yaw("head", t => cycle(t) * 0.22), yaw("front_4", t => cycle(t, 0.5) * 0.12)),
    walk: clip(1.5, ...slither(0.68, 0.32), flick),
    attack: clip(0.9, move(t => 0.3 * pulse(t)), ...range(4).map(index => yaw(`front_${index}`,
      t => (index % 2 ? 0.55 : -0.55) * pulse(Math.min(1, t * 2)) * (1 - pulse(t)))),
    ...coil(t => 0.3 * (1 - pulse(t))), pitch("head", t => -0.22 * pulse(t)), pitch("jaw", t => 0.8 * pulse(t))),
    hit: clip(0.55, move(t => -0.12 * pulse(t)),
      ...range(backCount).map(index => yaw(`back_${index}`, t => cycle(t * 2, -index) * 0.5 * pulse(t))),
      yaw("head", t => 0.5 * pulse(t))),
    death: clip(1.6, ...coil(t => 0.6 * ramp(t)), yaw("front_2", t => 0.5 * ramp(t)), yaw("front_4", t => -0.7 * ramp(t)),
      yaw("head", t => 0.4 * ramp(t)), pitch("jaw", t => 0.35 * ramp(t))),
  },
});

export const cobra = snake("cobra", {
  front: raisedFront, neck: [0, 0.12, 0.09], hood: true,
  motion: {
    idle: clip(3, flick, ...coil(() => 0.34), yaw("front_2", t => cycle(t) * 0.14), yaw("front_3", t => cycle(t, 0.5) * 0.1),
      yaw("head", t => cycle(t, 1) * 0.14)),
    walk: clip(1.6, ...range(backCount).map(index => yaw(`back_${index}`, t => cycle(t, -index * 1.15) * 0.45)),
      yaw("front_1", t => cycle(t) * 0.12), yaw("head", t => -cycle(t) * 0.12), flick),
    attack: clip(1, move(t => 0.12 * pulse(t)), ...coil(() => 0.34),
      pitch("front_1", t => 0.45 * pulse(t)), pitch("front_2", t => 0.4 * pulse(t)), pitch("front_3", t => 0.25 * pulse(t)),
      pitch("head", t => -0.45 * pulse(t)), pitch("jaw", t => 0.85 * pulse(t))),
    hit: clip(0.55, ...coil(() => 0.34), pitch("front_2", t => -0.3 * pulse(t)), pitch("front_3", t => -0.25 * pulse(t)),
      yaw("head", t => 0.5 * pulse(t))),
    death: clip(1.6, ...coil(() => 0.34), pitch("front_1", t => 0.86 * ramp(t)), pitch("front_2", t => 0.46 * ramp(t)),
      pitch("front_3", t => 0.1 * ramp(t)), pitch("head", t => -1.05 * ramp(t)), pitch("jaw", t => 0.12 * ramp(t)), pitch("tongue", t => -1 * ramp(t))),
  },
});
