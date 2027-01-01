import { readFileSync, readdirSync, statSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export function parseMetrics(text) {
  const records = [];
  let invalid = 0;
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim()) continue;
    try {
      const entry = JSON.parse(raw);
      if (entry?.schema !== 1 || typeof entry.label !== 'string' ||
          !Number.isFinite(entry.ms) || entry.ms < 0 || !['pass', 'fail'].includes(entry.status) ||
          typeof entry.job !== 'string' || typeof entry.players !== 'string' ||
          typeof entry.runner !== 'string' || typeof entry.arch !== 'string') throw new Error('schema');
      records.push(entry);
    } catch { invalid++; }
  }
  return { records, invalid };
}

export function summarizeMetrics(records) {
  const groups = new Map();
  const seen = new Set();
  for (const item of records) {
    const key = JSON.stringify([item.job, item.players, item.label, item.runner, item.arch]);
    const id = JSON.stringify([key, item.run, item.attempt]);
    if (item.run && item.attempt && seen.has(id)) continue;
    if (item.run && item.attempt) seen.add(id);
    const group = groups.get(key) ?? { job: item.job, players: item.players, label: item.label,
      runner: item.runner, arch: item.arch, durations: [], failed: 0 };
    if (item.status === 'pass') group.durations.push(item.ms);
    else group.failed++;
    groups.set(key, group);
  }
  return [...groups.values()].map(({ durations, ...group }) => {
    durations.sort((a, b) => a - b);
    const n = durations.length;
    return { ...group, samples: n,
      median: n ? (durations[Math.floor((n - 1) / 2)] + durations[Math.floor(n / 2)]) / 2 : null,
      // Rango más cercano. Mostrar p95 solo con al menos 20 mediciones.
      p95: n >= 20 ? durations[Math.ceil(n * 0.95) - 1] : null,
      max: n ? durations.at(-1) : null };
  }).sort((a, b) => a.job.localeCompare(b.job) || a.players.localeCompare(b.players) ||
    a.label.localeCompare(b.label) || a.runner.localeCompare(b.runner) || a.arch.localeCompare(b.arch));
}

function filesUnder(path) {
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path, { withFileTypes: true }).flatMap(entry => {
    const child = join(path, entry.name);
    return entry.isDirectory() ? filesUnder(child) : entry.isFile() && entry.name === 'metrics.jsonl' ? [child] : [];
  });
}
const safe = value => String(value).replace(/[|\r\n]/g, ' ').replace(/[<>]/g, '').slice(0, 100);
const seconds = value => value === null ? '—' : (value / 1000).toFixed(2);
export function markdownSummary(groups, invalid = 0) {
  return [
    '### Tiempos de CI (segundos)',
    '| Trabajo / fase | Runner | Correctas | Fallos | Mediana | p95 | Máx. |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: |',
    ...groups.map(g => `| ${safe(g.job)}${g.players ? ' ' + safe(g.players) + 'j' : ''} / ${safe(g.label)} | ${safe(g.runner)} ${safe(g.arch)} | ${g.samples} | ${g.failed} | ${seconds(g.median)} | ${seconds(g.p95)} | ${seconds(g.max)} |`),
    '', 'Solo éxitos en las duraciones; p95 desde 20 muestras. Comparar configuraciones y cargas equivalentes.',
    invalid ? `Registros inválidos omitidos: ${invalid}.` : ''
  ].join('\n') + '\n';
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = process.argv.slice(2);
    const paths = args.filter(arg => arg !== '--summary');
    if (!paths.length) throw new Error('Uso: node scripts/dev/ci-metrics.mjs <metrics.jsonl|carpeta> [...] [--summary]');
    const parsed = paths.flatMap(filesUnder).map(file => parseMetrics(readFileSync(file, 'utf8')));
    const records = parsed.flatMap(result => result.records);
    if (!records.length) throw new Error('No hay métricas válidas.');
    const report = markdownSummary(summarizeMetrics(records), parsed.reduce((n, item) => n + item.invalid, 0));
    console.log(report);
    if (args.includes('--summary') && process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
