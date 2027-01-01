import { fileURLToPath } from 'node:url';
import { repositoryFiles } from './repository-files.mjs';
import { inspectAssets } from './asset-inventory.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const size = bytes => (bytes / 1024 / 1024).toFixed(2) + ' MiB';
try {
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== '--json')) throw new Error('Uso: node scripts/dev/asset-audit.mjs [--json]');
  const report = await inspectAssets(root, repositoryFiles(root));
  if (args.includes('--json')) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(report.count + ' archivos multimedia, ' + size(report.bytes));
    console.log('Archivos más pesados:');
    for (const item of report.largest) console.log('  ' + size(item.bytes) + ' — ' + item.path);
    console.log('Grupos de bytes idénticos: ' + report.duplicates.length);
    for (const group of report.duplicates.slice(0, 10)) console.log('  ' + size(group.repeatedBytes) + ' repetidos — ' + group.paths.join(', '));
    console.log('Auditoría de solo lectura. Las copias pueden ser necesarias para variantes, compatibilidad o referencias dinámicas.');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
