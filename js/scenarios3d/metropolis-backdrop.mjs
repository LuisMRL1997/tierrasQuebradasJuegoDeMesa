import * as THREE from 'three';
import { createSceneRandom } from './random.mjs';

export function metropolisLayout({ width, depth }, { seed, streets }) {
  const random = createSceneRandom(seed);
  const boxes = [];
  const add = (x, y, z, w, h, d, color) => boxes.push({ x, y, z, w, h, d, color });
  const halfWidth = width / 2;
  const halfDepth = depth / 2;
  const margin = 28;
  for (const sign of [-1, 1]) {
    add(sign * (halfWidth + margin / 2), -0.21, 0, margin, 0.4, depth + margin * 2, '#504541');
    add(0, -0.21, sign * (halfDepth + margin / 2), width, 0.4, margin, '#504541');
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
      add(x, h / 2, z, w, h, d, color);
      add(x, h + 0.05, z, w + 0.14, 0.18, d + 0.14, '#5c5152');
      add(x - w * 0.21, h + 0.24, z, w * 0.44, 0.28, d * 0.75, '#725b50');
      if (random() < 0.63) {
        const chimneyHeight = 0.6 + random() * 2.3;
        add(x + w * 0.29, h + chimneyHeight / 2, z - d * 0.24, 0.42, chimneyHeight, 0.42, '#614a45');
        add(x + w * 0.29, h + chimneyHeight, z - d * 0.24, 0.53, 0.13, 0.53, '#514449');
      }
    }
  }
  return boxes;
}

export function buildMetropolisBackdrop(root, size, layout, own) {
  const geometry = own(new THREE.BoxGeometry());
  const material = own(new THREE.MeshStandardMaterial({ roughness: 1 }));
  const sectors = new Map();
  for (const item of metropolisLayout(size, layout)) {
    const key = `${Math.floor(item.x / 16)}:${Math.floor(item.z / 16)}`;
    if (!sectors.has(key)) sectors.set(key, []);
    sectors.get(key).push(item);
  }
  const dummy = new THREE.Object3D();
  for (const items of sectors.values()) {
    const mesh = own(new THREE.InstancedMesh(geometry, material, items.length));
    items.forEach(({ x, y, z, w, h, d, color }, index) => {
      dummy.position.set(x, y, z);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      mesh.setColorAt(index, new THREE.Color(color));
    });
    root.add(mesh);
  }
}
