import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const generalLimit = 1000;
const codeExtensions = new Set(['.mjs', '.cjs', '.js', '.css', '.py', '.html']);
const agents = readFileSync(resolve(root, 'AGENTS.md'), 'utf8');
const documentedLimits = new Map(
  [...agents.matchAll(/`([^`]+)`\s*\(techo:\s*(\d+)\s+líneas\)/g)]
    .map(([, path, limit]) => [path, Number(limit)])
);

const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], {
  cwd: root,
  encoding: 'utf8'
}).split(/\r?\n/).filter(Boolean);

const failures = [];
for (const relativePath of files) {
  if (!codeExtensions.has(extname(relativePath).toLowerCase())) continue;

  const contents = readFileSync(resolve(root, relativePath), 'utf8');
  const lineCount = contents.length === 0
    ? 0
    : contents.split('\n').length - (contents.endsWith('\n') ? 1 : 0);
  const limit = documentedLimits.get(relativePath.replaceAll('\\', '/')) ?? generalLimit;
  if (lineCount > limit) failures.push({ path: relativePath, lineCount, limit });
}

if (failures.length > 0) {
  console.error('ERROR: archivos por encima de su límite de líneas:');
  for (const { path, lineCount, limit } of failures) {
    console.error(`  ${path}: ${lineCount} líneas (límite: ${limit})`);
  }
  process.exitCode = 1;
} else {
  console.log('Límites de líneas aprobados: máximo general de 1000 líneas y techos de AGENTS.md.');
}
