import * as THREE from 'three';
import { createSceneRandom } from '../random.mjs';
import { stoneCanvases, streetTexturePeriod } from './textures.mjs';
import { canvasTexture, industrialCanvas } from './industrial-textures.mjs';

const colors = { stone: '#828183', dirt: '#5c5040' };

function surface(type, own) {
  if (type !== 'cobble' && type !== 'pavement' && type !== 'stone') {
    return own(new THREE.MeshStandardMaterial({ color: colors[type] ?? '#747579', vertexColors: true }));
  }
  const kind = type === 'cobble' ? 'asphalt' : 'concrete';
  const images = type === 'stone' ? stoneCanvases(document, true)
    : Object.fromEntries(['color', 'relief', 'roughness'].map(channel => [channel, industrialCanvas(document, kind, channel)]));
  const texture = (image, linear) => {
    const item = canvasTexture(image, own, linear);
    item.wrapS = item.wrapT = THREE.RepeatWrapping;
    return item;
  };
  return own(new THREE.MeshStandardMaterial({
    map: texture(images.color),
    bumpMap: texture(images.relief, true),
    roughnessMap: texture(images.roughness, true),
    bumpScale: 0.018, roughness: 0.96, metalness: 0.04, vertexColors: true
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
      batch.positions.push(px, elevation, pz);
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
