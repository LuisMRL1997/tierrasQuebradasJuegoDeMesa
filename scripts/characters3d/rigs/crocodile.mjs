import { clip, cycle, lift, pitch, pulse, ramp, yaw } from "./creature-motion.mjs";
import { defineRig, eyes, sides } from "./creature-rig.mjs";

const limbs = ["f", "b"].flatMap(end => sides.map(([side, sign]) => ({
  id: `${end}${side}`, front: end === "f", sign
})));
const tail = ["tail_1", "tail_2", "tail_3", "tail_4"];
const joints = [
  ["root", null, [0, 0, 0]],
  ["pelvis", "root", [0, .30, -.43]],
  ["chest", "pelvis", [0, .02, .81]],
  ["neck", "chest", [0, .005, .23]],
  ["head", "neck", [0, .025, .16]],
  ["jaw", "head", [0, -.065, .06]],
  ...limbs.flatMap(({ id, front, sign }) => [
    [`upper_${id}`, front ? "chest" : "pelvis", [.20 * sign, -.09, 0]],
    [`paw_${id}`, `upper_${id}`, [.20 * sign, -.174, front ? .03 : -.09]],
  ]),
  ["tail_1", "pelvis", [0, -.045, -.33]],
  ["tail_2", "tail_1", [0, -.058, -.40]],
  ["tail_3", "tail_2", [0, -.072, -.38]],
  ["tail_4", "tail_3", [0, -.043, -.33]],
];

export const crocodileRig = defineRig("crocodile", joints, [
  ["socket_head", "head", [0, .14, .05]],
  ["socket_back", "chest", [0, .25, -.22]],
  ["socket_jaw", "jaw", [0, 0, .48]],
]);

const { tube } = crocodileRig;
const belly = { sides: 16, faceMaterial: (_, angle) => Math.sin(angle) < -.48 ? "markings" : "coat" };

function legs() {
  return limbs.flatMap(({ id, front, sign }) => {
    const upper = `upper_${id}`;
    const paw = `paw_${id}`;
    return [
      tube("coat", [
        [upper, -.07 * sign, .035, .07, .105, .094],
        [upper, .105 * sign, -.045, 0, .102, .077],
        [upper, .16 * sign, -.10, front ? -.075 : -.12, .075, .058],
        [paw, 0, .012, -.06, .05, .043],
        [paw, .018 * sign, -.001, .08, .07, .036],
      ]),
      ...[-1, 0, 1].map(toe => tube("claw", [
        [paw, .039 * toe, .002, .075, .022, .025],
        [paw, .048 * toe, -.012, .14 - Math.abs(toe) * .018, .007, .011],
      ], { sides: 6 })),
    ];
  });
}

function scutes() {
  const rows = [
    ["chest", -.05, .185, .13], ["chest", -.20, .185, .14], ["chest", -.35, .173, .13],
    ["pelvis", .32, .187, .13], ["pelvis", .16, .183, .13], ["pelvis", 0, .168, .11],
    ["pelvis", -.16, .143, .09], ["tail_1", -.02, .116, .07],
    ["tail_2", -.01, .089, .05], ["tail_3", -.01, .061, .028],
  ];
  return rows.flatMap(([bone, z, y, x]) => sides.map(([, sign]) => tube("coat", [
    [bone, sign * x, y, z - .08, x * .40, .023],
    [bone, sign * x, y + .04, z, x * .59, .051],
    [bone, sign * x, y, z + .07, x * .39, .022],
  ], { sides: 7 })));
}

export function crocodileBody() {
  return [
    tube("coat", [
      ["pelvis", 0, 0, -.25, .19, .113], ["pelvis", 0, 0, -.05, .285, .18],
      ["pelvis", 0, .015, .27, .34, .205, ["pelvis", "chest", .3]],
      ["chest", 0, 0, -.22, .33, .195, ["pelvis", "chest", .75]],
      ["chest", 0, 0, .06, .27, .167], ["neck", 0, 0, .02, .195, .12],
      ["head", 0, 0, .04, .17, .103],
    ], belly),
    tube("coat", [
      ["pelvis", 0, 0, -.16, .22, .139], ["tail_1", 0, 0, 0, .157, .109],
      ["tail_2", 0, 0, 0, .102, .082], ["tail_3", 0, 0, 0, .057, .052],
      ["tail_4", 0, 0, 0, .027, .030], ["tail_4", .06, -.014, -.24, .005, .008],
    ], belly),
    tube("coat", [
      ["head", 0, .016, -.067, .153, .113], ["head", 0, .035, .10, .192, .104],
      ["head", 0, -.004, .22, .164, .061], ["head", 0, -.017, .45, .145, .047],
      ["head", 0, -.005, .58, .119, .051], ["head", 0, -.02, .636, .062, .023],
    ], { sides: 16 }),
    tube("markings", [
      ["jaw", 0, -.013, 0, .163, .056], ["jaw", 0, -.04, .22, .146, .033],
      ["jaw", 0, -.023, .45, .129, .030], ["jaw", 0, -.015, .55, .073, .024],
    ], { sides: 14 }),
    ...sides.flatMap(([, sign]) => [
      tube("coat", [
        ["head", .136 * sign, .087, .03, .068, .037],
        ["head", .142 * sign, .103, .13, .068, .043],
        ["head", .138 * sign, .077, .202, .034, .019],
      ]),
      tube("nose", [["head", .054 * sign, .035, .56, .019, .012],
        ["head", .055 * sign, .034, .58, .015, .01]], { sides: 8 }),
      ...[.235, .305, .375, .445, .515].map((z, i) => tube("ivory", [
        ["head", sign * (.153 - i * .011), -.045, z, .016, .020],
        ["head", sign * (.151 - i * .011), -.090 + (i % 2) * .012, z + .006, .002, .003],
      ], { sides: 6 })),
    ]),
    ...eyes(crocodileRig, "head", .154, .092, .15, .028),
    ...scutes(),
    ...legs(),
  ];
}

const sway = amount => tail.map((joint, index) => yaw(joint, t => cycle(t, -index * .8) * amount));
const stride = limbs.flatMap(({ id, front, sign }) => {
  const swing = t => cycle(t, front === (sign > 0) ? 0 : Math.PI) * .23;
  return [yaw(`upper_${id}`, swing), yaw(`paw_${id}`, t => -swing(t))];
});

export const crocodileMotion = {
  idle: clip(2.8, ...sway(.13), pitch("head", t => cycle(t) * .045)),
  walk: clip(.95, lift(t => Math.abs(cycle(t)) * .028), ...sway(.23), ...stride),
  attack: clip(.88, ["root", t => [0, .09 * pulse(t), .26 * pulse(t)], "translation"],
    pitch("head", t => -.22 * pulse(t)), pitch("jaw", t => .44 * pulse(Math.min(1, t * 1.5)))),
  hit: clip(.55, lift(t => .03 * pulse(t)), yaw("head", t => .28 * pulse(t)), ...sway(.23)),
  death: clip(1.4, yaw("neck", t => .45 * ramp(t)), pitch("jaw", t => .10 * ramp(t)),
    ...tail.map((joint, i) => yaw(joint, t => (.30 - i * .04) * ramp(t)))),
};

export const crocodileEffects = [
  ["chest", crocodileRig.at("chest", 0, .24, -.30), .24],
  ["pelvis", crocodileRig.at("pelvis", 0, .24, .06), .22],
];
