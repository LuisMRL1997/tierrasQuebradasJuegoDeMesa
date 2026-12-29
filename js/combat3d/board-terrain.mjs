import * as THREE from 'three';
import { tileHighlight } from './tile-highlights.mjs';

const moods = {
  ruin: [0x42504a, 0x69796a], pipe: [0x51473e, 0x987653],
  pillar: [0x504b49, 0x9a8a70], forge: [0x58382d, 0xbf6945],
  monolith: [0x374664, 0x6579aa]
};
const highlights = {
  move: 0x46c292, target: 0xeea23f, pending: 0xffe6a3, area: 0xe8ac57, grass: 0x789a57
};

export function createTerrain() {
  const group = new THREE.Group();
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const floor = new Map();
  const surfaces = new Map();
  let mood;

  function material(color) {
    if (!surfaces.has(color)) surfaces.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
    return surfaces.get(color);
  }

  function block(x, height, y, width, depth, elevation, surface) {
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.position.set(x, elevation, y);
    mesh.scale.set(width, height, depth);
    group.add(mesh);
    return mesh;
  }

  function setBoard(tiles, arena, bounds) {
    group.clear();
    floor.clear();
    mood = moods[arena.wallKind] ?? moods.pillar;
    const width = bounds.maxX - bounds.minX;
    const depth = bounds.maxY - bounds.minY;
    const x = (bounds.minX + bounds.maxX) / 2;
    const y = (bounds.minY + bounds.maxY) / 2;
    block(x, 0.3, y, width + 0.16, depth + 0.16, -0.28, material(0x222328));
    block(x, 0.05, y, width + 0.19, depth + 0.19, -0.14, material(mood[1]));
    for (const tile of tiles) {
      const mesh = block(tile.x, 0.13, tile.y, 0.96, 0.96, -0.065, material(mood[0]));
      mesh.userData.tile = tile.key;
      floor.set(tile.key, mesh);
      if (tile.wall) {
        const pillar = arena.wallKind === 'pillar' || arena.wallKind === 'monolith';
        const height = pillar ? 0.78 : 0.42 + ((tile.x + tile.y) % 3) * 0.09;
        const wall = block(tile.x, height, tile.y, pillar ? 0.56 : 0.81, 0.76, height / 2, material(mood[1]));
        wall.userData.tile = tile.key;
        block(tile.x, 0.11, tile.y, 0.66, 0.62, height, material(mood[0])).userData.tile = tile.key;
      }
    }
  }

  function update(tiles, projected) {
    for (const tile of tiles.values()) {
      const light = tileHighlight(tile.button);
      const base = new THREE.Color(mood[0]).multiplyScalar((tile.x + tile.y) % 2 ? 1.08 : 0.89).getHex();
      floor.get(tile.key).material = material(highlights[light] ?? base);
      if (projected) projected(tile, light);
    }
  }

  return {
    group, setBoard, update,
    dispose() {
      geometry.dispose();
      for (const surface of surfaces.values()) surface.dispose();
    }
  };
}
