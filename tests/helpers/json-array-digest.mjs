import { createHash } from 'node:crypto';

// Hash idéntico al de JSON.stringify de un array de valores ya serializados.
// No retiene el estado entre turnos, y el orden, separadores y campos son los mismos.
export function createJsonArrayDigest() {
  const hash = createHash('sha256').update('[');
  let count = 0, finished = false;
  return {
    get count() { return count; },
    append(serialized) {
      if (finished || typeof serialized !== 'string') throw new Error('Estado JSON inválido o digest terminado');
      if (count++) hash.update(',');
      hash.update(serialized);
    },
    finish() {
      if (finished) throw new Error('Digest terminado');
      finished = true;
      return hash.update(']').digest('hex');
    }
  };
}
