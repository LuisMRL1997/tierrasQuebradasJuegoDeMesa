export function summarizeTap(output, { maxFailures = 8, maxLines = 18 } = {}) {
  const lines = output.split(/\r?\n/);
  const counts = {};
  const failures = [];
  let totalFailures = 0;
  let section = null;
  let summaryStarted = false;
  for (const line of lines) {
    const count = /^# (tests|suites|pass|fail|cancelled|skipped|todo|duration_ms)\s+([\d.]+)\s*$/.exec(line);
    if (count) {
      if (count[1] === 'tests') summaryStarted = true;
      if (summaryStarted) counts[count[1]] = Number(count[2]);
    }
    if (/^\s*not ok\s+\d+\b/.test(line)) {
      totalFailures++;
      section = failures.length < maxFailures ? [line.trim()] : null;
      if (section) failures.push(section);
    } else if (section) {
      if (/^\s*(?:ok\s+\d+|# Subtest:|\.\.\.\s*$)/.test(line)) section = null;
      else if (section.length < maxLines) section.push(line.slice(0, 400));
    }
  }
  return { counts, failures, totalFailures };
}

// Node emite el resultado TAP antes de su bloque YAML de diagnóstico.
// No se suma la duración de los hijos: los contenedores ya la incluyen.
export function tapTimings(output) {
  const timings = [];
  let active = null;
  for (const line of output.split(/\r?\n/)) {
    const result = /^(\s*)(not ok|ok)\s+\d+\s+-\s+(.+?)\s*$/.exec(line);
    if (result) {
      active = { name: result[3].replace(/\s+#\s+(?:SKIP|TODO).*$/i, ''),
        status: result[2] === 'ok' ? 'pass' : 'fail',
        ignored: /\s+#\s+(?:SKIP|TODO)\b/i.test(result[3]) };
      continue;
    }
    if (!active) continue;
    const duration = /^\s+duration_ms:\s*([\d.]+)\s*$/.exec(line);
    if (duration) active.ms = Number(duration[1]);
    const type = /^\s+type:\s*['"]?([\w-]+)['"]?\s*$/.exec(line);
    if (type) active.type = type[1];
    if (/^\s*\.\.\.\s*$/.test(line)) {
      if (!active.ignored && active.type !== 'suite' && Number.isFinite(active.ms)) {
        timings.push({ name: active.name, status: active.status, ms: active.ms });
      }
      active = null;
    }
  }
  return timings;
}
