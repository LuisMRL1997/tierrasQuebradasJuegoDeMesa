import { readFileSync, readdirSync } from 'node:fs';
import { posix, resolve } from 'node:path';

function expand(pattern) {
  const group = /\{([^{}]+)\}/.exec(pattern);
  if (!group) return [pattern];
  return group[1].split(',').flatMap(part => expand(pattern.replace(group[0], part)));
}

function matches(path, pattern) {
  return expand(pattern).some(value => {
    if (value.endsWith('/')) return path.startsWith(value);
    const regex = value.split('*').map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*');
    return new RegExp('^' + regex + '$').test(path);
  });
}

function routePatterns(cell) {
  const patterns = [];
  let directory = '';
  for (const [, token] of cell.matchAll(/`([^`]+)`/g)) {
    if (/^(?:js|tests|server|scripts|assets|supabase|css)\//.test(token)) {
      patterns.push(token);
      directory = token.endsWith('/') ? token : posix.dirname(token) + '/';
    } else if (/^[\w*-]+\.(?:mjs|cjs|js|html|py|css|json|sql)$/.test(token)) {
      patterns.push(token);
      if (directory) patterns.push(directory + token);
    }
  }
  return patterns;
}

export function findRoutes(root, path, testFiles = []) {
  const directory = 'docs/agents';
  const results = [];
  for (const name of readdirSync(resolve(root, directory)).sort()) {
    if (!name.endsWith('.md') || name === 'index.md') continue;
    const guide = directory + '/' + name;
    for (const line of readFileSync(resolve(root, guide), 'utf8').split(/\r?\n/)) {
      const [, title, modules, tests] = line.split('|');
      if (!modules || !routePatterns(modules).some(pattern => matches(path, pattern))) continue;
      const patterns = [...(tests ?? '').matchAll(/`(tests\/[^\x60]+)`/g)].map(([, pattern]) => pattern);
      results.push({
        guide,
        title: title.trim(),
        tests: testFiles.filter(test => patterns.some(pattern => matches(test, pattern))),
        browser: patterns.filter(pattern => pattern.startsWith('tests/e2e/'))
      });
    }
  }
  return results;
}
