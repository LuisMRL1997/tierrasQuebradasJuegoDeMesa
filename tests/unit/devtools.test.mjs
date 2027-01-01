import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { repositoryFiles, changedFiles } from '../../scripts/dev/repository-files.mjs';
import { buildGraph, affectedTests, staticReferences } from '../../scripts/dev/module-graph.mjs';
import { findRoutes } from '../../scripts/dev/module-routes.mjs';
import { selectTests } from '../../scripts/ci/test-selection.mjs';
import { summarizeTap } from '../../scripts/ci/test-report.mjs';

const projectRoot = fileURLToPath(new URL('../..', import.meta.url));

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'tq-devtools-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

function write(root, path, source) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, source);
}

function git(root, ...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function initialize(root) {
  git(root, 'init', '-q');
  git(root, 'add', '.');
  // Se crean objetos únicamente en el repositorio temporal de la prueba.
  const tree = git(root, 'write-tree');
  const commit = git(root, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid',
    'commit-tree', tree, '-m', 'Fixture');
  git(root, 'update-ref', 'HEAD', commit);
  return commit;
}

test('reconoce rutas literales de imports, exports, require, URL y dinámicos literales', () => {
  const files = new Set(['js/a.mjs', 'js/b.mjs', 'js/c.js', 'js/d.cjs', 'js/e.json']);
  const source = `import './a.mjs';
export { b } from
  "./b.mjs";
const dynamic = import('./c.js?version=1');
const common = require('./d');
const file = new URL('./e.json', import.meta.url);
import(variable);`;
  assert.deepEqual(staticReferences('js/main.mjs', source, files), [...files]);
});

test('rastrea consumidores transitivos, pruebas directas y ciclos sin duplicar', t => {
  const root = fixture(t);
  const files = {
    'js/ui/a.mjs': "import './b.mjs';",
    'js/ui/b.mjs': "export * from './a.mjs';",
    'tests/unit/one.test.mjs': "import '../../js/ui/a.mjs';",
    'tests/integration/two.test.mjs': "import '../unit/one.test.mjs';",
    'tests/unit/other.test.mjs': ''
  };
  for (const [path, content] of Object.entries(files)) write(root, path, content);
  const graph = buildGraph(root, Object.keys(files));
  const tests = ['tests/integration/two.test.mjs', 'tests/unit/one.test.mjs'];
  assert.deepEqual(affectedTests(graph, ['js/ui/b.mjs']), tests);
  assert.deepEqual(affectedTests(graph, ['tests/unit/one.test.mjs']), tests);
});

test('mapa amplía pruebas por glob, directorios, llaves y rutas abreviadas', t => {
  const root = fixture(t);
  write(root, 'docs/agents/area.md', [
    '| área | `js/ui/{a,b}.mjs`, `extra.mjs`, `js/ui/more/` | `tests/unit/ui-*.test.mjs`, `tests/e2e/expedition.py` |'
  ].join('\n'));
  const tests = ['tests/unit/ui-one.test.mjs', 'tests/unit/unrelated.test.mjs'];
  for (const path of ['js/ui/a.mjs', 'js/ui/b.mjs', 'js/ui/extra.mjs', 'js/ui/more/nested.mjs']) {
    const [route] = findRoutes(root, path, tests);
    assert.deepEqual(route.tests, [tests[0]]);
    assert.deepEqual(route.browser, ['tests/e2e/expedition.py']);
  }
  assert.deepEqual(findRoutes(root, 'js/ui/unknown.mjs', tests), []);
});

test('selección combina grafo, mapa y archivos de prueba modificados', () => {
  const tests = ['tests/unit/a.test.mjs', 'tests/unit/b.test.mjs', 'tests/unit/other.test.mjs'];
  const source = 'js/ui/a.mjs';
  const graph = {
    files: new Set([...tests, source, 'docs/note.md']),
    consumers: new Map([[source, [tests[0]]]]),
    tests
  };
  const routes = () => [{ tests: [tests[1]], browser: ['tests/e2e/expedition.py'] }];
  const plan = selectTests(graph, [{ path: source, status: 'M' }], routes);
  assert.equal(plan.full, false);
  assert.deepEqual(plan.tests, tests.slice(0, 2));
  assert.deepEqual(plan.browser, ['tests/e2e/expedition.py']);
  assert.deepEqual(selectTests(graph, [{ path: tests[2], status: 'M' }]).tests, [tests[2]]);
  assert.deepEqual(selectTests(graph, [{ path: 'docs/note.md', status: 'M' }]).tests, []);
});

test('selección conservadora ante borrado, datos, configuración y módulos sin relaciones', () => {
  const tests = ['tests/unit/a.test.mjs'];
  const graph = {
    files: new Set([...tests, 'js/data/a.mjs', 'js/ui/a.mjs', 'index.html', 'server/start.mjs']),
    consumers: new Map(), tests
  };
  for (const change of [
    { path: tests[0], status: 'D' },
    { path: 'js/data/a.mjs', status: 'M' },
    { path: 'index.html', status: 'M' },
    { path: 'server/start.mjs', status: 'M' },
    { path: 'js/ui/a.mjs', status: 'A' },
    { path: 'unknown', status: 'M' }
  ]) {
    const plan = selectTests(graph, [change]);
    assert.equal(plan.full, true, change.path);
    assert.deepEqual(plan.tests, tests);
  }
  assert.deepEqual(selectTests(graph, []).tests, []);
});

test('Git incluye cambios sin preparar, preparados, nuevos y borrados; ignora artefactos', t => {
  const root = fixture(t);
  for (const path of ['a.mjs', 'b.mjs', 'c.mjs']) write(root, path, 'original');
  write(root, '.gitignore', '.devtools/\n');
  const base = initialize(root);
  write(root, 'a.mjs', 'modified');
  git(root, 'add', 'a.mjs');
  write(root, 'b.mjs', 'modified');
  rmSync(join(root, 'c.mjs'));
  write(root, 'new file.mjs', 'new');
  write(root, '.devtools/log.txt', 'ignored');
  const result = changedFiles(root, base);
  assert.equal(result.base, base);
  assert.deepEqual(result.changes, [
    { path: 'a.mjs', status: 'M' }, { path: 'b.mjs', status: 'M' },
    { path: 'c.mjs', status: 'D' }, { path: 'new file.mjs', status: 'A' }
  ]);
  assert.deepEqual(repositoryFiles(root), ['.gitignore', 'a.mjs', 'b.mjs', 'new file.mjs']);
});

test('resumen TAP conserva recuentos, cancelaciones y diagnóstico acotado', () => {
  const report = summarizeTap([
    'TAP version 13', 'ok 1 - bien', 'not ok 2 - error de regla', '  ---',
    '  expected: 6', '  actual: 5', '  ...', 'not ok 3 - otro error',
    '  ---', '  error: timeout', '  ...', '# tests 3', '# pass 1', '# fail 1',
    '# cancelled 1', '# duration_ms 12.5'
  ].join('\n'), { maxFailures: 1 });
  assert.equal(report.totalFailures, 2);
  assert.equal(report.counts.cancelled, 1);
  assert.equal(report.counts.duration_ms, 12.5);
  assert.equal(report.failures.length, 1);
  assert.match(report.failures[0].join('\n'), /actual: 5/);
});

test('CLI selecciona una prueba, guarda TAP, propaga fallos y cae a suite completa sin base', t => {
  const root = fixture(t);
  const tools = [
    'scripts/ci/test-changed.mjs', 'scripts/ci/test-selection.mjs', 'scripts/ci/test-report.mjs',
    'scripts/dev/repository-files.mjs', 'scripts/dev/module-graph.mjs', 'scripts/dev/module-routes.mjs',
    'scripts/dev/inspect-module.mjs'
  ];
  for (const path of tools) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    copyFileSync(resolve(projectRoot, path), join(root, path));
  }
  write(root, '.gitignore', '.devtools/\n');
  write(root, 'docs/agents/area.md', '| UI | `js/ui/a.mjs` | `tests/unit/a.test.mjs` |\n');
  write(root, 'js/ui/a.mjs', 'export const value = 1;');
  write(root, 'tests/unit/a.test.mjs', [
    "import { test } from 'node:test';", "import assert from 'node:assert/strict';",
    "import { value } from '../../js/ui/a.mjs';", "test('value', () => assert.equal(value, 1));"
  ].join('\n'));
  write(root, 'tests/integration/b.test.mjs', "import { test } from 'node:test'; test('unrelated', () => {});");
  initialize(root);
  write(root, 'js/ui/a.mjs', 'export const value = 2;');
  function run(script, ...args) {
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    return spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8', env });
  }
  const dry = run(tools[0], '--base', 'HEAD', '--dry-run');
  assert.equal(dry.status, 0, dry.stderr);
  assert.match(dry.stdout, /1\/2 archivos/);
  const failed = run(tools[0], '--base', 'HEAD');
  assert.equal(failed.status, 1, failed.stderr + failed.stdout);
  assert.match(failed.stdout, /fail: 1/);
  const log = /Log completo: (.+)/.exec(failed.stdout)[1].trim();
  assert.match(readFileSync(join(root, log), 'utf8'), /not ok/);
  const inspect = run(tools.at(-1), 'js/ui/a.mjs', '--json');
  assert.equal(inspect.status, 0, inspect.stderr);
  assert.deepEqual(JSON.parse(inspect.stdout).tests, ['tests/unit/a.test.mjs']);
  const fallback = run(tools[0], '--dry-run');
  assert.equal(fallback.status, 0, fallback.stderr);
  assert.match(fallback.stdout, /Suite completa: 2\/2/);
  write(root, 'js/ui/a.mjs', 'export const value = 1;');
  const complete = run(tools[0], '--all');
  assert.equal(complete.status, 0, complete.stderr + complete.stdout);
  assert.match(complete.stdout, /pass: 2/);
});
