import { createHash } from 'node:crypto';
import { createReadStream, statSync } from 'node:fs';
import { resolve } from 'node:path';

export async function inspectAssets(root, paths) {
  const media = paths.filter(path => path.startsWith('assets/') &&
    /\.(?:glb|gltf|png|jpe?g|webp|svg|ogg|mp3|wav|flac|webm|mp4)$/i.test(path));
  const files = media.map(path => ({ path, bytes: statSync(resolve(root, path)).size }));
  const sameSize = new Map();
  for (const file of files) {
    if (!sameSize.has(file.bytes)) sameSize.set(file.bytes, []);
    sameSize.get(file.bytes).push(file.path);
  }
  const duplicates = [];
  // Comparar por tamaño primero: solo leer y hashear candidatos posibles.
  for (const [bytes, candidates] of sameSize) {
    if (candidates.length < 2) continue;
    const groups = new Map();
    for (const path of candidates) {
      const hash = createHash('sha256');
      for await (const chunk of createReadStream(resolve(root, path))) hash.update(chunk);
      const key = hash.digest('hex');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(path);
    }
    for (const paths of groups.values()) {
      if (paths.length > 1) duplicates.push({ bytes, paths, repeatedBytes: bytes * (paths.length - 1) });
    }
  }
  return {
    count: files.length, bytes: files.reduce((total, item) => total + item.bytes, 0),
    largest: files.sort((a, b) => b.bytes - a.bytes).slice(0, 15),
    duplicates: duplicates.sort((a, b) => b.repeatedBytes - a.repeatedBytes)
  };
}
