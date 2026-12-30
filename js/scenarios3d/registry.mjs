// Registro declarativo de escenarios: qué mapas existen, cómo se agrupan y dónde los usa cada campaña.
import { withVariant } from './battle-region.mjs';
import { parseMap, validateAmbience } from './schema.mjs';

export const MODES = Object.freeze(['exploration', 'combat']);

const ID = /^[a-z0-9]+(?:[_-][a-z0-9]+)*$/;
const FILE = /^(?:[a-z0-9_-]+\/)?[a-z0-9_-]+\.json$/;
const SECTIONS = ['version', 'categories', 'ambiences', 'maps', 'campaigns'];

const fail = (path, message) => { throw new Error(`registro.${path}: ${message}`); };
const label = (value, path) => {
  if (typeof value !== 'string' || !value.trim() || value.length > 60) fail(path, 'necesita «label».');
};

function entries(section, name) {
  if (section === null || typeof section !== 'object' || Array.isArray(section)) fail(name, 'se esperaba un objeto.');
  const list = Object.entries(section);
  for (const [id] of list) if (!ID.test(id)) fail(`${name}.${id}`, 'identificador no válido.');
  return list;
}

export function validateRegistry(input) {
  if (input?.version !== 1) fail('version', 'debe ser 1.');
  for (const key of Object.keys(input)) if (!SECTIONS.includes(key)) fail(key, 'sección desconocida.');
  const { categories = {}, ambiences = {}, maps = {}, campaigns = {} } = input;
  for (const [id, name] of entries(categories, 'categories')) label(name, `categories.${id}`);
  for (const [id, { label: name, ...ambience }] of entries(ambiences, 'ambiences')) {
    label(name, `ambiences.${id}`);
    validateAmbience(ambience, `registro.ambiences.${id}`);
  }
  const ambienceExists = (value, path) => {
    if (value !== undefined && !Object.hasOwn(ambiences, value)) fail(path, `ambientación «${value}» no registrada.`);
  };
  for (const [id, entry] of entries(maps, 'maps')) {
    label(entry.label, `maps.${id}`);
    if (!FILE.test(entry.file)) fail(`maps.${id}`, 'file debe ser nombre.json o carpeta/nombre.json.');
    if (!Object.hasOwn(categories, entry.category)) fail(`maps.${id}`, `categoría «${entry.category}» no registrada.`);
    if (!Array.isArray(entry.modes) || !entry.modes.length || !entry.modes.every(mode => MODES.includes(mode))) {
      fail(`maps.${id}`, `modes: ${MODES.join(' o ')}.`);
    }
    ambienceExists(entry.ambience, `maps.${id}`);
  }
  const registered = (id, path, mode) => {
    if (!Object.hasOwn(maps, id)) fail(path, `escenario «${id}» no registrado.`);
    if (!maps[id].modes.includes(mode)) fail(path, `«${id}» no admite el modo ${mode}.`);
  };
  for (const [id, campaign] of entries(campaigns, 'campaigns')) {
    if (campaign.start !== undefined) registered(campaign.start, `campaigns.${id}.start`, 'exploration');
    for (const [stage, reference] of Object.entries(campaign.encounters ?? {})) {
      registered(reference.scenario, `campaigns.${id}.${stage}`, 'combat');
      ambienceExists(reference.ambience, `campaigns.${id}.${stage}`);
    }
  }
  return { version: 1, categories, ambiences, maps, campaigns };
}

export const mapsFor = (registry, mode) =>
  Object.entries(registry.maps).filter(([, entry]) => entry.modes.includes(mode));

async function read(path, fetcher) {
  const response = await fetcher(new URL(`../../assets/scenarios/${path}`, import.meta.url));
  if (!response.ok) throw new Error(`No se pudo leer ${path} (${response.status}).`);
  return response.text();
}

export const loadRegistry = async (fetcher = fetch) =>
  validateRegistry(JSON.parse(await read('registry.json', fetcher)));

export async function loadScenario(registry, id, fetcher = fetch) {
  if (!Object.hasOwn(registry.maps, id)) throw new Error(`El escenario «${id}» no está disponible: no está registrado.`);
  return parseMap(await read(registry.maps[id].file, fetcher));
}

export async function loadMap(id, fetcher = fetch) {
  const registry = await loadRegistry(fetcher);
  return dressMap(registry, await loadScenario(registry, id, fetcher), { scenario: id });
}

// Variante y ambientación que pide la referencia o, en su defecto, la entrada del mapa.
export function dressMap(registry, map, { scenario, variant, ambience }) {
  const entry = registry.maps[scenario] ?? {};
  const varied = withVariant(map, variant ?? entry.variant);
  const extra = registry.ambiences[ambience ?? entry.ambience];
  if (!extra) return varied;
  return {
    ...varied,
    lighting: { ...varied.lighting, ...extra.lighting },
    atmosphere: { ...varied.atmosphere, ...extra.atmosphere }
  };
}

// «auto» sigue a la campaña, «generic» es el tablero liso y el resto nombra un escenario registrado.
export function resolveScenario(registry, choice, stage, campaign = 'cazal') {
  if (choice === 'generic') return null;
  if (choice !== 'auto') {
    // «mapa@región» combate sobre una de las regiones alternativas del escenario.
    const [scenario, region] = choice.split('@');
    return { scenario, ...(region && { region }) };
  }
  return registry.campaigns[campaign]?.encounters?.[String(stage)] ?? null;
}
