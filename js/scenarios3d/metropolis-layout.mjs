import { createSceneRandom } from './random.mjs';

export function metropolisLayout({ width, depth }, { seed, streets }) {
  const random = createSceneRandom(seed);
  const boxes = [];
  const add = (x, y, z, w, h, d, color) => boxes.push({ x, y, z, w, h, d, color });
  const halfWidth = width / 2;
  const halfDepth = depth / 2;
  const margin = 28;
  const groundMargin = 96;
  for (const sign of [-1, 1]) {
    add(sign * (halfWidth + groundMargin / 2), -0.21, 0, groundMargin, 0.4, depth + groundMargin * 2, '#504541');
    add(0, -0.21, sign * (halfDepth + groundMargin / 2), width, 0.4, groundMargin, '#504541');
  }
  for (const { side, at, span } of streets) {
    const eastWest = side === 'west' || side === 'east';
    const sign = side === 'west' || side === 'north' ? -1 : 1;
    const edge = eastWest ? halfWidth : halfDepth;
    const road = (across, distance, width, length, y, h, color) => {
      if (eastWest) add(sign * (edge + distance), y, across, length, h, width, color);
      else add(across, y, sign * (edge + distance), width, h, length, color);
    };
    road(at, margin / 2, span + 1.1, margin, -0.018, 0.02, '#80736b');
    road(at, margin / 2, span, margin, 0, 0.023, '#403d3c');
    for (let distance = 2; distance < margin; distance += 3.5) {
      road(at, distance, 0.08, 1.05, 0.016, 0.008, '#a39077');
    }
    for (const end of [-1, 1]) {
      road(at + end * span * 0.45, 3.6, 0.2, 4.5, 0.35, 0.7, '#726963');
    }
    if (span >= 4) {
      road(at, 15, span + 3.5, 2.3, 4.5, 0.55, '#6e5c53');
      for (const end of [-1, 1]) {
        road(at + end * (span + 1.4) / 2, 15, 0.8, 1.55, 2.2, 4.4, '#655650');
        road(at, 15 + end * 0.94, span + 3.8, 0.12, 5, 0.37, '#7b6254');
      }
    }
  }
  const palette = ['#806358', '#6c5b57', '#574d55', '#706660', '#8a6c59'];
  for (let row = -halfDepth - 24; row < halfDepth + 25; row += 5.3) {
    for (let column = -halfWidth - 24; column < halfWidth + 25; column += 5.3) {
      const x = column + random() * 1.15;
      const z = row + random() * 1.15;
      const w = 2.4 + random() * 2.4;
      const d = 2.4 + random() * 2.25;
      const eastWest = Math.abs(x) - w / 2 >= halfWidth + 0.25;
      const northSouth = Math.abs(z) - d / 2 >= halfDepth + 0.25;
      if (!eastWest && !northSouth) continue;
      if (streets.some(({ side, at, span }) => {
        if (side === 'east') return x > halfWidth && Math.abs(z - at) < (span + d) / 2 + 0.7;
        if (side === 'west') return x < -halfWidth && Math.abs(z - at) < (span + d) / 2 + 0.7;
        if (side === 'south') return z > halfDepth && Math.abs(x - at) < (span + w) / 2 + 0.7;
        return z < -halfDepth && Math.abs(x - at) < (span + w) / 2 + 0.7;
      })) continue;
      const h = 1.8 + random() * 5.8;
      const color = palette[Math.floor(random() * palette.length)];
      const parts = [];
      const part = (x, y, z, w, h, d, color) => parts.push({ x, y, z, w, h, d, color });
      part(x, h / 2, z, w, h, d, color);
      part(x, h + 0.05, z, w + 0.14, 0.18, d + 0.14, '#5c5152');
      part(x - w * 0.21, h + 0.24, z, w * 0.44, 0.28, d * 0.75, '#725b50');
      if (random() < 0.63) {
        const chimneyHeight = 0.6 + random() * 2.3;
        part(x + w * 0.29, h + chimneyHeight / 2, z - d * 0.24, 0.42, chimneyHeight, 0.42, '#614a45');
        part(x + w * 0.29, h + chimneyHeight, z - d * 0.24, 0.53, 0.13, 0.53, '#514449');
      }
      const scale = Math.min(1, ...parts.map(({ x, y, z, w, h, d }) => {
        const gapX = Math.max(0, Math.abs(x) - w / 2 - halfWidth);
        const gapZ = Math.max(0, Math.abs(z) - d / 2 - halfDepth);
        // El rayo isométrico sube 1 unidad por cada √2 horizontales, incluso al girarlo.
        const sightline = Math.hypot(gapX, gapZ) / Math.SQRT2;
        return sightline / (y + h / 2 + 0.05);
      }));
      for (const { x, y, z, w, h, d, color } of parts) add(x, y * scale, z, w, h * scale, d, color);
    }
  }
  return boxes;
}
