import { statSync } from 'node:fs';
import { resolve } from 'node:path';

export function assetReferences(values) {
  const found = new Set();
  const visited = new Set();
  function walk(value) {
    if (typeof value === 'string') {
      if (value.startsWith('assets/') && /\.(?:glb|gltf|png|jpe?g|webp|ogg|mp3|wav|webm|svg)$/i.test(value)) found.add(value);
      return;
    }
    if (!value || typeof value !== 'object' || visited.has(value)) return;
    visited.add(value);
    for (const item of Object.values(value)) walk(item);
  }
  walk(values);
  return [...found].sort();
}

export function missingAssets(root, paths) {
  const errors = [];
  for (const path of paths) {
    if (!path.startsWith('assets/') || path.split(/[\\/]/).some(part => part === '..')) {
      errors.push('Ruta de recurso no válida: ' + path);
      continue;
    }
    try {
      const info = statSync(resolve(root, path));
      if (!info.isFile() || !info.size) errors.push('Recurso vacío o no es un archivo: ' + path);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      errors.push('Recurso inexistente: ' + path);
    }
  }
  return errors;
}
