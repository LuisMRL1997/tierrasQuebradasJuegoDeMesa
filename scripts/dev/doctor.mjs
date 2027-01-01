import { inspectEnvironment } from './development-environment.mjs';

try {
  const args = process.argv.slice(2);
  let browserPath;
  let json = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--json') json = true;
    else if (args[i] === '--browser-path' && args[i + 1] && !args[i + 1].startsWith('--')) browserPath = args[++i];
    else throw new Error('Uso: node scripts/dev/doctor.mjs [--json] [--browser-path <ruta>]');
  }
  const result = await inspectEnvironment({ browserPath, channel: process.env.PW_CHANNEL });
  const ready = result.node.supported && result.git.installed && Boolean(result.python) && result.playwright?.browser === true;
  if (json) console.log(JSON.stringify({ ...result, ready }, null, 2));
  else {
    console.log('Node: ' + result.node.version + (result.node.supported ? ' (OK)' : ' (se requiere 22 o superior)'));
    console.log('Git: ' + (result.git.version || 'no disponible'));
    console.log('Python: ' + (result.python ?? 'no disponible'));
    console.log('Playwright: ' + (result.playwright?.installed ? 'instalado' : 'no verificado'));
    console.log('Chromium/Edge: ' + (result.playwright?.browser ? 'arranque correcto' : 'no se pudo arrancar'));
    for (const port of result.ports) console.log('Puerto ' + port.port + ': ' +
      (port.available ? 'libre' : port.code === 'EADDRINUSE' ? 'ocupado (puede ser tu servidor)' : 'no disponible (' + port.code + ')'));
    if (!ready) console.log('Consulta node scripts/dev/setup.mjs para preparar Playwright.');
    else console.log('Entorno listo para pruebas de Node y navegador.');
  }
  process.exitCode = ready ? 0 : 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
