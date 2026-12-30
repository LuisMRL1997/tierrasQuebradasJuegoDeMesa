import { builds, components } from "./catalog.mjs";
import { armorSlots, materialFinishes, offhands, weapons } from "./equipment-catalog.mjs";

export const appearanceDefaults = Object.freeze({
  build: "standard",
  skinColor: "#C79470",
  eyeColor: "#5B7658",
  hair: "none",
  hairColor: "#382820",
  beard: "none",
  beardColor: "#382820",
  shirt: "none",
  shirtColor: "#594536",
  pants: "none",
  pantsColor: "#3D4345",
  boots: "none",
  bootsColor: "#48362C",
  gloves: "none",
  glovesColor: "#533C2F",
  belt: "none",
  beltColor: "#48362C",
  cape: "none",
  capeColor: "#41534E",
  weapon: "none",
  weaponPrimaryColor: "#8B959E",
  weaponAccentColor: "#D99438",
  weaponFinish: "metallic",
  offhand: "none",
  offhandPrimaryColor: "#6E7A85",
  offhandAccentColor: "#4FB0C6",
  offhandFinish: "metallic",
  ...Object.fromEntries(Object.keys(armorSlots).map(slot => [slot, "none"])),
  armorPrimaryColor: "#5A646E",
  armorSecondaryColor: "#3C4248",
  armorAccentColor: "#C98E3E",
  armorFinish: "satin",
  // Repite el arma en la mano izquierda.
  dualWield: false,
});

const fields = ["id", "name", "body", ...Object.keys(appearanceDefaults)];
const pieceGroups = { ...components, weapon: weapons, offhand: offhands, ...armorSlots };
const colorFields = fields.filter(key => key.endsWith("Color"));
const finishFields = fields.filter(key => key.endsWith("Finish"));
const idPattern = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;
const colorPattern = /^#[0-9a-fA-F]{6}$/;

export function normalizeCharacterConfig(input) {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("La ficha debe ser un objeto JSON.");
  }
  for (const key of Object.keys(input)) {
    if (!fields.includes(key)) {
      throw new TypeError(`Campo desconocido: ${key}.`);
    }
  }
  const value = { ...appearanceDefaults, ...input };
  if (input.beardColor === undefined) value.beardColor = value.hairColor;
  if (typeof value.id !== "string" || !idPattern.test(value.id) || value.id.length > 64) {
    throw new TypeError("El id debe contener hasta 64 letras minúsculas, números o guiones bajos entre palabras.");
  }
  if (value.name !== undefined && (typeof value.name !== "string" || !value.name.trim() || value.name.trim().length > 80)) {
    throw new TypeError("El nombre debe contener de 1 a 80 caracteres.");
  }
  if (typeof value.body !== "string" || !Object.hasOwn(components.body, value.body)) {
    throw new TypeError("El cuerpo no existe en el catálogo.");
  }
  if (typeof value.build !== "string" || !Object.hasOwn(builds, value.build)) {
    throw new TypeError("La complexión no existe en el catálogo.");
  }
  for (const [field, group] of Object.entries(pieceGroups)) {
    if (typeof value[field] !== "string" || (value[field] !== "none" && !Object.hasOwn(group, value[field]))) {
      throw new TypeError(`Componente no válido en ${field}.`);
    }
  }
  if (typeof value.dualWield !== "boolean") {
    throw new TypeError("dualWield debe ser verdadero o falso.");
  }
  for (const field of finishFields) {
    if (typeof value[field] !== "string" || !Object.hasOwn(materialFinishes, value[field])) {
      throw new TypeError(`Acabado no válido en ${field}.`);
    }
  }
  for (const field of colorFields) {
    if (typeof value[field] !== "string" || !colorPattern.test(value[field])) {
      throw new TypeError(`El color de ${field} debe usar el formato #RRGGBB.`);
    }
    value[field] = value[field].toUpperCase();
  }
  return { ...value, name: value.name?.trim() ?? value.id };
}
