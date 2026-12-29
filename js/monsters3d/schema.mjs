import { normalizeCharacterConfig } from "../characters3d/schema.mjs";
import { species } from "../creatures3d/catalog.mjs";
import { normalizeCreatureConfig } from "../creatures3d/schema.mjs";
import { bases, finishes, groups, monsterParts, paletteFields, proportions } from "./catalog.mjs";

export const sizeRange = Object.freeze({ min: 0.4, max: 2.2 });
export const proportionRange = Object.freeze({ min: 0.5, max: 1.9 });

const defaultPalette = { primary: "#8A7F72", secondary: "#453F3A", accent: "#D8C9A8", glow: "#FFB45A" };
const fields = new Set(["id", "name", "group", "base", "character", "creature", "hideBody", "size", "width",
  "proportions", "parts", "palette", "finish", "opacity"]);

export function monsterAnatomy(config) {
  return config.base === "creature" ? species[config.creature.species].family : config.base;
}

const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);

function checkNumber(value, { min, max }, message) {
  if (!Number.isFinite(value) || value < min || value > max) throw new TypeError(message);
}

export function normalizeMonsterConfig(input) {
  if (!isObject(input)) throw new TypeError("La ficha debe ser un objeto JSON.");
  for (const key of Object.keys(input)) {
    if (!fields.has(key)) throw new TypeError(`Campo desconocido: ${key}.`);
  }
  const config = {
    group: "humanoid_monster", size: 1, width: 1, parts: [], finish: "organic", opacity: 1, ...input,
  };
  if (typeof config.id !== "string" || config.id.length > 64 || !/^[a-z0-9]+(?:_[a-z0-9]+)*$/.test(config.id)) {
    throw new TypeError("El id debe contener hasta 64 letras minúsculas, números o guiones bajos entre palabras.");
  }
  if (config.name !== undefined && (typeof config.name !== "string" || !config.name.trim() || config.name.trim().length > 80)) {
    throw new TypeError("El nombre debe contener de 1 a 80 caracteres.");
  }
  if (!Object.hasOwn(bases, config.base)) throw new TypeError("La anatomía base no existe en el catálogo.");
  if (!Object.hasOwn(groups, config.group)) throw new TypeError("La familia no existe en el catálogo.");
  if (!Object.hasOwn(finishes, config.finish)) throw new TypeError("El material no existe en el catálogo.");
  checkNumber(config.size, sizeRange, "El tamaño debe ser un número entre 0,4 y 2,2.");
  checkNumber(config.width, proportionRange, "La anchura debe ser un número entre 0,5 y 1,9.");
  checkNumber(config.opacity, { min: 0.2, max: 1 }, "La opacidad debe ser un número entre 0,2 y 1.");
  if (!Array.isArray(config.parts) || config.parts.some(id => !Object.hasOwn(monsterParts, id))) {
    throw new TypeError("Las piezas deben ser una lista de identificadores del catálogo.");
  }
  config.parts = [...new Set(config.parts)];

  if (input.proportions !== undefined) {
    if (config.base !== "humanoid" || !isObject(input.proportions)) {
      throw new TypeError("Solo los humanoides admiten proporciones.");
    }
    for (const [key, value] of Object.entries(input.proportions)) {
      if (!Object.hasOwn(proportions, key)) throw new TypeError(`Proporción desconocida: ${key}.`);
      checkNumber(value, proportionRange, `La proporción ${key} debe estar entre 0,5 y 1,9.`);
    }
  }
  if (input.palette !== undefined && !isObject(input.palette)) throw new TypeError("La paleta debe ser un objeto.");
  const palette = { ...defaultPalette, ...input.palette };
  for (const [key, value] of Object.entries(palette)) {
    if (!Object.hasOwn(paletteFields, key) || typeof value !== "string" || !/^#[0-9a-fA-F]{6}$/.test(value)) {
      throw new TypeError(`Color no válido en la paleta: ${key}.`);
    }
    palette[key] = value.toUpperCase();
  }

  if (config.base === "humanoid") {
    config.character = normalizeCharacterConfig({ body: "humanoid_male", ...input.character, id: config.id });
  } else if (input.character !== undefined) {
    throw new TypeError("Solo los humanoides admiten ficha de personaje.");
  }
  if (config.base === "creature") {
    config.creature = normalizeCreatureConfig({ ...input.creature, id: config.id });
  } else if (input.creature !== undefined) {
    throw new TypeError("Solo las criaturas admiten ficha de criatura.");
  }
  if (input.hideBody !== undefined && typeof input.hideBody !== "boolean") {
    throw new TypeError("hideBody debe ser verdadero o falso.");
  }
  return { ...config, palette, name: config.name?.trim() ?? config.id };
}
