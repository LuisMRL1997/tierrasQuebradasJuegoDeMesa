import { affectedTests, isModule, isTest } from '../dev/module-graph.mjs';

const documentation = path => /\.md$/i.test(path) && (path.startsWith('docs/') || !path.includes('/'));
const safeSource = path => isModule(path) && /^(?:js|server|tests\/helpers|scripts\/dev|scripts\/ci)\//.test(path);
const shared = path => /^(?:js\/(?:data|engine)\/|js\/(?:game|main)\.mjs$|tests\/helpers\/|server\/|scripts\/ci\/)/.test(path);

export function selectTests(graph, changes, routesFor = () => []) {
  const selected = new Set();
  const reasons = [];
  const browser = new Set();
  let full = false;
  function fallBack(reason) {
    full = true;
    reasons.push(reason);
  }

  for (const { path, status } of changes) {
    if (!['A', 'M'].includes(status) || !graph.files.has(path)) {
      fallBack(path + ': eliminado, renombrado, tipo cambiado o no disponible.');
      continue;
    }
    if (documentation(path)) {
      if (path.startsWith('docs/agents/')) {
        for (const test of graph.tests.filter(test => test === 'tests/unit/devtools.test.mjs')) selected.add(test);
      }
      continue;
    }
    const routes = routesFor(path);
    for (const route of routes) {
      for (const test of route.tests) selected.add(test);
      for (const test of route.browser) browser.add(test);
    }
    if (isTest(path)) {
      for (const test of affectedTests(graph, [path])) selected.add(test);
      continue;
    }
    if (shared(path) || !safeSource(path)) {
      fallBack(path + ': cambio transversal o fuera del análisis estático.');
      continue;
    }
    const affected = affectedTests(graph, [path]);
    for (const test of affected) selected.add(test);
    if (!affected.length && !routes.some(route => route.tests.length)) {
      fallBack(path + ': no se encontró una prueba vinculada.');
    } else {
      reasons.push(path + ': ' + affected.length + ' pruebas por dependencias; se añade el mapa de módulos.');
    }
  }
  return {
    full, tests: full ? graph.tests : [...selected].sort(), reasons,
    browser: [...browser].sort()
  };
}
