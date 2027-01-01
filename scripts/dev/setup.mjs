import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { command, findPython } from './development-environment.mjs';

try {
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== '--install')) throw new Error('Uso: node scripts/dev/setup.mjs [--install]');
  if (Number(process.versions.node.split('.')[0]) < 22 || !command('git', ['--version']).ok) {
    throw new Error('Instala Node.js 22 o superior y Git antes de continuar.');
  }
  const python = findPython();
  if (!python) throw new Error('No se encontró Python 3; instala Python 3.12 como en CI.');
  const base = [python.program, ...python.prefix].join(' ');
  const steps = [['-m', 'pip', 'install', '-r', fileURLToPath(new URL('../../requirements-e2e.txt', import.meta.url))], ['-m', 'playwright', 'install', 'chromium']];
  console.log('Node y Git disponibles. ' + python.version);
  for (const step of steps) console.log(base + ' ' + step.map(arg => /\s/.test(arg) ? ' + arg + ' : arg).join(' '));
  if (!args.includes('--install')) {
    console.log('No se ha instalado nada. Añade --install para preparar el entorno.');
  } else {
    for (const step of steps) {
      const result = spawnSync(python.program, [...python.prefix, ...step], { stdio: 'inherit' });
      if (result.error || result.status !== 0) throw new Error('No se pudo completar ' + step.map(arg => /\s/.test(arg) ? ' + arg + ' : arg).join(' '));
    }
    console.log('Instalación finalizada. Ejecuta node scripts/dev/doctor.mjs para verificar.');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
