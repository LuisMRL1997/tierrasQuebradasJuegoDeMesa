import { execFileSync } from 'node:child_process';
import { lstatSync } from 'node:fs';
import { resolve } from 'node:path';

function git(root, args) {
  return execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe']
  });
}

function entries(value) {
  return value.split('\0').filter(Boolean);
}

export function repositoryFiles(root) {
  return [...new Set(entries(git(root, ['ls-files', '-z', '-co', '--exclude-standard'])))]
    .filter(path => {
      try {
        return lstatSync(resolve(root, path)).isFile();
      } catch (error) {
        if (error.code === 'ENOENT') return false;
        throw error;
      }
    }).sort();
}

export function changedFiles(root, baseRef = 'origin/develop') {
  // La base común conserva los cambios del PR, no los cambios ajenos posteriores en develop.
  const base = git(root, ['merge-base', 'HEAD', baseRef]).trim();
  if (!base) throw new Error('No se encontró una base común.');
  const fields = entries(git(root, ['diff', '--name-status', '-z', '--no-renames', base, '--']));
  const changes = new Map();
  for (let index = 0; index < fields.length; index += 2) {
    changes.set(fields[index + 1], fields[index]);
  }
  for (const path of entries(git(root, ['ls-files', '-z', '--others', '--exclude-standard']))) {
    changes.set(path, 'A');
  }
  return {
    base,
    changes: [...changes].sort(([a], [b]) => a.localeCompare(b))
      .map(([path, status]) => ({ path, status }))
  };
}
