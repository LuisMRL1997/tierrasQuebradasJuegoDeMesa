import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { logTimings, compareTimings } from './timing-analysis.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
function recentLogs() {
  const dir = join(root, '.devtools');
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter(name => name.startsWith('tests-'))
    .map(name => join(dir, name, 'tap.log')).filter(existsSync)
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
}
const seconds = ms => (ms / 1000).toFixed(2) + ' s';
try {
  const args = process.argv.slice(2);
  if (args.length > 2 || args.includes('--help')) {
    console.log('Uso: node scripts/dev/test-timings.mjs [log-actual] [log-anterior]');
    if (!args.includes('--help')) process.exitCode = 1;
  } else {
    const recent = recentLogs();
    const currentFile = args[0] ? resolve(args[0]) : recent[0];
    const baselineFile = args[1] ? resolve(args[1]) : args[0] ? undefined : recent[1];
    if (!currentFile) throw new Error('No hay registros; ejecuta test-changed.mjs o proporciona un log TAP/E2E.');
    const current = logTimings(readFileSync(currentFile, 'utf8'));
    if (!current.length) throw new Error('No se encontraron duraciones de pruebas en el registro.');
    console.log('Registro: ' + relative(root, currentFile));
    console.log('Más lentas:');
    for (const item of [...current].sort((a, b) => b.ms - a.ms).slice(0, 10)) {
      console.log('  ' + seconds(item.ms) + ' — ' + item.kind + ' ' + item.name + ' (' + item.status + ')');
    }
    if (baselineFile) {
      const baseline = logTimings(readFileSync(baselineFile, 'utf8'));
      const compared = compareTimings(current, baseline);
      console.log('\nComparación con ' + relative(root, baselineFile) + ': ' + compared.length + ' entradas únicas comunes.');
      for (const item of compared.filter(item => item.deltaMs > 0).slice(0, 10)) {
        console.log('  +' + seconds(item.deltaMs) + ' (+' + item.percent.toFixed(1) + ' %) — ' + item.name);
      }
      console.log('Comparación orientativa: misma prueba y resultado; no compara suites completas con selecciones ni compensa hardware/carga.');
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
