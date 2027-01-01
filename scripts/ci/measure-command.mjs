import { spawnSync } from 'node:child_process';
import { mkdirSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';

export function measureCommand(label, program, args, options = {}) {
  const env = options.env ?? process.env;
  const now = options.now ?? (() => performance.now());
  const run = options.run ?? ((exe, argv) => spawnSync(exe, argv, { stdio: 'inherit', env }));
  const start = now();
  let result;
  try { result = run(program, args); } catch (error) { result = { error }; }
  const exitCode = !result.error && Number.isInteger(result.status) && result.status >= 0 ? result.status : 1;
  const metric = {
    schema: 1, label, ms: Math.max(0, Math.round(now() - start)),
    exitCode, status: exitCode === 0 ? 'pass' : 'fail',
    job: env.GITHUB_JOB ?? 'local', players: /^[24]$/.test(env.PLAYERS ?? '') ? env.PLAYERS : '',
    runner: env.ImageOS ?? process.platform, arch: env.RUNNER_ARCH ?? process.arch,
    node: process.version, imageVersion: env.ImageVersion ?? '',
    run: env.GITHUB_RUN_ID ?? '', attempt: env.GITHUB_RUN_ATTEMPT ?? '',
    // Una ejecución por trabajo. Estos identificadores no contienen argumentos ni datos de sesión.
    revision: env.GITHUB_SHA ?? ''
  };
  return { metric, exitCode, error: result.error };
}

export function appendMetric(metric, dir) {
  mkdirSync(dir, { recursive: true });
  appendFileSync(join(dir, 'metrics.jsonl'), JSON.stringify(metric) + '\n', 'utf8');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [label, separator, program, ...args] = process.argv.slice(2);
  if (!label || !/^[a-z0-9-]+$/.test(label) || separator !== '--' || !program) {
    console.error('Uso: node scripts/ci/measure-command.mjs <etiqueta> -- <comando> [argumentos]');
    process.exitCode = 2;
  } else {
    const result = measureCommand(label, program, args);
    const dir = process.env.RUNNER_TEMP ? join(process.env.RUNNER_TEMP, 'tq-ci-metrics') : '.devtools/ci-metrics';
    try { appendMetric(result.metric, dir); }
    catch (error) { console.warn('No se pudo guardar la métrica:', error.message); }
    console.log(`[CI] ${label}: ${(result.metric.ms / 1000).toFixed(2)} s (${result.metric.status})`);
    if (result.error) console.error(result.error.message);
    // Un fallo de telemetría no convierte un test correcto en fallido ni oculta el fallo real.
    process.exitCode = result.exitCode;
  }
}
