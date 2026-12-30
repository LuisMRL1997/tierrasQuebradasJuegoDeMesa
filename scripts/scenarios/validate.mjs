// Valida escenarios sin navegador. Sin argumentos revisa el registro, todos sus mapas y los prefabs.
// Uso: node scripts/scenarios/validate.mjs [mapa.json…]
import { readFile } from 'node:fs/promises';
import { validatePrefabs } from '../../js/scenarios3d/prefabs.mjs';
import { validateRegistry } from '../../js/scenarios3d/registry.mjs';
import { inspectCatalogue, inspectMap } from '../../js/scenarios3d/validator.mjs';

const root = new URL('../../assets/scenarios/', import.meta.url);
const read = file => readFile(new URL(file, root), 'utf8');

async function reportsFor(files) {
  const registry = validateRegistry(JSON.parse(await read('registry.json')));
  const catalogue = await inspectCatalogue(registry, read);
  if (!files.length) {
    validatePrefabs(JSON.parse(await read('prefabs.json')));
    return catalogue;
  }
  const maps = new Map();
  for (const [id, entry] of Object.entries(registry.maps)) maps.set(id, JSON.parse(await read(entry.file)));
  return Promise.all(files.map(async file => {
    try {
      const map = JSON.parse(await readFile(file, 'utf8'));
      return { id: file, issues: inspectMap(map, { maps: new Map([...maps, [map.id, map]]) }) };
    } catch (error) {
      return { id: file, issues: [{ level: 'error', message: error.message }] };
    }
  }));
}

try {
  let errors = 0;
  for (const { id, issues } of await reportsFor(process.argv.slice(2))) {
    const failed = issues.filter(issue => issue.level === 'error').length;
    errors += failed;
    console.log(`${failed ? 'ERROR' : 'OK'} ${id}`);
    for (const issue of issues) console.log(`  ${issue.level === 'error' ? 'error' : 'aviso'}: ${issue.message}`);
  }
  console.log(`${errors} errores.`);
  process.exitCode = errors ? 1 : 0;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
