import { createSceneRandom } from '../random.mjs';

const palettes = {
  concrete: ['#777971', '#41473d', '#ada99a'],
  relief: ['#999999', '#484848', '#b8b8b8'],
  roughness: ['#c1c1c1', '#666666', '#dedede'],
  steel: ['#565e61', '#6a4735', '#a4a59a'],
  water: ['#11251e', '#091710', '#56866a'],
  sludge: ['#353b26', '#1a2116', '#646444']
};

function grain(ctx, random, shadow, highlight, count, length, height, opacity) {
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = opacity * (0.22 + random() * 0.78);
    ctx.fillStyle = i % 3 ? shadow : highlight;
    ctx.fillRect(random() * 512, random() * 512, 0.6 + random() * length, 0.65 + random() * height);
  }
}

function panels(ctx, random, kind, shadow, highlight) {
  const steel = kind === 'steel';
  const step = steel ? 256 : 512;
  ctx.globalAlpha = 0.88;
  ctx.fillStyle = shadow;
  for (let edge = 0; edge < 512; edge += step) {
    ctx.fillRect(edge, 0, 4, 512);
    ctx.fillRect(0, edge, 512, 4);
  }
  ctx.globalAlpha = 0.62;
  ctx.fillStyle = highlight;
  for (let edge = 0; edge < 512; edge += step) {
    ctx.fillRect(edge + 4, 0, 2, 512);
    ctx.fillRect(0, edge + 4, 512, 2);
  }
  for (let y = 22; y < 512; y += steel ? 64 : 468) {
    for (let x = 25; x < 512; x += steel ? 51 : 462) {
      const radius = (steel ? 5 : 4) + random();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.43;
      ctx.strokeStyle = highlight;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y, radius - 1, Math.PI, Math.PI * 1.68);
      ctx.stroke();
    }
  }
}

function dampStreaks(ctx, random, shadow, count) {
  for (let i = 0; i < count; i++) {
    const x = random() * 512;
    const y = random() * 512;
    const width = 1 + random() * 8;
    const length = 8 + random() * 116;
    const fade = ctx.createLinearGradient(x, y, x, y + length);
    fade.addColorStop(0, shadow);
    fade.addColorStop(1, '#00000000');
    ctx.globalAlpha = 0.07 + random() * 0.17;
    ctx.fillStyle = fade;
    ctx.fillRect(x, y, width, length);
  }
}

function waterSheen(ctx, random, highlight) {
  ctx.strokeStyle = highlight;
  for (let i = 0; i < 240; i++) {
    const length = 4 + random() * 44;
    const x = random() * 512;
    const y = random() * 512;
    ctx.lineWidth = 0.6 + random() * 1.6;
    ctx.globalAlpha = 0.025 + random() * 0.24;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + length / 2, y - 3 - random() * 4, x + length, y - 1);
    ctx.stroke();
  }
}

export function sewerCanvas(document, kind, seed = 1743) {
  const [base, shadow, highlight] = palettes[kind];
  const random = createSceneRandom(seed);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  if (kind === 'water') {
    waterSheen(ctx, random, highlight);
  } else {
    grain(ctx, random, shadow, highlight, 6800, 3, 2, 0.38);
    dampStreaks(ctx, random, shadow, kind === 'sludge' ? 36 : 145);
    if (kind !== 'sludge') panels(ctx, random, kind, shadow, highlight);
  }
  ctx.globalAlpha = 1;
  return canvas;
}
