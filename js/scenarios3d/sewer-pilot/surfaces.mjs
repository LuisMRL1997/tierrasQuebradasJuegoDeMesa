import * as THREE from 'three';
import { canvasTexture } from '../cazal-pilot/industrial-textures.mjs';
import { dryGround } from '../cazal-pilot/water-layout.mjs';
import { waterDepth } from './layout.mjs';
import { sewerCanvas } from './textures.mjs';

export function sewerMaterials(own) {
  const texture = (kind, linear = false) => {
    const item = canvasTexture(sewerCanvas(document, kind), own, linear);
    item.wrapS = item.wrapT = THREE.RepeatWrapping;
    return item;
  };
  const concrete = own(new THREE.MeshStandardMaterial({
    map: texture('concrete'), bumpMap: texture('relief', true), bumpScale: 0.027,
    roughnessMap: texture('roughness', true), roughness: 0.94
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
      map: waterMap, emissiveMap: waterMap, emissive: '#819f8c', emissiveIntensity: 0.54,
      roughness: 0.24, metalness: 0.15
    }))
  };
}

export function sewerGround(root, cells, cutouts, material, own) {
  const positions = [];
  const uv = [];
  const indices = [];
  for (const { x, z, width, depth, elevation } of dryGround(cells, cutouts)) {
    const base = positions.length / 3;
    for (const [dx, dz] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) {
      const px = x + dx * width / 2;
      const pz = z + dz * depth / 2;
      positions.push(px, elevation, pz);
      uv.push(px / 1.8, pz / 1.8);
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
  return mesh;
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
      for (const side of [-1, 1]) {
        add(box, materials.sludge, side * width * 0.47, -waterDepth / 2, 0, width * 0.06, waterDepth * 1.9, depth);
        add(box, materials.concrete, side * width * 0.46, 0.012, 0, width * 0.10, 0.07, depth);
      }
      add(flat, materials.water, 0, -waterDepth, 0, width, 1, depth);
    } else {
      add(round, materials.sludge, 0, 0.006, 0, width, 1, depth);
      add(round, materials.water, 0, 0.01, 0, width * 0.83, 1, depth * 0.81);
    }
  }
}

export function dressGrates(root, grates, materials, own) {
  if (!grates.length) return;
  const bars = [];
  for (const grate of grates) {
    const { width, depth, height } = grate;
    const frame = 0.055;
    const add = (x, z, w, d, h, y = 0) => bars.push({ grate, x, z, w, d, h, y });
    for (const side of [-1, 1]) {
      add(side * (width - frame) / 2, 0, frame, depth, height);
      add(0, side * (depth - frame) / 2, width - 2 * frame, frame, height);
    }
    const longitudinal = Math.ceil(width / 0.13);
    const transverse = Math.ceil(depth / 0.34);
    for (let i = 1; i < longitudinal; i++) {
      add(width * (i / longitudinal - 0.5), 0, 0.032, depth - 2 * frame, height);
    }
    for (let i = 1; i < transverse; i++) {
      add(0, depth * (i / transverse - 0.5), width - 2 * frame, 0.025, height * 0.69, -0.009);
    }
  }
  const mesh = own(new THREE.InstancedMesh(own(new THREE.BoxGeometry()), materials.steel, bars.length));
  mesh.name = 'sewer-grates';
  const dummy = new THREE.Object3D();
  bars.forEach(({ grate, x, z, w, d, h, y }, i) => {
    const { angle, elevation, height } = grate;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    dummy.position.set(grate.x + x * c + z * s, elevation + height / 2 + y, grate.z + z * c - x * s);
    dummy.rotation.y = angle;
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  const plane = own(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const water = own(new THREE.InstancedMesh(plane, materials.water, grates.length));
  water.name = 'sewer-grate-water';
  grates.forEach(({ x, z, elevation, angle, width, depth }, i) => {
    dummy.position.set(x, elevation - waterDepth, z);
    dummy.rotation.y = angle;
    dummy.scale.set(width, 1, depth);
    dummy.updateMatrix();
    water.setMatrixAt(i, dummy.matrix);
  });
  root.add(water, mesh);
}
