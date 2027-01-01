import * as THREE from 'three';
import { createSceneRandom } from '../random.mjs';
import { streetFires } from './street-layout.mjs';

export function dressBonfires({ root, own, add, block, patch, shadow, glow, elevationAt, clear, stone, standard }) {
  const drum = own(new THREE.CylinderGeometry(0.96, 1, 1, 16, 1, true));
  const tongues = own(new THREE.SphereGeometry(0.5, 9, 7));
  const vertices = tongues.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const y = vertices.getY(i);
    const taper = 0.88 - y * 0.5;
    vertices.setXYZ(i, vertices.getX(i) * taper + y * y * 0.36, y, vertices.getZ(i) * taper);
  }
  const rim = own(new THREE.TorusGeometry(1, 0.075, 4, 10).rotateX(-Math.PI / 2));
  const metal = own(new THREE.MeshStandardMaterial({ color: '#4b403b', roughness: 0.92, side: THREE.DoubleSide }));
  const fire = own(new THREE.MeshBasicMaterial());
  const random = createSceneRandom(2773);
  for (const { x, z, barrel } of streetFires) {
    if (!clear(x, z, barrel ? 0.28 : 0.44)) continue;
    const base = elevationAt(x, z);
    const bed = base + (barrel ? 0.43 : 0.11);
    if (barrel) {
      add(drum, metal, '#ffffff', x, base + 0.23, z, 0.24, 0.46, 0.24);
      for (const y of [0.13, 0.45]) add(rim, metal, '#ada6a0', x, base + y, z, 0.234, 0.27, 0.234);
    } else {
      const phase = random() * Math.PI;
      for (let i = 0; i < 9; i++) {
        const angle = i * Math.PI * 2 / 9 + phase;
        add(stone, standard, i % 2 ? '#57504b' : '#68615b', x + 0.32 * Math.cos(angle), base + 0.044,
          z + 0.32 * Math.sin(angle), 0.185, 0.10 + random() * 0.045, 0.145, -angle);
      }
    }
    add(tongues, fire, '#9d3720', x, bed, z, barrel ? 0.41 : 0.51, 0.10, barrel ? 0.41 : 0.51);
    for (let i = 0; i < 4; i++) {
      const offset = (i - 1.5) * 0.075;
      block('#342720', x + offset, bed + 0.022, z, 0.047, 0.045, barrel ? 0.32 : 0.44);
      const height = 0.29 + random() * 0.28;
      add(tongues, fire, i % 2 ? '#f37a24' : '#e05220', x + offset, bed + height * 0.4, z,
        0.19, height, 0.18, random() * 6.28, (random() - 0.5) * 0.45);
      add(tongues, fire, i % 2 ? '#ffd66f' : '#ffaf42', x + offset, bed + 0.09, z + 0.05,
        0.115, height * 0.58, 0.12);
      add(tongues, fire, '#ffc172', x + offset, bed + 0.60 + random() * 0.21,
        z + (random() - 0.5) * 0.27, 0.024, 0.042, 0.024);
    }
    patch(shadow, x, z, barrel ? 1.10 : 1.37, 1.12);
    patch(glow, x, z, 4.25, 3.65);
    const light = own(new THREE.PointLight('#ffa85d', barrel ? 4.4 : 5.1, 5, 1.65));
    light.position.set(x, bed + 0.55, z);
    root.add(light);
  }
}
