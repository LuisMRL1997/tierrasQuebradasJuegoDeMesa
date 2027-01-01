import { resolve, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { repositoryFiles } from './repository-files.mjs';
import { affectedTests, buildGraph } from './module-graph.mjs';
import { findRoutes } from './module-routes.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const args = process.argv.slice(2);
const usage = 'Uso: node scripts/dev/inspect-module.mjs <ruta> [--all] [--json]';

try {
  if (args.includes('--help') || args.includes('-h')) {
    console.log(usage);
  } else {
    const paths = args.filter(arg => !arg.startsWith('--'));
    if (paths.length !== 1 || args.some(arg => arg.startsWith('--') && !['--all', '--json'].includes(arg))) {
      throw new Error(usage);
    }
    const path = relative(root, resolve(root, paths[0])).split(sep).join('/');
    if (path === '..' || path.startsWith('../') || isAbsolute(path)) throw new Error('Ruta fuera del repositorio.');
    const graph = buildGraph(root, repositoryFiles(root));
    if (!graph.files.has(path)) throw new Error('Ruta no encontrada entre los archivos del repositorio: ' + path);
    const routes = findRoutes(root, path, graph.tests);
    const result = {
      path,
      references: graph.imports.get(path) ?? [],
      consumers: graph.consumers.get(path) ?? [],
      tests: affectedTests(graph, [path]),
      mappedTests: [...new Set(routes.flatMap(route => route.tests))].sort(),
      routes
    };
    if (args.includes('--json')) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log(path);
      const limit = args.includes('--all') ? Infinity : 20;
      function list(label, values) {
        console.log('\n' + label + ' (' + values.length + '):');
        for (const value of values.slice(0, limit)) console.log('  ' + value);
        if (values.length > limit) console.log('  … ' + (values.length - limit) + ' más; usar --all.');
      }
      list('Referencias literales (incluye imports)', result.references);
      list('Consumidores directos', result.consumers);
      list('Pruebas por dependencias transitivas', result.tests);
      list('Pruebas según mapa', result.mappedTests);
      list('Consultar', [...new Set(routes.map(route => route.guide + ' — ' + route.title))]);
      list('Recorridos de navegador asociados', [...new Set(routes.flatMap(route => route.browser))]);
      console.log('\nAnálisis estático orientativo; no descubre todas las dependencias dinámicas.');
      if (!routes.length) console.log('Ver docs/agents/index.md.');
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
