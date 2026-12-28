export function createSeededRandom(seed) {
  let value = seedHash(seed);
  return function random() {
    value = (value + 0x6D2B79F5) | 0;
    let mixed = value;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRandomSource({ random, seed } = {}) {
  if (random !== undefined) {
    if (typeof random !== 'function') throw new TypeError('La fuente aleatoria debe ser una función');
    return random;
  }
  if (seed !== undefined) return createSeededRandom(seed);
  return () => Math.random();
}

function seedHash(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) return seed | 0;
  if (typeof seed !== 'string') throw new TypeError('La semilla debe ser texto o un número finito');
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index++) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash;
}
