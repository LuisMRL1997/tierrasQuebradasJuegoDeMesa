import * as THREE from 'three';

const SECTOR = 8;

export function batchStaticProps(root, groups, own) {
  const batches = new Map();
  for (const group of groups) {
    if (!group?.visible) continue;
    const { x, z } = group.position;
    const sector = `${Math.floor(x / SECTOR)}:${Math.floor(z / SECTOR)}`;
    for (const child of group.children) {
      if (!child.visible || !child.isMesh || !child.userData.solidMaterial
        || child.material !== child.userData.solidMaterial || child.material.transparent) continue;
      const key = `${sector}:${child.geometry.id}:${child.material.id}:${child.castShadow}:${child.receiveShadow}`;
      if (!batches.has(key)) batches.set(key, []);
      batches.get(key).push(child);
    }
  }
  const matrix = new THREE.Matrix4();
  for (const parts of batches.values()) {
    if (parts.length < 2) continue;
    const { geometry, material, castShadow, receiveShadow } = parts[0];
    const mesh = new THREE.InstancedMesh(geometry, material, parts.length);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parts.forEach((part, index) => {
      part.parent.updateMatrix();
      part.updateMatrix();
      mesh.setMatrixAt(index, matrix.multiplyMatrices(part.parent.matrix, part.matrix));
      part.removeFromParent();
    });
    mesh.computeBoundingSphere();
    own(mesh);
    root.add(mesh);
  }
}
