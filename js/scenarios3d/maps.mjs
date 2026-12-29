// Carga bajo demanda: solo se pide el mapa al que se entra.
import { parseMap } from './schema.mjs';

export const BUILTIN_MAPS = Object.freeze({
  'albrecht-office': 'Oficina de Albrecht',
  'cazal-streets': 'Calles de Cazal'
});

export async function loadMap(id, fetcher = fetch) {
  if (!Object.hasOwn(BUILTIN_MAPS, id)) throw new Error(`El mapa «${id}» no está disponible.`);
  const response = await fetcher(new URL(`../../assets/scenarios/${id}.json`, import.meta.url));
  if (!response.ok) throw new Error(`No se pudo leer el mapa (${response.status}).`);
  return parseMap(await response.text());
}
