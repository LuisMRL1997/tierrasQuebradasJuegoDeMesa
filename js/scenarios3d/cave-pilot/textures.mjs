import { createSceneRandom } from '../random.mjs';

const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const clamp = n => Math.min(1, Math.max(0, n));

function field(width, height, random) {
  const grid = Float32Array.from({ length: width * height }, () => random());
  const at = (x, y) => grid[((y % height + height) % height) * width + (x % width + width) % width];
  return (u, v) => {
    const x = u * width, y = v * height;
    const i = Math.floor(x), j = Math.floor(y);
    const a = smooth(x - i), b = smooth(y - j);
    return mix(mix(at(i, j), at(i + 1, j), a), mix(at(i, j + 1), at(i + 1, j + 1), a), b);
  };
}

export function cavePixels(kind, size = 512, seed = 1529) {
  const random = createSceneRandom(seed);
  const broad = field(5, 5, random), medium = field(15, 19, random);
  const grain = field(139, 127, random), layers = field(8, 24, random);
  const stains = field(41, 6, random), ripples = field(7, 35, random);
  const color = new Uint8Array(size * size * 4), surface = new Uint8Array(color.length);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      const mass = broad(u, v), fleck = grain(u, v), broken = medium(u, v);
      const stratum = layers(u, v + mass * 0.19 + broken * 0.026);
      const seam = clamp((0.28 - stratum) * 4) * clamp((0.84 - broken) * 2);
      const calcite = clamp((stratum - 0.68) * 4) * clamp((fleck + mass - 0.48) * 2);
      const moss = clamp((stains(u, v) * 0.48 + mass * 0.52 - 0.53) * 3);
      let rgb, height, roughness;
      if (kind === 'wall') {
        const rock = 48 + mass * 33 + broken * 20 + fleck * 23 - seam * 38 + calcite * 41;
        rgb = [rock * (0.94 - moss * 0.09), rock * (0.99 + moss * 0.1), rock * (1.06 - moss * 0.24)];
        height = 0.46 + stratum * 0.19 + fleck * 0.13 - seam * 0.26 + calcite * 0.13;
        roughness = 0.78 - calcite * 0.21 - moss * 0.3;
      } else if (kind === 'water') {
        const wave = ripples(u + mass * 0.1, v + broken * 0.075);
        const gleam = clamp((wave - 0.66) * 2.8) * mass;
        rgb = [11 + mass * 15 + gleam * 27, 27 + mass * 31 + gleam * 59, 30 + broken * 20 + gleam * 57];
        height = 0.22 + wave * 0.53 + broken * 0.12;
        roughness = 0.23 + wave * 0.2;
      } else {
        const mud = clamp((mass - 0.45) * 2.2);
        const chips = clamp((fleck - 0.61) * 3) * clamp((broken - 0.32) * 2);
        const rock = 41 + mass * 33 + broken * 19 + fleck * 19 + chips * 44 - seam * 18;
        rgb = [rock * (1.09 - mud * 0.19), rock * (0.99 - mud * 0.03), rock * (0.87 + mud * 0.12)];
        height = 0.38 + broken * 0.13 + fleck * 0.31 + chips * 0.16;
        roughness = 0.91 - mud * 0.48;
      }
      const i = (y * size + x) * 4;
      color.set([...rgb, 255], i);
      surface.set([Math.round(clamp(height) * 255), Math.round(clamp(roughness) * 255), 0, 255], i);
    }
  }
  return { color, surface };
}
