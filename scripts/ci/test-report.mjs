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
