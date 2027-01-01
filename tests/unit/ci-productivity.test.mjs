import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { browserInstallArgs, prepareBrowser } from '../../scripts/ci/prepare-browser.mjs';
import { measureCommand, appendMetric } from '../../scripts/ci/measure-command.mjs';
import { parseMetrics, summarizeMetrics, markdownSummary } from '../../scripts/dev/ci-metrics.mjs';

const silent = () => {};
const fakeRun = (statuses, calls) => args => {
  calls.push(args);
  return { status: statuses.shift() };
};
test('Chromium comprueba las dependencias y evita reinstalarlas si ya existen', () => {
  const calls = [];
  const result = prepareBrowser(fakeRun([0, 0, 0], calls), { log: silent });
  assert.equal(result.ok, true);
  assert.equal(result.dependenciesPresent, true);
  assert.deepEqual(calls[0], ['-m', 'playwright', 'install-deps', '--dry-run', 'chromium']);
  assert.deepEqual(calls[1], ['-m', 'playwright', 'install', '--only-shell', 'chromium']);
  assert.equal(calls[2][0], '-c');
  assert.deepEqual(browserInstallArgs(true, false), ['-m', 'playwright', 'install', 'chromium']);
});
test('instala dependencias si la comprobación falla; un fallo de instalación o arranque no se ignora', () => {
  const calls = [];
  const result = prepareBrowser(fakeRun([1, 0, 0], calls), { log: silent });
  assert.equal(result.ok, true);
  assert.deepEqual(calls[1], ['-m', 'playwright', 'install', '--with-deps', '--only-shell', 'chromium']);
  assert.deepEqual(prepareBrowser(fakeRun([1, 2], []), { log: silent }), { ok: false, stage: 'install' });
  assert.equal(prepareBrowser(fakeRun([1, 0, 1], []), { log: silent }).ok, false);
  const retry = [];
  assert.equal(prepareBrowser(fakeRun([0, 0, 1, 0, 0], retry), { log: silent }).ok, true);
  assert.deepEqual(retry[3], ['-m', 'playwright', 'install', '--with-deps', '--only-shell', 'chromium']);
  assert.equal(prepareBrowser(fakeRun([0, 0, 1, 0, 1], []), { log: silent }).ok, false);
});
test('medición conserva el código de salida y omite los argumentos y secretos', () => {
  let tick = 0;
  const { metric, exitCode } = measureCommand('e2e', 'python', ['secret'], {
    env: { GITHUB_JOB: 'multiplayer', PLAYERS: '2', ImageOS: 'ubuntu24', RUNNER_ARCH: 'X64', TOKEN: 'secreto' },
    now: () => tick += 123,
    run: () => ({ status: 7 })
  });
  assert.equal(exitCode, 7);
  assert.equal(metric.ms, 123);
  assert.equal(metric.players, '2');
  assert.equal(metric.runner, 'ubuntu24');
  assert.equal(metric.status, 'fail');
  assert(!JSON.stringify(metric).includes('secret'));
  assert.equal(measureCommand('error', 'x', [], { run: () => ({ status: null }) }).exitCode, 1);
});
test('histórico distingue variantes y runners, excluye fallos de duración y deduplica artefactos', () => {
  const base = { schema: 1, label: 'e2e', job: 'multiplayer', players: '2', runner: 'ubuntu24', arch: 'X64',
    run: '123', attempt: '1', ms: 50, status: 'pass' };
  const records = [base, base, { ...base, run: '124', ms: 100 }, { ...base, run: '125', status: 'fail', ms: 5000 },
    { ...base, players: '4' }, { ...base, runner: 'ubuntu26' }];
  const parsed = parseMetrics(records.map(JSON.stringify).join('\n') + '\n{}\nno json');
  assert.equal(parsed.invalid, 2);
  const result = summarizeMetrics(parsed.records);
  assert.equal(result.length, 3);
  const group = result.find(x => x.players === '2' && x.runner === 'ubuntu24');
  assert.equal(group.samples, 2);
  assert.equal(group.failed, 1);
  assert.equal(group.median, 75);
  assert.equal(group.p95, null);
  const many = summarizeMetrics(Array.from({ length: 20 }, (_, i) =>
    ({ ...base, run: String(i + 1), ms: i + 1 })));
  assert.equal(many[0].p95, 19);
  assert.match(markdownSummary(result, 2), /Registros inválidos omitidos: 2/);
});
test('CLI registra una prueba real fallida y el resumen no pierde su estado', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tq-ci-test-'));
  try {
    const env = { ...process.env, RUNNER_TEMP: dir };
    const run = spawnSync(process.execPath, ['scripts/ci/measure-command.mjs', 'probe', '--',
      process.execPath, '-e', 'process.exit(3)'], { env, encoding: 'utf8' });
    assert.equal(run.status, 3, run.stderr);
    const file = join(dir, 'tq-ci-metrics', 'metrics.jsonl');
    const parsed = parseMetrics(readFileSync(file, 'utf8'));
    assert.equal(parsed.records.length, 1);
    assert.equal(parsed.records[0].exitCode, 3);
    appendMetric({ ...parsed.records[0], label: 'another', status: 'pass', exitCode: 0 },
      join(dir, 'tq-ci-metrics'));
    const summary = join(dir, 'summary.md');
    const report = spawnSync(process.execPath, ['scripts/dev/ci-metrics.mjs', dir, '--summary'],
      { env: { ...env, GITHUB_STEP_SUMMARY: summary }, encoding: 'utf8' });
    assert.equal(report.status, 0, report.stderr);
    assert.match(readFileSync(summary, 'utf8'), /probe/);
    assert.match(report.stdout, /another/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('el digest incremental reproduce exactamente JSON.stringify y su proyección', async () => {
  const { createJsonArrayDigest } = await import('../helpers/json-array-digest.mjs');
  const { createHash } = await import('node:crypto');
  const source = [{ state: { baIraPoints: 2, hero: { name: "Álvaro", hp: 4 }, undefined: undefined } },
    { state: { baIraReactiveUsed: true, hero: { stats: [1, NaN, null] } } }];
  const exclude = (key, value) => ['baIraPoints', 'baIraReactiveUsed'].includes(key) ? undefined : value;
  const full = createJsonArrayDigest(), filtered = createJsonArrayDigest(), empty = createJsonArrayDigest();
  for (const item of source) {
    full.append(JSON.stringify(item));
    filtered.append(JSON.stringify(item, exclude));
  }
  const hash = text => createHash('sha256').update(text).digest('hex');
  assert.equal(full.count, 2);
  assert.equal(full.finish(), hash(JSON.stringify(source)));
  assert.equal(filtered.finish(), hash(JSON.stringify(source, exclude)));
  assert.equal(empty.finish(), hash('[]'));
  assert.throws(() => full.append('{}'), /digest terminado/);
});
