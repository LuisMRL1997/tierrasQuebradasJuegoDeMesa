// Revisión completa de un mapa: formato, referencias, límites, apariciones, combate y conexiones. Puro.
import { combatIssues, withRegion } from './battle-region.mjs';
import { createWalker } from './collision.mjs';
import { validateMap } from './schema.mjs';

const PLACED = ['objects', 'colliders', 'spawns', 'npcs', 'interactions', 'transitions', 'combatZones', 'pois', 'connections'];

// «maps» (id → mapa validado) permite comprobar destinos; «combat» indica que el mapa se usa para combatir.
export function inspectMap(input, { maps, combat = false } = {}) {
  let map;
  try {
    map = validateMap(input);
  } catch (error) {
    return [{ level: 'error', message: error.message }];
  }
  const issues = [];
  const error = message => issues.push({ level: 'error', message });
  const warning = message => issues.push({ level: 'warning', message });
  const { width, depth } = map.size;
  const outside = item => Math.abs(item.x) > width / 2 || Math.abs(item.z) > depth / 2;
  for (const key of PLACED) {
    for (const item of map[key].filter(outside)) error(`${key}.${item.id}: coordenadas fuera del mapa.`);
  }
  const walker = createWalker(map);
  for (const spawn of map.spawns) {
    if (!walker.free(spawn.x, spawn.z)) error(`spawns.${spawn.id}: la aparición está en una posición bloqueada.`);
  }
  for (const door of map.transitions) {
    if (!door.target) {
      if (door.spawn) error(`transitions.${door.id}: indica aparición sin mapa de destino.`);
      continue;
    }
    if (!maps) continue;
    const target = maps.get(door.target);
    if (!target) error(`transitions.${door.id}: el mapa de destino «${door.target}» no existe.`);
    else if (door.spawn && !target.spawns.some(spawn => spawn.id === door.spawn)) {
      error(`transitions.${door.id}: «${door.target}» no tiene la aparición «${door.spawn}».`);
    }
  }
  const regions = [...(map.combat ? [''] : []), ...map.combatRegions.map(region => region.id)];
  if (combat && !map.combat) error('combat: el mapa se registra para combate y no define una región principal.');
  for (const id of regions) {
    for (const message of combatIssues(withRegion(map, id))) {
      // El decorado sólido sobre la región es legítimo al explorar: solo no se dibuja al combatir.
      const report = message.includes('no se dibuja') ? warning : error;
      report(`región ${id || 'principal'}: ${message}`);
    }
  }
  if (map.levels.length > 1 && !map.connections.length) warning('levels: hay varios niveles sin conexiones verticales.');
  return issues;
}

// Coherencia del registro con los mapas que declara. «read» devuelve el texto de un fichero registrado.
export async function inspectCatalogue(registry, read) {
  const maps = new Map();
  const reports = [];
  for (const [id, entry] of Object.entries(registry.maps)) {
    try {
      maps.set(id, validateMap(JSON.parse(await read(entry.file))));
    } catch (error) {
      reports.push({ id, issues: [{ level: 'error', message: `${entry.file}: ${error.message}` }] });
    }
  }
  const references = Object.values(registry.campaigns).flatMap(campaign => Object.values(campaign.encounters ?? {}));
  for (const [id, map] of maps) {
    const entry = registry.maps[id];
    const issues = inspectMap(map, { maps, combat: entry.modes.includes('combat') });
    if (map.id !== id) issues.push({ level: 'error', message: `id «${map.id}» distinto del registrado.` });
    for (const variant of [entry.variant, ...references.filter(item => item.scenario === id).map(item => item.variant)]) {
      if (variant && !map.combat?.variants?.[variant]) {
        issues.push({ level: 'error', message: `el registro pide la variante inexistente «${variant}».` });
      }
    }
    reports.push({ id, issues });
  }
  return reports;
}
