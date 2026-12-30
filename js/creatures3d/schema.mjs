import { builds, partAsset, parts, patterns, species } from "./catalog.mjs";

export const sizeRange = Object.freeze({ min: 0.6, max: 1.8 });

const colors = Object.freeze({
  coatColor: "#817B73",
  secondaryColor: "#4B4644",
  eyeColor: "#DFB34E",
  elementalColor: "#65C8FF",
});
const defaults = {
  size: 1,
  build: "standard",
  pattern: "solid",
  ...colors,
  ...Object.fromEntries(Object.keys(parts).map(category => [category, "none"])),
};
const fields = new Set(["id", "name", "species", "headCount", ...Object.keys(defaults)]);

function checkOption(value, catalog, message, optional = false) {
  if (typeof value !== "string" || !(Object.hasOwn(catalog, value) || (optional && value === "none"))) {
    throw new TypeError(message);
  }
}

export function normalizeCreatureConfig(input) {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("La ficha debe ser un objeto JSON.");
  }
  for (const key of Object.keys(input)) {
    if (!fields.has(key)) throw new TypeError(`Campo desconocido: ${key}.`);
  }
  const config = { ...defaults, ...input };
  if (typeof config.id !== "string" || config.id.length > 64 || !/^[a-z0-9]+(?:_[a-z0-9]+)*$/.test(config.id)) {
    throw new TypeError("El id debe contener hasta 64 letras minúsculas, números o guiones bajos entre palabras.");
  }
  if (config.name !== undefined && (typeof config.name !== "string" || !config.name.trim() || config.name.trim().length > 80)) {
    throw new TypeError("El nombre debe contener de 1 a 80 caracteres.");
  }
  checkOption(config.species, species, "La especie no existe en el catálogo.");
  const { family, defaultHeadCount } = species[config.species];
  if (family === "hydra") {
    if (!Object.hasOwn(input, "headCount")) config.headCount = defaultHeadCount;
    if (!Number.isInteger(config.headCount) || config.headCount < 1 || config.headCount > 5) {
      throw new TypeError("El número de cabezas (headCount) debe ser un entero entre 1 y 5.");
    }
  } else if (Object.hasOwn(input, "headCount")) {
    throw new TypeError("Solo las hidras admiten headCount.");
  }
  if (!Number.isFinite(config.size) || config.size < sizeRange.min || config.size > sizeRange.max) {
    throw new TypeError("El tamaño debe ser un número entre 0,6 y 1,8.");
  }
  checkOption(config.build, builds, "La complexión no existe en el catálogo.");
  checkOption(config.pattern, patterns, "El patrón no existe en el catálogo.");
  for (const [category, catalog] of Object.entries(parts)) {
    checkOption(config[category], catalog, `Componente no válido en ${category}.`, true);
    if (config[category] !== "none" && !partAsset(catalog[config[category]], family)) {
      throw new TypeError(`Componente incompatible con la familia en ${category}.`);
    }
  }
  for (const field of Object.keys(colors)) {
    if (typeof config[field] !== "string" || !/^#[0-9a-fA-F]{6}$/.test(config[field])) {
      throw new TypeError(`El color de ${field} debe usar el formato #RRGGBB.`);
    }
    config[field] = config[field].toUpperCase();
  }
  return { ...config, name: config.name?.trim() ?? config.id };
}
