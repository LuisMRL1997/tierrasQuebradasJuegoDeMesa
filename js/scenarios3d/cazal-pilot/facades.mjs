import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createSceneRandom } from '../random.mjs';

const stone = '#777679';
const trim = '#898480';
const iron = '#32383d';
const glass = '#1b2b37';
const masonry = ['#814d40', '#705c53', '#756c66', '#917565', '#654e49'];

export function createFacades(own) {
  const unit = own(new THREE.BoxGeometry());
  const material = (warm, faded) => own(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.83, transparent: faded, opacity: faded ? 0.18 : 1,
    depthWrite: !faded, emissive: warm ? '#a95318' : '#000000', emissiveIntensity: warm ? 0.48 : 1
  }));
  const solid = [material(false, false), material(true, false)];
  const faded = [material(false, true), material(true, true)];

  return function decorate(object, group) {
    const entry = object.type;
    if (entry !== 'building' && entry !== 'door') return;
    const [w, h, d] = object.size ?? (entry === 'door' ? [1, 1.5, 0.22] : [3, 4.2, 2.4]);
    const random = createSceneRandom(800 + Math.round(object.x * 871 + object.z * 421));
    const parts = [[], []];
    const box = (x, y, z, sx, sy, sz, color, warm = false) => {
      const part = unit.clone().scale(sx, sy, sz).translate(x, y, z);
      const tint = new THREE.Color(color);
      const colors = new Float32Array(part.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
      part.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      parts[Number(warm)].push(part);
    };
    const doorway = (face, at, width, height, active) => {
      const z = face * d / 2;
      box(at, height / 2, z + face * 0.025, width - 0.04, height, 0.06, '#463a31');
      box(at, height / 2 + 0.03, z + face * 0.061, width * 0.62, height * 0.73, 0.025, active ? '#614936' : '#3b4646');
      for (const side of [-1, 1]) {
        box(at + side * width / 2, height / 2, z + face * 0.064, 0.095, height, 0.16, stone);
      }
      box(at, height + 0.035, z + face * 0.082, width + 0.22, 0.12, 0.2, trim);
      box(at, 0.039, z + face * 0.122, width + 0.16, 0.078, 0.28, stone);
      box(at + width * 0.26, height * 0.48, z + face * 0.092, 0.039, 0.04, 0.04, '#b99660');
      if (active) {
        box(at, height * 0.83, z + face * 0.064, width * 0.62, 0.14, 0.03, '#daaa67', true);
        box(at, height * 0.83, z + face * 0.091, 0.025, 0.15, 0.03, iron);
      }
    };
    const window = (face, x, y, lit) => {
      const z = face * d / 2;
      box(x, y, z + face * 0.022, 0.39, 0.55, 0.06, lit ? '#c79759' : glass, lit);
      for (const side of [-1, 1]) {
        box(x + side * 0.205, y, z + face * 0.053, 0.063, 0.58, 0.115, stone);
      }
      box(x, y + 0.29, z + face * 0.048, 0.49, 0.09, 0.13, trim);
      box(x, y - 0.285, z + face * 0.06, 0.53, 0.084, 0.18, trim);
      box(x, y, z + face * 0.058, 0.029, 0.49, 0.024, iron);
      box(x, y - 0.035, z + face * 0.058, 0.39, 0.032, 0.025, iron);
      if (random() < 0.3) {
        for (const side of [-1, 1]) {
          box(x + side * 0.315, y, z + face * 0.046, 0.14, 0.48, 0.07, '#4e5855');
          box(x + side * 0.315, y - 0.082, z + face * 0.087, 0.14, 0.028, 0.026, iron);
        }
      }
    };

    if (entry === 'door') {
      doorway(1, 0, w * 0.8, h - 0.12, true);
      doorway(-1, 0, w * 0.8, h - 0.12, true);
    } else {
      const tint = masonry[Math.floor(random() * masonry.length)];
      box(0, h / 2, 0, w, h, d, tint);
      box(0, 0.145, 0, w + 0.11, 0.29, d + 0.13, stone);
      box(0, h - 0.12, 0, w + 0.12, 0.095, d + 0.14, stone);
      box(0, h + 0.055, 0, w + 0.23, 0.16, d + 0.24, '#3c414c');
      box(0, h + 0.147, 0, w - 0.19, 0.04, d - 0.19, '#53575e');
      for (let y = 1.28; y < h - 0.3; y += 1.4) {
        box(0, y, 0, w + 0.06, 0.063, d + 0.075, trim);
      }
      for (const face of [-1, 1]) {
        const columns = Math.max(2, Math.floor(w / 1.05));
        for (let y = 1.82; y < h - 0.35; y += 1.4) {
          for (let i = 0; i < columns; i++) {
            window(face, ((i + 0.5) / columns - 0.5) * w, y, random() < 0.27);
          }
        }
        for (const side of [-1, 1]) {
          const x = side * (w / 2 - 0.135);
          box(x, h / 2, face * (d / 2 + 0.018), 0.22, h - 0.24, 0.07, stone);
          for (let y = 0.39; y < h - 0.2; y += 0.35) {
            box(x, y, face * (d / 2 + 0.039), 0.32, 0.11, 0.09, trim);
          }
        }
        if (random() < 0.45) {
          const x = w * 0.32;
          box(x, h / 2, face * (d / 2 + 0.09), 0.065, h - 0.18, 0.067, iron);
          box(x, 0.23, face * (d / 2 + 0.13), 0.085, 0.12, 0.13, iron);
        }
        if (h < 3.5 || random() < 0.65) {
          doorway(face, -w / 4, 0.66, Math.min(1.12, h * 0.5), false);
        }
        if (face === 1 && w >= 4 && random() < 0.38) {
          box(w * 0.19, 1.59, d / 2 + 0.22, 0.042, 0.085, 0.46, iron);
          box(w * 0.19, 1.39, d / 2 + 0.37, 0.055, 0.29, 0.34, '#6a5032');
        }
      }
    }
    for (const child of group.children) if (child.isMesh) child.visible = false;
    for (const [index, pieces] of parts.entries()) {
      if (!pieces.length) continue;
      const geometry = own(mergeGeometries(pieces));
      for (const piece of pieces) piece.dispose();
      const mesh = new THREE.Mesh(geometry, solid[index]);
      mesh.userData.solidMaterial = solid[index];
      mesh.userData.fadedMaterial = faded[index];
      mesh.castShadow = index === 0;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  };
}
