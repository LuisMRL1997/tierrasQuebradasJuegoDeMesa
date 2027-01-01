import { createSceneRandom } from '../random.mjs';

const palettes = {
  concrete: ['#777b70', '#383d31', '#b4b1a0'],
  relief: ['#777777', '#494949', '#b5b5b5'],
  steel: ['#596467', '#743c24', '#ada597'],
  water: ['#415921', '#192516', '#9fb94a'],
  sludge: ['#34371e', '#151b10', '#6b692e']
};

export function sewerCanvas(document, kind, seed = 1743) {
  const [base, stain, grain] = palettes[kind];
  const random = createSceneRandom(seed);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 210; i++) {
    const x = random() * 512;
    const y = random() * 512;
    const radius = 6 + random() * 59;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, i % 5 ? stain : grain);
    gradient.addColorStop(1, '#00000000');
    ctx.fillStyle = gradient;
    ctx.globalAlpha = 0.07 + random() * 0.25;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  for (let i = 0; i < 6400; i++) {
    ctx.globalAlpha = 0.08 + random() * 0.3;
    ctx.fillStyle = i % 4 ? stain : grain;
    const width = 0.5 + random() * (kind === 'water' ? 15 : 3);
    ctx.fillRect(random() * 512, random() * 512, width, 0.5 + random() * 2);
  }
  if (['concrete', 'relief', 'steel'].includes(kind)) {
    for (let i = 0; i < 85; i++) {
      ctx.globalAlpha = 0.13 + random() * 0.15;
      ctx.fillStyle = stain;
      ctx.fillRect(random() * 512, random() * 512, 1 + random() * 5, 5 + random() * 66);
    }
    ctx.globalAlpha = 0.65;
    ctx.fillRect(0, 0, 512, 3);
    ctx.fillRect(0, 0, 3, 512);
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = grain;
    ctx.fillRect(3, 3, 2, 509);
    ctx.fillRect(3, 3, 509, 2);
  }
  ctx.globalAlpha = 1;
  return canvas;
}
