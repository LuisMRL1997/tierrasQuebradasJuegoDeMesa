import * as THREE from 'three';
import { canvasTexture } from '../cazal-pilot/industrial-textures.mjs';
import { dryGround } from '../cazal-pilot/water-layout.mjs';
import { channelCutouts } from './layout.mjs';
import { sewerCanvas } from './textures.mjs';

export function sewerMaterials(own) {
  const texture = (kind, linear = false) => {
    const item = canvasTexture(sewerCanvas(document, kind), own, linear);
    item.wrapS = item.wrapT = THREE.RepeatWrapping;
    return item;
  };
  const concrete = own(new THREE.MeshStandardMaterial({
    map: texture('concrete'), bumpMap: texture('relief', true), bumpScale: 0.04, roughness: 0.8
  }));
  const faded = own(concrete.clone());
  faded.setValues({ transparent: true, opacity: 0.24, depthWrite: false });
  const waterMap = texture('water');
  return {
    concrete,
    faded,
    steel: own(new THREE.MeshStandardMaterial({ map: texture('steel'), metalness: 0.45, roughness: 0.61 })),
    sludge: own(new THREE.MeshStandardMaterial({ map: texture('sludge'), roughness: 0.78 })),
    water: own(new THREE.MeshStandardMaterial({
      map: waterMap, emissiveMap: waterMap, emissive: '#aac651', emissiveIntensity: 0.67,
      roughness: 0.24, metalness: 0.08
    }))
  };
}

export function sewerGround(root, cells, water, material, own) {
  const positions = [];
  const uv = [];
  const indices = [];
  for (const { x, z, width, depth, elevation } of dryGround(cells, channelCutouts(water))) {
    const base = positions.length / 3;
    for (const [dx, dz] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) {
      const px = x + dx * width / 2;
      const pz = z + dz * depth / 2;
      positions.push(px, elevation, pz);
      uv.push(px / 2.8, pz / 2.8);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geometry = own(new THREE.BufferGeometry());
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'sewer-ground';
  root.add(mesh);
}

export function dressWater(root, zones, materials, own) {
  const box = own(new THREE.BoxGeometry(1, 1, 1));
  const flat = own(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const round = own(new THREE.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2));
  for (const zone of zones) {
    const { x, z, width, depth, angle, elevation, canal } = zone;
    const group = new THREE.Group();
    group.position.set(x, elevation, z);
    group.rotation.y = angle;
    root.add(group);
    const add = (geometry, material, x, y, z, w, h, d) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, d);
      group.add(mesh);
    };
    if (canal) {
      add(box, materials.sludge, 0, -0.29, 0, width, 0.075, depth);
      for (const side of [-1, 1]) {
        add(box, materials.sludge, side * width * 0.47, -0.14, 0, width * 0.06, 0.28, depth);
        add(box, materials.concrete, side * width * 0.46, 0.012, 0, width * 0.10, 0.07, depth);
        add(box, materials.sludge, 0, -0.14, side * (depth / 2 - 0.015), width, 0.28, 0.03);
      }
      add(flat, materials.water, 0, -0.14, 0, width * 0.90, 1, depth);
    } else {
      add(round, materials.sludge, 0, 0.006, 0, width, 1, depth);
      add(round, materials.water, 0, 0.01, 0, width * 0.83, 1, depth * 0.81);
    }
  }
}
