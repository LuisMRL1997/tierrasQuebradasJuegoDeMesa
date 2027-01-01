import { ARM, BASE_ARM, CROCODILE_CUIRASS_ID } from "../data/armor.mjs";
import { resolveClassTheme } from "../data/class-themes.mjs";
import { WEAPON_FAMILY } from "../data/weapons.mjs";
import { OFFHAND } from "../data/offhands.mjs";
import { builds, components } from "./catalog.mjs";
import { isOffhandCompatible, offhands, weapons } from "./equipment-catalog.mjs";
import { characterPresets } from "./presets.mjs";
import { normalizeCharacterConfig } from "./schema.mjs";

export const APPEARANCE_SCHEMA_VERSION = 1;

const heroPresets = {
  aruspice: "exploradora_alba",
  conjurador: "guardia_norte",
  evocador: "exploradora_alba",
  arcanista: "guardia_norte",
  barbaro: "herrero_cazal",
  encantador: "exploradora_alba",
  mistico: "guardia_norte",
};

const choices = {
  body: Object.keys(components.body),
  build: Object.keys(builds),
  ...Object.fromEntries(Object.entries(components)
    .filter(([slot]) => slot !== "body")
    .map(([slot, entries]) => [slot, ["none", ...Object.keys(entries)]])),
};
const skinPalette = ["#F2CBB2", "#C79470", "#A76F53", "#795039", "#4F3429"];
const hairPalette = ["#211B1A", "#382820", "#793D29", "#B38354", "#D8BC91", "#AAA5A3"];
const clothPalette = ["#493746", "#594536", "#485B44", "#527B75", "#434F5B", "#80524C", "#B49C77"];
const leatherPalette = ["#332B2C", "#48362C", "#6D4D35", "#806750"];
const palettes = {
  skinColor: skinPalette,
  eyeColor: ["#594032", "#5B7658", "#698486", "#BA8F56", "#60646D"],
  hairColor: hairPalette,
  beardColor: hairPalette,
  shirtColor: clothPalette,
  pantsColor: clothPalette,
  bootsColor: leatherPalette,
  glovesColor: leatherPalette,
  beltColor: leatherPalette,
  capeColor: clothPalette,
};

const fields = Object.keys(choices).concat(Object.keys(palettes));
const colorPattern = /^#[0-9a-fA-F]{6}$/;
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const validField = (field, value) => typeof value === "string" &&
  (Object.hasOwn(choices, field) ? choices[field].includes(value) : colorPattern.test(value));

const weaponIds = Object.fromEntries(Object.values(weapons).map(item => [item.catalogIndex, item.id]));
const offhandIds = Object.fromEntries(Object.values(offhands).map(item => [item.catalogKey, item.id]));
const chestStyles = [
  "none", "chest_camisa_normal", "chest_chaqueta_pesada", "chest_camisa_liviana",
  "chest_camisa_normal", "chest_camisa_astucia", "chest_camisa_pericia",
  "chest_chaqueta_pesada", "chest_camisa_versatilidad", "chest_camisa_astucia", "chest_camisa_pericia",
];

function chestPiece(id) {
  if (id === CROCODILE_CUIRASS_ID) return "chest_cocodrilo";
  const family = ARM[id]?.name.split(" Mk ")[0];
  return chestStyles[BASE_ARM.findIndex(armor => armor.name === family)] ?? "none";
}

export function defaultAppearanceForClass(cls) {
  const presetId = Object.hasOwn(heroPresets, cls) ? heroPresets[cls] : "exploradora_alba";
  const preset = characterPresets[presetId];
  const accent = resolveClassTheme(cls).accent.toUpperCase();
  return {
    version: APPEARANCE_SCHEMA_VERSION,
    ...Object.fromEntries(fields.map(field => [field, preset[field]])),
    pants: "long",
    boots: "shoes",
    gloves: "none",
    belt: "none",
    cape: "none",
    shirtColor: accent,
    capeColor: accent,
  };
}

export function isValidAppearance(value) {
  return value === undefined || (isRecord(value) &&
    Object.hasOwn(value, "version") && value.version === APPEARANCE_SCHEMA_VERSION &&
    Object.keys(value).length === fields.length + 1 + Number(Object.hasOwn(value, "modelVariant")) &&
    (!Object.hasOwn(value, "modelVariant") || ["refined", "original"].includes(value.modelVariant)) &&
    fields.every(field => Object.hasOwn(value, field) && validField(field, value[field])));
}

export function sanitizeAppearance(raw, cls) {
  const appearance = defaultAppearanceForClass(cls);
  if (!isRecord(raw) || (Object.hasOwn(raw, "version") && raw.version !== APPEARANCE_SCHEMA_VERSION)) {
    return appearance;
  }
  for (const field of fields) {
    if (!Object.hasOwn(raw, field) || !validField(field, raw[field])) continue;
    appearance[field] = Object.hasOwn(palettes, field) ? raw[field].toUpperCase() : raw[field];
  }
  if (!validField("beardColor", raw.beardColor) && validField("hairColor", raw.hairColor)) {
    appearance.beardColor = appearance.hairColor;
  }
  return appearance;
}

export function randomizeAppearance(rng = Math.random) {
  return {
    version: APPEARANCE_SCHEMA_VERSION,
    ...Object.fromEntries(Object.entries({ ...choices, ...palettes })
      .map(([field, options]) => [field, options[Math.floor(rng() * options.length)]])),
  };
}

export function mergeAppearanceWithGear(appearance, hero, name) {
  const cls = hero?.cls;
  const { version, ...cosmetics } = sanitizeAppearance(appearance, cls);
  const family = WEAPON_FAMILY[hero?.weapon];
  const weapon = Object.hasOwn(weaponIds, family) ? weaponIds[family] : "none";
  const offhandKey = hero?.offhand;
  const offhandFamily =
    typeof offhandKey === "string" &&
    Object.hasOwn(OFFHAND, offhandKey)
      ? offhandKey.replace(/\d+$/, "")
      : "none";
  const auxiliary = Object.hasOwn(offhandIds, offhandFamily)
    ? offhandIds[offhandFamily]
    : "none";
  const gear = hero?.gear;
  const heroName = String(name ?? hero?.name ?? "").trim().slice(0, 80).trim();
  const heroId = typeof hero?.id === "string" && hero.id.length <= 64 &&
    /^[a-z0-9]+(?:_[a-z0-9]+)*$/.test(hero.id) ? hero.id : "heroe";
  return normalizeCharacterConfig({
    ...cosmetics,
    armorChest: chestPiece(gear?.armor),
    armorGloves: gear?.gloves === "crocodileGloves" ? "gloves_cocodrilo" : "none",
    armorBoots: gear?.boots === "crocodileBoots" ? "boots_cocodrilo" : "none",
    id: heroId,
    name: heroName || "Héroe",
    armorAccentColor: resolveClassTheme(cls).accent,
    weapon,
    offhand: isOffhandCompatible(weapon, auxiliary) ? auxiliary : "none",
  });
}
