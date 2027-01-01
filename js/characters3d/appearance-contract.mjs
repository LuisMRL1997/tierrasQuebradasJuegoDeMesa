import { ARM } from "../data/armor.mjs";
import { resolveClassTheme } from "../data/class-themes.mjs";
import { WEAPON_FAMILY, WEAPON_VISUALS } from "../data/weapons.mjs";
import { OFFHAND } from "../data/offhands.mjs";
import { builds, components } from "./catalog.mjs";
import { armorSets, isOffhandCompatible, offhands, weapons } from "./equipment-catalog.mjs";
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
const armorTiers = {
  "Chaleco estándar": "ligero",
  "Traje de placas industriales": "pesado",
  "Abrigo ultraligero": "ligero",
  "Chaleco reforzado": "ligero",
  "Gabardina de canalización": "ligero",
  "Traje de operador": "intermedio",
  "Chaleco de asalto": "intermedio",
  "Abrigo de exploración": "ligero",
  "Traje de aislamiento": "intermedio",
  "Chaqueta de puntería": "ligero",
};

export function defaultAppearanceForClass(cls) {
  const presetId = Object.hasOwn(heroPresets, cls) ? heroPresets[cls] : "exploradora_alba";
  const preset = characterPresets[presetId];
  const accent = resolveClassTheme(cls).accent.toUpperCase();
  return {
    version: APPEARANCE_SCHEMA_VERSION,
    ...Object.fromEntries(fields.map(field => [field, preset[field]])),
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
  const weaponIndex = WEAPON_VISUALS[family] ?? family;
  const weapon = Object.hasOwn(weaponIds, weaponIndex) ? weaponIds[weaponIndex] : "none";
  const offhandKey = hero?.offhand;
  const offhandFamily =
    typeof offhandKey === "string" &&
    Object.hasOwn(OFFHAND, offhandKey)
      ? (OFFHAND[offhandKey].visual ?? offhandKey.replace(/\d+$/, ""))
      : "none";
  const auxiliary = Object.hasOwn(offhandIds, offhandFamily)
    ? offhandIds[offhandFamily]
    : "none";
  const armorName = ARM[hero?.gear?.armor]?.name?.split(" Mk ")[0];
  const armorTier = Object.hasOwn(armorTiers, armorName) ? armorTiers[armorName] : "none";
  const { id, label, ...armor } = armorSets[armorTier];
  const heroName = String(name ?? hero?.name ?? "").trim().slice(0, 80).trim();
  const heroId = typeof hero?.id === "string" && hero.id.length <= 64 &&
    /^[a-z0-9]+(?:_[a-z0-9]+)*$/.test(hero.id) ? hero.id : "heroe";
  return normalizeCharacterConfig({
    ...cosmetics,
    ...armor,
    id: heroId,
    name: heroName || "Héroe",
    armorAccentColor: resolveClassTheme(cls).accent,
    weapon,
    offhand: isOffhandCompatible(weapon, auxiliary) ? auxiliary : "none",
  });
}
