import { block, rod } from "./equipment-shapes.mjs";
import { handShape } from "./humanoid-hands.mjs";
import { shirt } from "./humanoid-garments.mjs";
import { limbRings, sides, tailored, torsoRings } from "./humanoid-meshes.mjs";
import { combineSurfaces, loft } from "./mesh-builder.mjs";

function shirtMaterials(m) {
  return { cloth: m.armor_primary, leather: m.armor_secondary, trim: m.armor_secondary, metal: m.armor_accent };
}

function chest(m, variant) {
  const short = variant === "short";
  const heavy = variant === "heavy";
  const parts = shirt(short ? "short_sleeve" : "long_sleeve", shirtMaterials(m), { equipment: true, heavy });
  if (heavy) {
    for (const side of [-1, 1]) {
      const shoulder = [side * 0.117, 1.464, 0.087];
      const notch = [side * 0.081, 1.398, 0.155];
      const bottom = [side * 0.019, 1.303, 0.197];
      parts.push(
        rod(m.armor_secondary, shoulder, notch, 0.026, { tip: 0.033, joint: "chest", sides: 4 }),
        rod(m.armor_secondary, notch, bottom, 0.031, { tip: 0.005, joint: "chest", sides: 4 }),
        rod(m.armor_accent, notch, [side * 0.034, 1.326, 0.195], 0.004, { joint: "chest" }),
        block(m.armor_secondary, [side * 0.103, 1.251, 0.154], [0.082, 0.033, 0.024], "chest"),
        block(m.armor_accent, [side * 0.098, 1.251, 0.17], [0.025, 0.017, 0.010], "chest"),
      );
    }
  } else if (variant === "chevron") {
    for (const side of [-1, 1]) {
      parts.push(rod(m.armor_secondary, [side * 0.158, 1.358, 0.112], [side * 0.054, 1.291, 0.171], 0.010, { joint: "chest" }));
    }
  }
  return parts;
}

function cuirass(m) {
  const rows = torsoRings().map(([y, x, z, width, depth, bind]) =>
    [y, x, z + 0.009, width + 0.033, depth + 0.040, bind]);
  rows.at(-1)[0] = 1.469;
  const parts = [loft(m.armor_primary, rows, { sides: 18, shape: tailored, cap: [false, false] })];
  for (const index of [0, rows.length - 2]) {
    const [y, x, z, w, d, bind] = rows[index];
    parts.push(loft(m.armor_secondary,
      [[y, x, z, w + 0.005, d + 0.005, bind], [y + 0.028, x, z, w, d, bind]],
      { sides: 18, shape: tailored, cap: [false, false] }));
  }
  for (const side of [-1, 1]) {
    parts.push(block(m.armor_accent, [side * 0.113, 1.337, 0.161], [0.031, 0.038, 0.024], "chest"));
  }
  return parts;
}

function crocodileGloves(m) {
  return sides.flatMap(side => {
    const joint = `hand_${side}`;
    const rows = handShape(side, false, 4).palm;
    const [y, x, z, w, d] = rows.at(-2);
    return [
      loft(m.armor_primary, rows, { sides: 12, shape: tailored }),
      loft(m.armor_secondary, rows.slice(-2).map(([h, a, b, width, depth, bind]) =>
        [h, a, b, width + 0.008, depth + 0.008, bind]), { sides: 12, cap: [false, false] }),
      block(m.armor_accent, [x, y, z + d], [w, 0.026, 0.017], joint),
    ];
  });
}

function crocodileBoots(m) {
  return sides.flatMap(side => {
    const sole = limbRings("foot", side, false, 0.021).slice(0, 4);
    const shaft = limbRings("shin", side, false, 0.025).slice(1, 4);
    const [y, x, z, w, d] = sole[1];
    return [
      loft(m.armor_primary, [...sole, ...shaft], { sides: 12, shape: tailored, cap: [true, false] }),
      loft(m.armor_secondary, sole.slice(0, 2), { sides: 12, shape: tailored }),
      block(m.armor_accent, [x, y + 0.061, z + d * 0.84], [w * 1.1, 0.023, 0.036], `foot_${side}`),
    ];
  });
}

export const garmentArmorMeshes = Object.fromEntries(Object.entries({
  chest_camisa_liviana: m => chest(m, "short"),
  chest_camisa_normal: m => chest(m, "normal"),
  chest_camisa_astucia: m => chest(m, "astucia"),
  chest_camisa_versatilidad: m => chest(m, "plaid"),
  chest_camisa_pericia: m => chest(m, "chevron"),
  chest_chaqueta_pesada: m => chest(m, "heavy"),
  chest_cocodrilo: cuirass,
  gloves_cocodrilo: crocodileGloves,
  boots_cocodrilo: crocodileBoots,
}).map(([id, build]) => [id, materials => combineSurfaces(build(materials))]));
