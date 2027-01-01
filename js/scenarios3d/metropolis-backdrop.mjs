import * as THREE from 'three';
import { metropolisLayout } from './metropolis-layout.mjs';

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
