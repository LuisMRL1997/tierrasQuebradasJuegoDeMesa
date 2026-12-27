// Entrada compatible: ejecuta las mismas pruebas de módulos que node --test.
const { readdirSync } = require('node:fs');
const { join } = require('node:path');
const { spawnSync } = require('node:child_process');

const files = ['unit', 'integration'].flatMap(directory =>
  readdirSync(join(__dirname, 'tests', directory))
    .filter(name => name.endsWith('.test.mjs')).sort()
    .map(name => join('tests', directory, name))
);
if (!files.length) throw new Error('No se encontraron pruebas de módulos.');

const result = spawnSync(process.execPath, ['--test', ...files], {
  cwd: __dirname,
  stdio: 'inherit'
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
