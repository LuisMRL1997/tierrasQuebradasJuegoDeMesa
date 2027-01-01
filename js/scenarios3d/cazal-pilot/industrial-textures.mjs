import * as THREE from 'three';
import { createSceneRandom } from '../random.mjs';

export const textureSize = 512;
export const finishes = ['brick', 'concrete', 'stone', 'roof', 'wood', 'iron', 'plain'];

function drawing(document, width = textureSize, height = width) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d');
}

const tone = n => `rgb(${n},${n},${n})`;

export function industrialCanvas(document, kind, channel = 'color') {
  const relief = channel === 'relief';
  const ctx = drawing(document);
  const seed = [...kind].reduce((n, letter) => n * 31 + letter.charCodeAt(0), 19) >>> 0;
  const random = createSceneRandom(seed);
  const base = { brick: 144, stone: 148, roof: 175, wood: 180, iron: 187, concrete: 190, asphalt: 59 }[kind] ?? 255;
  const rect = (x, y, w, h, shade) => {
    ctx.fillStyle = tone(shade);
    ctx.fillRect(x, y, w, h);
  };
  if (kind === 'plain') {
    rect(0, 0, 512, 512, relief ? 150 : 255);
    return ctx.canvas;
  }
  if (channel === 'roughness') {
    rect(0, 0, 512, 512, 234);
    for (let i = 0; i < 20; i++) {
      const x = random() * 512;
      const y = random() * 512;
      const radius = 14 + random() * 52;
      const damp = ctx.createRadialGradient(x, y, 0, x, y, radius);
      damp.addColorStop(0, '#666666a0');
      damp.addColorStop(1, '#66666600');
      ctx.fillStyle = damp;
      ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
    }
    return ctx.canvas;
  }
  rect(0, 0, 512, 512, relief ? 151 : base);
  const masonry = { brick: [8, 26, 4], stone: [5, 4, 5], concrete: [4, 4, 3], roof: [6, 8, 2] }[kind];
  if (masonry) {
    const [columns, rows, joint] = masonry;
    const w = 512 / columns;
    const h = 512 / rows;
    for (let row = 0; row < rows; row++) {
      const offset = kind === 'brick' || kind === 'stone' ? row % 2 * w / 2 : 0;
      for (let col = 0; col <= columns; col++) {
        const x = col * w + offset - w;
        const y = row * h;
        const value = base + (random() - 0.5) * (kind === 'brick' ? 55 : 28);
        rect(x, y, w, h, relief ? 94 : base * 0.7);
        rect(x + joint, y + joint, w - joint, h - joint, relief ? 177 : value);
        rect(x + joint, y + joint, w - joint, 1.4, relief ? 200 : value + 19);
      }
    }
  }
  if (kind === 'asphalt') {
    for (const [x, y, w, h] of [[41, 236, 118, 37], [307, 42, 53, 139], [291, 362, 186, 64]]) {
      rect(x - 2, y - 2, w + 4, h + 4, relief ? 116 : 39);
      rect(x, y, w, h, relief ? 155 : 66);
    }
    for (let i = 0; i < 5; i++) {
      let x = 28 + random() * 400;
      let y = 26 + random() * 380;
      ctx.strokeStyle = tone(relief ? 66 : 28);
      ctx.lineWidth = 1.2 + random() * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let j = 0; j < 6; j++) {
        x += 4 + random() * 10;
        y += (random() - 0.5) * 27;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  if (kind === 'wood') {
    for (let y = 0; y < 512; y += 64) rect(0, y, 512, 3, relief ? 91 : 108);
  }
  for (let i = 0; i < 9500; i++) {
    const x = random() * 512;
    const y = random() * 512;
    const length = 0.6 + random() * (kind === 'wood' ? 49 : kind === 'iron' ? 12 : 2.7);
    ctx.fillStyle = random() < 0.52 ? '#08090a28' : '#ffffff23';
    ctx.fillRect(x, y, length, 0.75 + random() * 1.1);
  }
  return ctx.canvas;
}

export function canvasTexture(image, own, linear = false) {
  const texture = own(new THREE.CanvasTexture(image));
  texture.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function facadeAtlas(own, relief = false) {
  const atlas = drawing(document, textureSize * 4, textureSize * 2);
  finishes.forEach((kind, index) => {
    atlas.drawImage(industrialCanvas(document, kind, relief ? 'relief' : 'color'),
      index % 4 * textureSize, Math.floor(index / 4) * textureSize);
  });
  return canvasTexture(atlas.canvas, own, relief);
}

export function atlasUV(uv, finish) {
  const index = finishes.indexOf(finish);
  const left = index % 4;
  const bottom = 1 - Math.floor(index / 4);
  for (let vertex = 0; vertex < uv.count; vertex++) {
    const u = (12 + uv.getX(vertex) * 488) / textureSize;
    const v = (12 + uv.getY(vertex) * 488) / textureSize;
    uv.setXY(vertex, (left + u) / 4, (bottom + v) / 2);
  }
}
