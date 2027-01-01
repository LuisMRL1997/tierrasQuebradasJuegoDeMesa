import { spawnSync } from 'node:child_process';
import { closeSync, mkdirSync, mkdtempSync, openSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { repositoryFiles, changedFiles } from '../dev/repository-files.mjs';
import { buildGraph, isTest } from '../dev/module-graph.mjs';
import { findRoutes } from '../dev/module-routes.mjs';
import { selectTests } from './test-selection.mjs';
import { summarizeTap, tapTimings } from './test-report.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const usage = 'Uso: node scripts/ci/test-changed.mjs [--base <ref>] [--dry-run] [--all]';
function options(args) {
  const result = { base: 'origin/develop', dryRun: false, all: false };
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--base' && args[index + 1] && !args[index + 1].startsWith('-')) result.base = args[++index];
    else if (arg === '--dry-run') result.dryRun = true;
    else if (arg === '--all') result.all = true;
    else if (arg === '--help' || arg === '-h') result.help = true;
    else throw new Error('Opción desconocida o incompleta: ' + arg + '\n' + usage);
  }
  return result;
}

function runTests(files, full) {
  mkdirSync(join(root, '.devtools'), { recursive: true });
  const dir = mkdtempSync(join(root, '.devtools', 'tests-'));
  const log = join(dir, 'tap.log');
  const fd = openSync(log, 'w');
  const start = Date.now();
  let result;
  try {
    const args = full ? ['tests/unit/*.test.mjs', 'tests/integration/*.test.mjs'] : files;
    console.log('Ejecutando… diagnóstico completo: ' + relative(root, log));
    result = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...args], {
      cwd: root,
      stdio: ['inherit', fd, fd]
    });
  } finally {
    closeSync(fd);
  }
  const output = readFileSync(log, 'utf8');
  const { counts, failures, totalFailures } = summarizeTap(output);
  console.log('\nResultado de Node (' + ((Date.now() - start) / 1000).toFixed(1) + ' s):');
  console.log(Object.entries(counts).map(([key, value]) => key + ': ' + value).join(' | ') || 'Sin resumen TAP.');
  for (const section of failures) console.log('\n' + section.join('\n'));
  if (totalFailures > failures.length) console.log('… ' + (totalFailures - failures.length) + ' entradas fallidas más en el log.');
  if (result.error || result.signal || result.status !== 0) {
    if (!failures.length) console.error(output.split(/\r?\n/).slice(-20).join('\n'));
    if (result.error) console.error(result.error.message);
    if (result.signal) console.error('Proceso terminado por ' + result.signal);
    process.exitCode = result.status || 1;
  }
  if (result.status === 0 && !(counts.tests > 0)) {
    console.error('Node terminó sin un recuento válido de pruebas; revisar el log.');
    process.exitCode = 1;
  }
  const slowest = tapTimings(output).sort((a, b) => b.ms - a.ms).slice(0, 5);
  if (slowest.length) {
    console.log('Pruebas más lentas:');
    for (const item of slowest) console.log('  ' + (item.ms / 1000).toFixed(2) + ' s — ' + item.name);
  }
  console.log('Log completo: ' + relative(root, log));
}

function main() {
  const config = options(process.argv.slice(2));
  if (config.help) {
    console.log(usage);
    return;
  }
  const paths = repositoryFiles(root);
  const allTests = paths.filter(isTest);
  if (!allTests.length) throw new Error('No se encontraron pruebas unitarias/de integración.');
  let plan = { full: true, tests: allTests, reasons: ['Suite completa solicitada.'], browser: [] };
  if (!config.all) {
    try {
      const { base, changes } = changedFiles(root, config.base);
      console.log('Base común: ' + base.slice(0, 12) + ' (' + config.base + '); cambios: ' + changes.length);
      const graph = buildGraph(root, paths);
      plan = selectTests(graph, changes, path => findRoutes(root, path, graph.tests));
    } catch (error) {
      plan.reasons = ['No se pudo determinar una selección fiable: ' + error.message.split('\n')[0]];
    }
  }
  // Evitar el límite de longitud de línea de comandos en Windows.
  if (!plan.full && plan.tests.join(' ').length > 16000) {
    plan = { ...plan, full: true, tests: allTests, reasons: [...plan.reasons, 'Selección demasiado larga para una sola invocación portátil.'] };
  }
  for (const reason of plan.reasons.slice(0, 12)) console.log('  ' + reason);
  if (plan.reasons.length > 12) console.log('  … ' + (plan.reasons.length - 12) + ' motivos más.');
  console.log((plan.full ? 'Suite completa' : 'Selección local') + ': ' + plan.tests.length + '/' + allTests.length + ' archivos de prueba.');
  const limit = config.dryRun ? Infinity : 15;
  if (!plan.full || config.dryRun) {
    for (const path of plan.tests.slice(0, limit)) console.log('  ' + path);
    if (plan.tests.length > limit) console.log('  … usar --dry-run para ver todos.');
  }
  if (plan.browser.length) console.log('E2E asociados (no ejecutados): ' + plan.browser.join(', '));
  console.log('No sustituye la CI completa: faltan los E2E y la comprobación de límites; consultar docs/testing.md.');
  if (config.dryRun) return;
  if (!plan.tests.length) {
    console.log('Sin pruebas de módulos seleccionadas. No se ejecutó Node.');
    return;
  }
  runTests(plan.tests, plan.full);
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
