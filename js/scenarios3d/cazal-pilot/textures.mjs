import { createSceneRandom } from '../random.mjs';

export const streetTexturePeriod = 4;
const size = 512;

function roundedStone(ctx, x, y, width, height, radius) {
  const right = x + width;
  const bottom = y + height;
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(right, y, right, bottom, r);
  ctx.arcTo(right, bottom, x, bottom, r);
  ctx.arcTo(x, bottom, x, y, r);
  ctx.arcTo(x, y, right, y, r);
  ctx.closePath();
}

function canvas(document) {
  const image = document.createElement('canvas');
  image.width = image.height = size;
  return image.getContext('2d');
}

export function stoneCanvases(document, flagstone) {
  const color = canvas(document);
  const relief = canvas(document);
  const roughness = canvas(document);
  const random = createSceneRandom(flagstone ? 718 : 311);
  const cols = flagstone ? 7 : 15;
  const rows = flagstone ? 8 : 21;
  const palette = flagstone ? [127, 124, 113] : [102, 105, 111];
  for (const [ctx, shade] of [[color, '#343438'], [relief, '#363636'], [roughness, '#ececec']]) {
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, size, size);
  }
  const gray = n => `rgb(${n},${n},${n})`;
  const stain = (x, y) => Math.sin(x * Math.PI * 2) * Math.cos(y * Math.PI * 4);
  for (let row = 0; row < rows; row++) {
    const edges = Array.from({ length: cols }, (_, col) => col + row % 2 * 0.5 + random() * 0.35);
    const top = row * size / rows;
    for (let col = 0; col < cols; col++) {
      const left = edges[col] * size / cols;
      const right = (edges[col + 1] ?? edges[0] + cols) * size / cols;
      const wear = stain(left / size, top / size);
      const tone = Math.round((random() - 0.5) * 38 + wear * 10);
      const gap = flagstone ? 2 : 1.25;
      const width = right - left - gap * 2;
      const height = size / rows - gap * 2;
      const radius = flagstone ? 3 : 5 + random() * 4;
      for (const offset of [0, -size]) {
        const x = left + gap + offset;
        const y = top + gap;
        const face = color.createLinearGradient(x, y, x + width / 2, y + height);
        for (const [step, light] of [[0, 22], [0.35, 5], [1, -15]]) {
          face.addColorStop(step, `rgb(${palette.map(n => n + tone + light).join(',')})`);
        }
        for (const [ctx, fill] of [[color, face], [relief, gray(145 + tone)], [roughness, gray(wear < -0.35 ? 115 : 212)]]) {
          ctx.fillStyle = fill;
          roundedStone(ctx, x, y, width, height, radius);
          ctx.fill();
        }
      }
    }
  }
  for (let bit = 0; bit < 6200; bit++) {
    color.fillStyle = random() > 0.5 ? '#eadbc91e' : '#0e121424';
    color.fillRect(random() * size, random() * size, 1 + random() * 3, 1 + random() * 2);
  }
  for (let i = 0; i < 12; i++) {
    let x = 35 + random() * 400;
    let y = 35 + random() * 400;
    color.strokeStyle = '#262a2999';
    color.lineWidth = flagstone ? 1.6 : 1.2;
    color.beginPath();
    color.moveTo(x, y);
    for (let j = 0; j < 5; j++) {
      x += 2 + random() * 8;
      y += (random() - 0.48) * 20;
      color.lineTo(x, y);
    }
    color.stroke();
  }
  return { color: color.canvas, relief: relief.canvas, roughness: roughness.canvas };
}

export function radialCanvas(document, inner, outer) {
  const ctx = canvas(document);
  const radius = size / 2;
  const ramp = ctx.createRadialGradient(radius, radius, 0, radius, radius, radius);
  ramp.addColorStop(0, inner);
  ramp.addColorStop(1, outer);
  ctx.fillStyle = ramp;
  ctx.fillRect(0, 0, size, size);
  return ctx.canvas;
}
