import { createVisualRandom, seedFrom } from './random.mjs';

const SIZE = 256;
const TAU = Math.PI * 2;
const white = alpha => `rgba(255,255,255,${alpha})`;

export function starOutline(points = 4) {
  return Array.from({ length: points * 2 }, (_, index) => {
    const angle = index * Math.PI / points - Math.PI / 2;
    const radius = index % 2 ? 0.21 : 0.92;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
}

function star(ctx, center) {
  const gradient = ctx.createRadialGradient(center, center, 0, center, center, center);
  for (const [stop, alpha] of [[0, 1], [0.15, 1], [0.32, 0.8], [0.7, 0.41], [1, 0.18]]) {
    gradient.addColorStop(stop, white(alpha));
  }
  ctx.fillStyle = gradient;
  ctx.beginPath();
  starOutline().forEach(([x, y], index) => {
    ctx[index ? 'lineTo' : 'moveTo'](center + x * center, center + y * center);
  });
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(center, center, 6, 0, TAU);
  ctx.fill();
}

function arc(ctx, center, radius, start, end, width, alpha = 1) {
  ctx.lineWidth = width;
  ctx.strokeStyle = white(alpha);
  ctx.beginPath();
  ctx.arc(center, center, radius, start, end);
  ctx.stroke();
}

function runes(ctx, center) {
  arc(ctx, center, 106, 0, TAU, 2, 0.65);
  arc(ctx, center, 85, 0, TAU, 1.4, 0.52);
  for (let index = 0; index < 12; index++) {
    const angle = index * TAU / 12;
    arc(ctx, center, 97, angle + 0.05, angle + 0.31, 3);
    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(angle);
    ctx.strokeStyle = white(0.88);
    ctx.lineWidth = 1.7;
    ctx.strokeRect(72, -4, 8, 8);
    ctx.restore();
  }
}

function slash(ctx, center) {
  for (let index = 0; index < 38; index++) {
    const angle = 0.28 + index * 0.068;
    const taper = Math.sin((index + 1) * Math.PI / 40);
    arc(ctx, center, 103 - 6 * taper, angle, angle + 0.073, 23 * taper, 0.46);
    arc(ctx, center, 103, angle, angle + 0.073, 3.6 * taper + 0.5);
  }
}

function particle(ctx, kind, center) {
  const random = createVisualRandom(seedFrom(kind));
  const gradient = ctx.createRadialGradient(center, center, 2, center, center, 106);
  gradient.addColorStop(0, white(1));
  gradient.addColorStop(0.24, white(kind === 'mist' || kind === 'shadow' ? 0.36 : 0.79));
  gradient.addColorStop(0.55, white(0.23));
  gradient.addColorStop(1, white(0));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, SIZE, SIZE);
  for (let index = 0; index < 23; index++) {
    const angle = random() * TAU;
    const radius = 12 + random() * 73;
    const x = center + Math.cos(angle) * radius;
    const y = center + Math.sin(angle) * radius;
    ctx.strokeStyle = white(0.16 + random() * 0.52);
    ctx.lineWidth = 0.8 + random() * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const length = 4 + random() * 18;
    if (kind === 'bolt' || kind === 'frost') {
      ctx.lineTo(x + length / 2, y - length);
      ctx.lineTo(x + length, y - length / 2);
    } else if (kind === 'gear' || kind === 'grit') {
      ctx.lineTo(x + length, y);
      ctx.lineTo(x + length, y - 4);
    } else if (kind === 'radiance') {
      ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    } else {
      ctx.quadraticCurveTo(x + length, y - length / 2, x + 2, y - length);
    }
    ctx.stroke();
  }
}

function trail(ctx, center) {
  const gradient = ctx.createLinearGradient(28, center, 230, center);
  gradient.addColorStop(0, white(1));
  gradient.addColorStop(0.35, white(0.48));
  gradient.addColorStop(1, white(0));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(28, center - 9);
  ctx.quadraticCurveTo(100, center - 18, 230, center);
  ctx.quadraticCurveTo(100, center + 18, 28, center + 9);
  ctx.closePath();
  ctx.fill();
}

function flash(ctx, center) {
  const gradient = ctx.createRadialGradient(center, center, 0, center, center, 124);
  gradient.addColorStop(0, white(1));
  gradient.addColorStop(0.09, white(0.88));
  gradient.addColorStop(0.31, white(0.32));
  gradient.addColorStop(0.72, white(0.07));
  gradient.addColorStop(1, white(0));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, SIZE, SIZE);
}

export function vfxCanvas(document, kind) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (kind === 'star') star(ctx, SIZE / 2);
  else if (kind === 'runes') runes(ctx, SIZE / 2);
  else if (kind === 'slash') slash(ctx, SIZE / 2);
  else if (kind === 'trail') trail(ctx, SIZE / 2);
  else if (kind === 'flash') flash(ctx, SIZE / 2);
  else particle(ctx, kind, SIZE / 2);
  return canvas;
}

export function createVfxTextures(make) {
  const cached = new Map();
  return {
    get(kind) {
      if (!cached.has(kind)) cached.set(kind, make(kind));
      return cached.get(kind);
    },
    dispose() {
      for (const texture of cached.values()) texture.dispose();
      cached.clear();
    }
  };
}

const finishes = {
  fuego: 'ember', electricidad: 'bolt', hielo: 'frost', viento: 'mist',
  agua: 'mist', tierra: 'grit', abismo: 'shadow', sagrado: 'radiance',
  maquina: 'gear', propulsion: 'ember', firmamento: 'radiance'
};

export const textureForPalette = key => Object.hasOwn(finishes, key) ? finishes[key] : 'spark';
