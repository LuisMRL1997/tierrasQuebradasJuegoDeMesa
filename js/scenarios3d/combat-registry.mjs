// Registro JSON de escenarios de combate y de qué encuentro de cada campaña usa cada uno.
import { parseMap } from './schema.mjs';

const ID = /^[a-z0-9]+(?:[_-][a-z0-9]+)*$/;
const FILE = /^combat\/[a-z0-9_-]+\.json$/;

export function validateRegistry(input) {
  if (input?.version !== 1) throw new Error('registro.version: debe ser 1.');
  const { scenarios = {}, campaigns = {} } = input;
  for (const [id, entry] of Object.entries(scenarios)) {
    if (!ID.test(id) || typeof entry.label !== 'string' || !FILE.test(entry.file)) {
      throw new Error(`registro.scenarios.${id}: necesita label y file (combat/nombre.json).`);
    }
  }
  for (const [campaign, { encounters = {} }] of Object.entries(campaigns)) {
    for (const [stage, reference] of Object.entries(encounters)) {
      if (!Object.hasOwn(scenarios, reference.scenario)) {
        throw new Error(`registro.campaigns.${campaign}.${stage}: escenario «${reference.scenario}» no registrado.`);
      }
    }
  }
  return { version: 1, scenarios, campaigns };
}

async function read(path, fetcher) {
  const response = await fetcher(new URL(`../../assets/scenarios/${path}`, import.meta.url));
  if (!response.ok) throw new Error(`No se pudo leer ${path} (${response.status}).`);
  return response.text();
}

export const loadRegistry = async (fetcher = fetch) =>
  validateRegistry(JSON.parse(await read('combat-registry.json', fetcher)));

export const loadCombatMap = async (registry, id, fetcher = fetch) => {
  if (!Object.hasOwn(registry.scenarios, id)) throw new Error(`Escenario «${id}» no registrado.`);
  return parseMap(await read(registry.scenarios[id].file, fetcher));
};

// «auto» sigue a la campaña, «generic» es el tablero liso y el resto nombra un escenario registrado.
export function resolveScenario(registry, choice, stage, campaign = 'cazal') {
  if (choice === 'generic') return null;
  if (choice !== 'auto') return { scenario: choice };
  return registry.campaigns[campaign]?.encounters?.[String(stage)] ?? null;
}
