import { tapTimings } from '../ci/test-report.mjs';

export function logTimings(text) {
  const tap = tapTimings(text);
  const e2e = [];
  let campaign = '';
  for (const line of text.split(/\r?\n/)) {
    const start = /\[E2E\] Inicio: campaña con (\d+) jugadores/.exec(line);
    if (start) campaign = start[1] + ' jugadores / ';
    const match = /\[E2E\] (?!Inicio:)(.+):\s*([\d.]+)\s*s\s*$/.exec(line);
    if (match) e2e.push({ name: campaign + match[1], ms: Number(match[2]) * 1000, status: 'timed' });
  }
  return [...tap.map(item => ({ ...item, kind: 'Node' })), ...e2e.map(item => ({ ...item, kind: 'E2E' }))];
}

function uniqueByName(items) {
  const map = new Map();
  for (const item of items) {
    const key = item.kind + ':' + item.name;
    map.set(key, map.has(key) ? null : item);
  }
  return map;
}

export function compareTimings(current, baseline) {
  const before = uniqueByName(baseline);
  const after = uniqueByName(current);
  const matched = [];
  for (const [key, item] of after) {
    const previous = before.get(key);
    // No comparar casos repetidos ni un fallo con una ejecución exitosa.
    if (!item || !previous || previous.status !== item.status || previous.ms <= 0) continue;
    matched.push({ ...item, previousMs: previous.ms, deltaMs: item.ms - previous.ms,
      percent: (item.ms / previous.ms - 1) * 100 });
  }
  return matched.sort((a, b) => b.deltaMs - a.deltaMs);
}
