import { readFileSync } from 'node:fs';
import { posix, resolve } from 'node:path';

export const isModule = path => /\.(?:mjs|cjs|js)$/i.test(path);
export const isTest = path => /^tests\/(?:unit|integration)\/[^/]+\.test\.mjs$/.test(path);

function referencePath(file, literal, files) {
  const clean = literal.split(/[?#]/, 1)[0];
  const relative = /^\.{1,2}\//.test(clean);
  const target = relative ? posix.normalize(posix.join(posix.dirname(file), clean)) : clean;
  if (files.has(target)) return target;
  if (!relative) return null;
  for (const suffix of ['.mjs', '.js', '.cjs', '.json', '/index.mjs', '/index.js', '/index.cjs']) {
    if (files.has(target + suffix)) return target + suffix;
  }
  return null;
}

export function staticReferences(file, source, files) {
  const references = new Set();
  // Incluye imports, exports, require, URL y otras rutas literales.
  // Los falsos positivos amplían la selección; no se ejecuta código de producción.
  const literals = /(['"`])((?:\.{1,2}\/|(?:js|tests|scripts|server|assets|supabase)\/)[^'"\x60\r\n\\]*?)\1/g;
  for (const [, , literal] of source.matchAll(literals)) {
    const target = referencePath(file, literal, files);
    if (target && target !== file) references.add(target);
  }
  return [...references].sort();
}

export function buildGraph(root, paths) {
  const files = new Set(paths);
  const imports = new Map();
  const consumers = new Map();
  for (const path of paths.filter(isModule)) {
    const refs = staticReferences(path, readFileSync(resolve(root, path), 'utf8'), files);
    imports.set(path, refs);
    for (const ref of refs) {
      if (!consumers.has(ref)) consumers.set(ref, []);
      consumers.get(ref).push(path);
    }
  }
  return { files, imports, consumers, tests: paths.filter(isTest).sort() };
}

export function affectedTests(graph, paths) {
  const visited = new Set(paths);
  const queue = [...paths];
  for (let index = 0; index < queue.length; index++) {
    for (const consumer of graph.consumers.get(queue[index]) ?? []) {
      if (visited.has(consumer)) continue;
      visited.add(consumer);
      queue.push(consumer);
    }
  }
  return [...visited].filter(path => graph.files.has(path) && isTest(path)).sort();
}
