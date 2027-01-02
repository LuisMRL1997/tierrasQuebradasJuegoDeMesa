import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const ring = [
  [0, 0.98], [0.16, 0.94], [0.34, 0.67], [0.47, 0.87], [0.67, 0.73],
  [0.77, 1], [0.91, 0.76], [1, 0.27], [1, -0.36], [0.88, -0.84],
  [0.71, -0.95], [0.51, -0.69], [0.31, -0.83], [0.14, -0.93], [0, -0.98]
];

function rockWall([width, height, depth], phase) {
  const segments = Math.ceil(width * 5);
  const xyz = [], color = [], uv = [], indices = [];
  for (let j = 0; j <= segments; j++) {
    const x = width * (j / segments - 0.5);
    const rise = Math.sin(x * 1.7 + phase) * 0.16 + Math.sin(x * 4.1 + phase) * 0.075;
    for (const [level, ridge] of ring) {
      const fault = Math.sin(x * 2.7 + phase + level * 4) * 0.095
        + Math.cos(x * 6.8 - level * 9) * 0.06;
      const y = level * (height * 0.93 + rise) + Math.sin(x * 0.9 + phase) * 0.08 * level;
      const z = (ridge + fault) * depth * 0.48;
      const shade = 0.55 + level * 0.34 + fault;
      const tip = j === 0 || j === segments ? Math.sign(x) * (0.06 + Math.sin(level * 5 + phase) * 0.06) : 0;
      xyz.push(x + tip, y, z);
      uv.push((x + phase * 1.4) / 3.4, y / 2.4 + z * 0.21);
      color.push(shade * 0.94, shade, shade * 1.08);
    }
  }
  const stride = ring.length;
  for (let j = 0; j < segments; j++) {
    for (let i = 0; i < stride - 1; i++) {
      const a = j * stride + i, b = a + stride;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  for (const side of [-1, 1]) {
    const end = side < 0 ? 0 : segments * stride;
    const cap = xyz.length / 3;
    xyz.push(side * (width / 2 + 0.16), height * 0.44, 0);
    color.push(0.66, 0.67, 0.72);
    uv.push(phase * 0.7, height * 0.18);
    for (let i = 0; i < stride; i++) {
      const offset = (end + i) * 3;
      const [x, y, z] = xyz.slice(offset, offset + 3);
      xyz.push(x, y, z);
      color.push(...color.slice(offset, offset + 3));
      uv.push(phase * 0.7 + z * 0.61, y * 0.48);
      const a = cap + 1 + i, b = cap + 1 + (i + 1) % stride;
      indices.push(...(side < 0 ? [cap, a, b] : [cap, b, a]));
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function mineralSpire() {
  const geometry = new THREE.CylinderGeometry(0, 0.48, 1, 9, 5);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const step = (0.5 - y) * 5;
    const factor = 0.9 + 0.2 * Math.cos(step * 0.9) + Math.sin(Math.atan2(z, x) * 3) * 0.09;
    position.setXYZ(i, x * factor + Math.sin(step * 0.55) * 0.082, y, z * factor);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function bakeParts(group, spire) {
  const parts = group.children.map(part => {
    const original = part.geometry.type === 'ConeGeometry' ? spire : part.geometry;
    const piece = original.index ? original.toNonIndexed() : original.clone();
    part.updateMatrix();
    piece.applyMatrix4(part.matrix);
    const { position } = piece.attributes;
    const color = [], uv = [];
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      const shade = 0.7 + Math.sin(x * 4 + z * 6 + y * 2) * 0.12;
      color.push(shade, shade * 1.05, shade * 1.04);
      uv.push(x * 0.8 + z * 0.38, y * 0.55 + z * 0.53);
    }
    piece.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    piece.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return piece;
  });
  const merged = mergeGeometries(parts);
  for (const piece of parts) piece.dispose();
  return merged;
}

export function caveFormations(materials, own) {
  let spire;
  return (object, group) => {
    if (!['pared_roca', 'estalactita', 'estalagmita', 'roca_suelta'].includes(object.type)) return;
    const wall = object.type === 'pared_roca';
    spire ??= own(mineralSpire());
    const geometry = wall ? rockWall(object.size, object.x * 0.32 + object.z * 0.51) : bakeParts(group, spire);
    group.clear();
    const [solid, faded] = materials('wall');
    const mesh = new THREE.Mesh(own(geometry), solid);
    mesh.userData.solidMaterial = solid;
    mesh.userData.fadedMaterial = faded;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
}
