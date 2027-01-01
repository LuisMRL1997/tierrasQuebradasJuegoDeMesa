import * as THREE from 'three';
import { floorFinish, roomFloor } from './layout.mjs';
import { interiorCanvases } from './textures.mjs';

export function interiorMaterials(document, own) {
  const textures = new Map();
  const finishes = new Map();
  function texturePair(finish) {
    if (!textures.has(finish)) {
      const seed = [...finish].reduce((hash, letter) => hash * 31 + letter.charCodeAt(0), 841);
      const pair = interiorCanvases(document, finish, seed).map(canvas => {
        const texture = own(new THREE.CanvasTexture(canvas));
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.anisotropy = 4;
        return texture;
      });
      pair[0].colorSpace = THREE.SRGBColorSpace;
      textures.set(finish, pair);
    }
    return textures.get(finish);
  }
  return function finish(kind, color, base) {
    const key = `${kind}/${color}/${base?.uuid ?? ''}`;
    if (!finishes.has(key)) {
      const [map, relief] = texturePair(kind);
      const material = own(base?.clone() ?? new THREE.MeshStandardMaterial());
      material.color.set(color);
      material.setValues({
        map, bumpMap: relief, roughnessMap: relief,
        bumpScale: kind === 'brick' ? .055 : kind === 'paper' ? .003 : .025,
        roughness: kind === 'metal' ? .77 : 1
      });
      const faded = own(material.clone());
      faded.setValues({ transparent: true, opacity: .18, depthWrite: false });
      finishes.set(key, [material, faded]);
    }
    return finishes.get(key);
  };
}

export function interiorGround(root, cells, id, profile, finish, own) {
  const batches = new Map();
  for (const cell of roomFloor(cells, profile.rooms)) {
    const [kind, color] = floorFinish(id, profile, cell);
    const material = finish(kind, color)[0];
    if (!batches.has(material)) batches.set(material, { positions: [], uv: [], indices: [] });
    const { positions, uv, indices } = batches.get(material);
    const index = positions.length / 3;
    for (const [dx, dz] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) {
      const x = cell.x + dx * cell.width / 2;
      const z = cell.z + dz * cell.depth / 2;
      positions.push(x, cell.elevation, z);
      uv.push(x / 2.4, z / 2.4);
    }
    indices.push(index, index + 1, index + 2, index, index + 2, index + 3);
  }
  for (const [material, { positions, uv, indices }] of batches) {
    const geometry = own(new THREE.BufferGeometry());
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'interior-arena-floor';
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
