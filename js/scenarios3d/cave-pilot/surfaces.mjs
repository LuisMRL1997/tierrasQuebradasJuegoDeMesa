import * as THREE from 'three';
import { cavePixels } from './textures.mjs';

export function caveMaterials(own, size = 512) {
  const cache = new Map();
  function texture(data, color) {
    const map = own(new THREE.DataTexture(data, size, size));
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.anisotropy = 4;
    if (color) map.colorSpace = THREE.SRGBColorSpace;
    map.needsUpdate = true;
    return map;
  }
  return kind => {
    if (!cache.has(kind)) {
      const { color, surface } = cavePixels(kind, size);
      const map = texture(color, true);
      const bumpMap = texture(surface, false);
      const solid = own(new THREE.MeshStandardMaterial({
        map, bumpMap, roughnessMap: bumpMap, roughness: 1,
        bumpScale: kind === 'wall' ? 0.12 : kind === 'floor' ? 0.09 : 0.065,
        metalness: kind === 'water' ? 0.26 : 0.03, vertexColors: true,
        ...(kind === 'water' && { emissive: '#123435', emissiveIntensity: 0.29 })
      }));
      const faded = own(solid.clone());
      faded.transparent = true;
      faded.opacity = 0.19;
      faded.depthWrite = false;
      cache.set(kind, [solid, faded]);
    }
    return cache.get(kind);
  };
}

function mesh(root, positions, colors, uvs, indices, material, own) {
  const geometry = own(new THREE.BufferGeometry());
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const result = new THREE.Mesh(geometry, material);
  root.add(result);
  return result;
}

export function caveGround(root, cells, material, own, halfWidth, halfDepth) {
  const positions = [], colors = [], uvs = [], indices = [];
  for (const { x, z, width, depth, elevation } of cells) {
    const start = positions.length / 3;
    for (const [dx, dz] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) {
      const px = x + dx * width / 2, pz = z + dz * depth / 2;
      const boundary = Math.min(halfWidth - Math.abs(px), halfDepth - Math.abs(pz));
      const path = Math.exp(-Math.pow((px + Math.sin(pz * 0.31) * 1.6) / 3.7, 2));
      const edge = THREE.MathUtils.smoothstep(boundary, 0, 1.2);
      const shade = edge * (0.43 + path * 0.42 + Math.sin(px * 0.5 + pz * 0.4) * 0.12);
      positions.push(px, elevation, pz);
      colors.push(shade * (1 + path * 0.13), shade, shade * (1.05 - path * 0.19));
      uvs.push(px / 3.8, pz / 3.8);
    }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  return mesh(root, positions, colors, uvs, indices, material, own);
}

export function cavePool(group, [width, , depth], material, own, height = 0.026) {
  const positions = [0, height, 0], colors = [0.42, 0.64, 0.6], uvs = [0.5, 0.5], indices = [];
  const steps = 48;
  for (let ring = 1; ring <= 3; ring++) {
    for (let i = 0; i < steps; i++) {
      const theta = i * Math.PI * 2 / steps;
      const radius = (0.88 + 0.085 * Math.sin(theta * 3 + 1) + 0.045 * Math.cos(theta * 7)) * ring / 3;
      const x = Math.cos(theta) * radius, z = Math.sin(theta) * radius;
      const bank = ring === 3;
      positions.push(x * width / 2, bank ? height / 26 : height, z * depth / 2);
      colors.push(...(bank ? [0.32, 0.36, 0.26] : ring === 2 ? [0.68, 1, 0.82] : [0.55, 0.77, 0.8]));
      uvs.push(x * 0.9 + 0.5, z * 0.9 + 0.5);
      const a = 1 + (ring - 1) * steps + i, b = 1 + (ring - 1) * steps + (i + 1) % steps;
      if (ring === 1) indices.push(0, b, a);
      else indices.push(a - steps, b - steps, a, b - steps, b, a);
    }
  }
  return mesh(group, positions, colors, uvs, indices, material, own);
}
