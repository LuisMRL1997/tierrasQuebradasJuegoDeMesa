import * as THREE from 'three';
import { terrainAt } from '../collision.mjs';
import { dressBonfires } from './bonfires.mjs';
import { curbLayout, streetGrates, streetPosts, wallNooks } from './street-layout.mjs';
import { radialCanvas } from './textures.mjs';

export function dressStreet(root, map, own) {
  const batches = new Map();
  const box = own(new THREE.BoxGeometry());
  const post = own(new THREE.CylinderGeometry(0.36, 0.5, 1, 8));
  const sack = own(new THREE.IcosahedronGeometry(0.5, 1));
  const plane = own(new THREE.PlaneGeometry().rotateX(-Math.PI / 2));
  const standard = own(new THREE.MeshStandardMaterial({ roughness: 0.83 }));
  const decal = (inner, outer, additive = false) => {
    const image = own(new THREE.CanvasTexture(radialCanvas(document, inner, outer)));
    image.colorSpace = THREE.SRGBColorSpace;
    return own(new THREE.MeshBasicMaterial({
      map: image, transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2
    }));
  };
  const shadow = decal('#16121994', '#16121900');
  const glow = decal('#c47b3264', '#b1672400', true);
  const damp = decal('#232a354b', '#21232a00');
  const add = (geometry, material, color, x, y, z, w, h, d, turn = 0, tilt = 0) => {
    const key = `${geometry.id}:${material.id}`;
    if (!batches.has(key)) batches.set(key, { geometry, material, items: [] });
    batches.get(key).items.push({ color, x, y, z, w, h, d, turn, tilt });
  };
  const block = (color, x, y, z, w, h, d) => add(box, standard, color, x, y, z, w, h, d);
  const patch = (material, x, z, w, d, turn = 0) => {
    add(plane, material, '#ffffff', x, terrainAt(map, x, z).elevation + 0.012, z, w, 1, d, turn);
  };
  const { curb, weeds } = curbLayout();
  for (const { x, z, length, shade } of curb) {
    const color = new THREE.Color('#787672').multiplyScalar(shade);
    block(color, x, 0.036, z, length, 0.085, 0.15);
  }
  for (const z of [-2.02, 2.22]) {
    for (const [x, w, d] of [[-9.4, 5.4, 0.51], [-4.6, 5, 0.42], [0, 5.6, 0.54], [6.1, 7.2, 0.45], [10.6, 2.6, 0.52]]) {
      patch(shadow, x, z, w, d);
    }
  }
  for (const [x, z, w, d, turn] of [[-5.1, -1.64, 1.85, 0.68, 0.12], [1.1, 0.83, 0.91, 0.49, -0.32],
    [5.9, 1.7, 1.6, 0.57, -0.12], [-1.8, -1.9, 1.21, 0.57, 0.15]]) {
    patch(damp, x, z, w, d, turn);
  }
  for (const { x, z, height, tilt, angle } of weeds) {
    add(box, standard, height > 0.1 ? '#596447' : '#465039', x, height / 2, z, 0.013, height, 0.015, angle, tilt);
  }
  for (const [x, z] of streetPosts) {
    add(post, standard, '#414548', x, 0.147, z, 0.1, 0.294, 0.1);
    add(post, standard, '#777067', x, 0.29, z, 0.073, 0.038, 0.073);
    patch(shadow, x, z, 0.35, 0.28);
  }
  for (const [x, z] of streetGrates) {
    block('#2d2c2b', x, 0.011, z, 0.31, 0.018, 0.24);
    for (let i = -2; i <= 2; i++) {
      block('#76736d', x + i * 0.049, 0.022, z, 0.017, 0.019, 0.21);
    }
  }
  for (const { x, z, kind } of wallNooks) {
    patch(shadow, x, z, 1.55, 0.72);
    if (kind === 'freight') {
      block('#695240', x, 0.16, z, 0.35, 0.32, 0.34);
      for (const offset of [-0.12, 0.12]) {
        block('#846950', x + offset, 0.16, z + 0.179, 0.055, 0.32, 0.035);
      }
      add(post, standard, '#655042', x + 0.37, 0.2, z - 0.035, 0.3, 0.4, 0.3);
      add(post, standard, '#4b4b43', x + 0.37, 0.24, z - 0.035, 0.289, 0.044, 0.289);
      add(sack, standard, '#8b8063', x - 0.3, 0.058, z + 0.04, 0.31, 0.14, 0.24, 0.31);
    } else if (kind === 'bench') {
      for (const offset of [-0.38, 0.38]) block('#3b3c3c', x + offset, 0.16, z, 0.07, 0.32, 0.25);
      block('#86634a', x, 0.3, z, 0.95, 0.068, 0.3);
      block('#775941', x, 0.48, z - 0.13, 0.93, 0.22, 0.065);
      block('#654b39', x - 0.73, 0.71, z - 0.18, 0.32, 0.4, 0.074);
      block('#baaa80', x - 0.73, 0.71, z - 0.131, 0.228, 0.29, 0.026);
    } else {
      block('#41484c', x, 0.43, z, 1.17, 0.035, 0.058);
      for (let i = -3; i <= 3; i++) {
        add(post, standard, '#44494d', x + i * 0.16, 0.24, z, 0.046, 0.48, 0.046);
      }
    }
  }
  for (const { x, z, type, size, rotation = 0 } of map.objects) {
    if (type === 'building') {
      const [w, , d] = size ?? [3, 4.2, 2.4];
      patch(shadow, x, z, w + 1.6, d + 1.3, rotation * Math.PI / 180);
    } else if (type === 'street_lantern') {
      patch(shadow, x, z, 0.7, 0.56);
    } else if (type === 'door') {
      patch(glow, x, z + 0.35, 1.52, 1.23);
    }
  }
  dressBonfires({ root, own, add, block, patch, shadow, glow, elevationAt: (x, z) => terrainAt(map, x, z).elevation });
  const dummy = new THREE.Object3D();
  for (const { geometry, material, items } of batches.values()) {
    const mesh = own(new THREE.InstancedMesh(geometry, material, items.length));
    mesh.receiveShadow = material === standard;
    mesh.renderOrder = material === glow ? 2 : 1;
    items.forEach(({ color, x, y, z, w, h, d, turn, tilt }, index) => {
      dummy.position.set(x, y, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.set(0, turn, tilt);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      mesh.setColorAt(index, new THREE.Color(color));
    });
    root.add(mesh);
  }
}
