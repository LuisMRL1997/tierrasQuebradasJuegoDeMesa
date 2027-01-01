import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

// Solo CI Linux: los recorridos requeridos no especifican channel ni usan modo visible.
export function browserInstallArgs(dependenciesPresent, headlessShell = true) {
  return ['-m', 'playwright', 'install', ...(dependenciesPresent ? [] : ['--with-deps']),
    ...(headlessShell ? ['--only-shell'] : []), 'chromium'];
}

export function prepareBrowser(run, { headlessShell = true, log = console.log } = {}) {
  // El dry-run de Playwright simula apt sin modificar el sistema. Cualquier fallo
  // (incluido un dry-run no soportado) activa la instalación completa de dependencias.
  const check = run(['-m', 'playwright', 'install-deps', '--dry-run', 'chromium']);
  const dependenciesPresent = check.status === 0 && !check.error;
  log(dependenciesPresent ? '[CI] Dependencias Chromium presentes; no se ejecutará apt-get update.'
    : '[CI] Dependencias no verificadas; se usará install --with-deps.');
  const installed = run(browserInstallArgs(dependenciesPresent, headlessShell));
  if (installed.error || installed.status !== 0) return { ok: false, stage: 'install' };
  const probeBrowser = () => run(['-c', [
    'from playwright.sync_api import sync_playwright',
    'with sync_playwright() as pw:',
    '    browser = pw.chromium.launch(headless=True, timeout=15000)',
    '    page = browser.new_page()',
    '    page.set_content("<title>TQ browser check</title>")',
    '    assert page.title() == "TQ browser check"',
    '    print("Chromium:", browser.version, flush=True)',
    '    browser.close()'
  ].join('\n')]);
  let probe = probeBrowser();
  if ((probe.error || probe.status !== 0) && dependenciesPresent) {
    // La simulación apt no garantiza que el navegador pueda arrancar. Recuperar una vez
    // con la ruta anterior, sin silenciar un segundo fallo.
    log('[CI] El arranque falló tras omitir apt; se comprobará con instalación completa.');
    const fallback = run(browserInstallArgs(false, headlessShell));
    if (fallback.error || fallback.status !== 0) return { ok: false, stage: 'fallback-install' };
    probe = probeBrowser();
  }
  return { ok: !probe.error && probe.status === 0, stage: 'probe', dependenciesPresent };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.platform !== 'linux' || process.env.PW_CHANNEL) {
    console.error('prepare-browser está reservado a CI Linux con Chromium predeterminado, sin PW_CHANNEL.');
    process.exitCode = 1;
  } else {
    const args = process.argv.slice(2);
    if (args.some(arg => arg !== '--full-browser')) {
      console.error('Uso: node scripts/ci/prepare-browser.mjs [--full-browser]');
      process.exitCode = 1;
    } else {
      const result = prepareBrowser(params => spawnSync('python', params, { stdio: 'inherit' }),
        { headlessShell: !args.includes('--full-browser') });
      if (!result.ok) {
        console.error('No se pudo preparar Chromium: ' + result.stage);
        process.exitCode = 1;
      }
    }
  }
}
