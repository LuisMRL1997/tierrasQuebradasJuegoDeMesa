import * as THREE from 'three';
import { createSceneRandom } from '../random.mjs';
import { stoneCanvases, streetTexturePeriod } from './textures.mjs';

const colors = { stone: '#828183', dirt: '#5c5040', water: '#446778' };

function surface(type, own) {
  if (type !== 'cobble' && type !== 'pavement') {
    return own(new THREE.MeshStandardMaterial({ color: colors[type] ?? '#747579', vertexColors: true }));
  }
  const images = stoneCanvases(document, type === 'pavement');
  const texture = (image, colorSpace) => {
    const item = own(new THREE.CanvasTexture(image));
    item.wrapS = item.wrapT = THREE.RepeatWrapping;
    item.colorSpace = colorSpace;
    item.anisotropy = 4;
    return item;
  };
  return own(new THREE.MeshStandardMaterial({
    map: texture(images.color, THREE.SRGBColorSpace),
    bumpMap: texture(images.relief, THREE.NoColorSpace),
    roughnessMap: texture(images.roughness, THREE.NoColorSpace),
    bumpScale: 0.038, roughness: 0.97, metalness: 0.08, vertexColors: true
  }));
}

export function buildStreetGround(root, cells, own) {
  const random = createSceneRandom(4907);
  const batches = new Map();
  const materials = new Map();
  for (const { x, z, width, depth, type, elevation } of cells) {
    const key = `${type}:${Math.floor(x / 12)}:${Math.floor(z / 12)}`;
    if (!batches.has(key)) batches.set(key, { type, positions: [], uv: [], colors: [], indices: [] });
    const batch = batches.get(key);
    const base = batch.positions.length / 3;
    const shade = 0.88 + random() * 0.12 + 0.07 * Math.sin(x * 0.43 + z * 0.51);
    for (const [dx, dz] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) {
      const px = x + dx * width / 2;
      const pz = z + dz * depth / 2;
      batch.positions.push(px, elevation - (type === 'water' ? 0.08 : 0), pz);
      batch.uv.push(px / streetTexturePeriod, pz / streetTexturePeriod);
      batch.colors.push(shade, shade, shade);
    }
    batch.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  for (const [key, batch] of batches) {
    const geometry = own(new THREE.BufferGeometry());
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(batch.positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(batch.uv, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(batch.colors, 3));
    geometry.setIndex(batch.indices);
    geometry.computeVertexNormals();
    if (!materials.has(batch.type)) materials.set(batch.type, surface(batch.type, own));
    const mesh = new THREE.Mesh(geometry, materials.get(batch.type));
    mesh.name = `cazal-ground:${key}`;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
