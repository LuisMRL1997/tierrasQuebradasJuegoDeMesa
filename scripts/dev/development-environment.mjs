import { spawnSync } from 'node:child_process';
import { createServer } from 'node:net';

export function command(program, args, options = {}) {
  const result = spawnSync(program, args, {
    encoding: 'utf8', windowsHide: true, timeout: 10000, ...options
  });
  return { ok: !result.error && result.status === 0, stdout: result.stdout?.trim() ?? '', status: result.status };
}

export function findPython(run = command) {
  const candidates = process.platform === 'win32' ? [['python'], ['py', '-3'], ['python3']] : [['python3'], ['python'], ['py', '-3']];
  for (const [program, ...prefix] of candidates) {
    const result = run(program, [...prefix, '--version']);
    if (result.ok && /^Python 3\./.test(result.stdout)) return { program, prefix, version: result.stdout };
  }
  return null;
}

export function probeBrowser(python, { browserPath, channel } = {}) {
  const script = [
    'import json, importlib.util, sys',
    'if importlib.util.find_spec("playwright") is None:',
    '    print(json.dumps({"installed": False, "browser": False})); sys.exit(0)',
    'from playwright.sync_api import sync_playwright',
    'try:',
    '    with sync_playwright() as pw:',
    '        options = {"headless": True, "timeout": 10000}',
    '        if sys.argv[1]: options["executable_path"] = sys.argv[1]',
    '        elif sys.argv[2]: options["channel"] = sys.argv[2]',
    '        browser = pw.chromium.launch(**options)',
    '        browser.close()',
    '    print(json.dumps({"installed": True, "browser": True}))',
    'except Exception:',
    '    print(json.dumps({"installed": True, "browser": False}))'
  ].join('\n');
  const result = command(python.program, [...python.prefix, '-c', script, browserPath ?? '', channel ?? ''], { timeout: 20000 });
  if (!result.ok) return { installed: false, browser: false, uncertain: true };
  try {
    return JSON.parse(result.stdout.split(/\r?\n/).at(-1));
  } catch {
    return { installed: false, browser: false, uncertain: true };
  }
}

export function portAvailable(port) {
  return new Promise(resolve => {
    const server = createServer();
    server.once('error', error => resolve({ available: false, code: error.code }));
    server.listen(port, '127.0.0.1', () => server.close(() => resolve({ available: true })));
  });
}

export async function inspectEnvironment({ browserPath, channel } = {}) {
  const git = command('git', ['--version']);
  const python = findPython();
  const playwright = python ? probeBrowser(python, { browserPath, channel }) : null;
  const ports = await Promise.all([8000, 8080].map(async port => ({ port, ...await portAvailable(port) })));
  return {
    node: { version: process.version, supported: Number(process.versions.node.split('.')[0]) >= 22 },
    git: { installed: git.ok, version: git.stdout },
    python: python?.version ?? null, playwright, ports
  };
}
