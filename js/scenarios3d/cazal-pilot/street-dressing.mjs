import * as THREE from 'three';
import { addDistrictEdges, dressAlley, dressClues, dressDisruptions } from './district-details.mjs';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { terrainAt } from '../collision.mjs';
import { curbLayout, streetClearance, streetGrates, streetPosts, wallNooks } from './street-layout.mjs';
import { radialCanvas } from './textures.mjs';
import { canvasTexture, industrialCanvas } from './industrial-textures.mjs';
import { dressPopulation } from './population.mjs';

export function dressStreet(root, map, own, streets, board) {
  const batches = new Map();
  const box = own(new THREE.BoxGeometry());
  const stone = own(new RoundedBoxGeometry(1, 1, 1, 1, 0.12));
  const post = own(new THREE.CylinderGeometry(0.36, 0.5, 1, 12));
  const sack = own(new THREE.SphereGeometry(0.5, 8, 6));
  const plane = own(new THREE.PlaneGeometry().rotateX(-Math.PI / 2));
  const standard = own(new THREE.MeshStandardMaterial({ roughness: 0.83 }));
  const wood = own(new THREE.MeshStandardMaterial({
    roughness: 0.86, map: canvasTexture(industrialCanvas(document, 'wood'), own)
  }));
  const iron = own(new THREE.MeshStandardMaterial({
    roughness: 0.73, metalness: 0.24, map: canvasTexture(industrialCanvas(document, 'iron'), own)
  }));
  const clear = streetClearance(map);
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
    if (board && y + h / 2 > 0.12) {
      const radius = Math.hypot(w, h * Math.sin(tilt), d) / 2;
      if (x + radius > board.x && x - radius < board.x + board.columns * board.cell
          && z + radius > board.z && z - radius < board.z + board.rows * board.cell) return;
    }
    const key = `${geometry.id}:${material.id}:${Math.floor(x / 16)}:${Math.floor(z / 16)}`;
    if (!batches.has(key)) batches.set(key, { geometry, material, items: [] });
    batches.get(key).items.push({ color, x, y, z, w, h, d, turn, tilt });
  };
  const block = (color, x, y, z, w, h, d, turn, tilt) => add(box, standard, color, x, y, z, w, h, d, turn, tilt);
  addDistrictEdges(map, streets, block);
  dressDisruptions(map, block);
  if (!board) dressClues(block);
  if (!board) dressPopulation(block,
    (...args) => add(stone, standard, ...args),
    (...args) => add(post, standard, ...args),
    (x, z) => terrainAt(map, x, z).elevation);
  const decalLayers = new Map([[shadow, 0.009], [damp, 0.013], [glow, 0.018]]);
  const patch = (material, x, z, w, d, turn = 0) => {
    add(plane, material, '#ffffff', x, terrainAt(map, x, z).elevation + decalLayers.get(material), z, w, 1, d, turn);
  };
  dressAlley(block, (...args) => patch(damp, ...args));
  const { curb, weeds } = curbLayout(map.size.width);
  for (const { x, z, length, shade } of curb) {
    if (z > 0 && Math.abs(x - 2.3) < 0.8) continue;
    const color = new THREE.Color('#787672').multiplyScalar(shade);
    if (clear(x, z, length / 2)) add(box, standard, color, x, 0.036, z, length, 0.085, 0.15);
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
  for (let x = -map.size.width / 2 + 1; x < map.size.width / 2; x += 2.8) {
    if (clear(x, 0, 0.6)) add(box, standard, '#aaa396', x, 0.004, 0, 0.98, 0.008, 0.065);
  }
  for (const x of [-22.4, 2.3, 24.1]) {
    for (let z = -1.65; z <= 1.8; z += 0.45) {
      if (clear(x, z, 0.27)) add(box, standard, '#b3aa98', x, 0.006, z, 0.86, 0.008, 0.2);
    }
  }
  for (const [x, z] of [[-16.3, 0.9], [5.2, -0.65], [22.4, 1.4]]) {
    if (!clear(x, z, 0.32)) continue;
    add(post, iron, '#716c64', x, 0.007, z, 0.54, 0.015, 0.54);
    for (let i = -2; i <= 2; i++) {
      block('#494744', x + i * 0.068, 0.017, z, 0.028, 0.006, 0.28);
    }
  }
  for (const { x, z, height, tilt, angle } of weeds) {
    if (!clear(x, z, 0.08)) continue;
    add(sack, standard, height > 0.1 ? '#596447' : '#465039', x, 0.018, z,
      0.07 + height * 0.48, 0.037 + height * 0.22, 0.064, angle, tilt * 0.3);
  }
  for (const [x, z] of streetPosts) {
    if (!clear(x, z, 0.08)) continue;
    add(post, iron, '#5b6268', x, 0.147, z, 0.1, 0.294, 0.1);
    add(sack, iron, '#8e8d83', x, 0.292, z, 0.073, 0.06, 0.073);
    patch(shadow, x, z, 0.35, 0.28);
  }
  for (const [x, z] of streetGrates) {
    if (!clear(x, z, 0.2)) continue;
    block('#2d2c2b', x, 0.011, z, 0.31, 0.018, 0.24);
    for (let i = -2; i <= 2; i++) {
      block('#76736d', x + i * 0.049, 0.022, z, 0.017, 0.019, 0.21);
    }
  }
  for (const { x, z, kind } of wallNooks) {
    if (!clear(x, z, 0.59)) continue;
    patch(shadow, x, z, 1.55, 0.72);
    if (kind === 'freight') {
      add(box, wood, '#927c61', x, 0.16, z, 0.35, 0.32, 0.34);
      for (const offset of [-0.12, 0.12]) {
        block('#846950', x + offset, 0.16, z + 0.179, 0.055, 0.32, 0.035);
      }
      add(post, iron, '#887464', x + 0.37, 0.2, z - 0.035, 0.3, 0.4, 0.3);
      add(post, standard, '#4b4b43', x + 0.37, 0.24, z - 0.035, 0.289, 0.044, 0.289);
      add(sack, standard, '#8b8063', x - 0.3, 0.058, z + 0.04, 0.31, 0.14, 0.24, 0.31);
    } else {
      for (const offset of [-0.38, 0.38]) block('#3b3c3c', x + offset, 0.16, z, 0.07, 0.32, 0.25);
      add(stone, wood, '#9b785b', x, 0.3, z, 0.95, 0.068, 0.3);
      add(stone, wood, '#96755d', x, 0.48, z + 0.13, 0.93, 0.22, 0.065);
      for (const offset of [-0.38, 0.38]) block('#45494a', x + offset, 0.395, z + 0.13, 0.05, 0.21, 0.045);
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
  const dummy = new THREE.Object3D();
  for (const { geometry, material, items } of batches.values()) {
    const mesh = own(new THREE.InstancedMesh(geometry, material, items.length));
    mesh.receiveShadow = [standard, wood, iron].includes(material);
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
