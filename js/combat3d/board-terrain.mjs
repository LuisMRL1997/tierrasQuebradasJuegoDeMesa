import * as THREE from 'three';
import { tileHighlight } from './tile-highlights.mjs';

const moods = {
  ruin: [0x42504a, 0x69796a], pipe: [0x51473e, 0x987653],
  pillar: [0x504b49, 0x9a8a70], forge: [0x58382d, 0xbf6945],
  monolith: [0x374664, 0x6579aa]
};
const highlights = {
  move: 0x46c292, target: 0xeea23f, pending: 0xffe6a3, area: 0xe8ac57, grass: 0x789a57, path: 0x67d8ff
};

export function createTerrain() {
  const group = new THREE.Group();
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const floor = new Map();
  const surfaces = new Map();
  const grid = new THREE.Group();
  const lines = new THREE.LineBasicMaterial({ color: 0xf4e3bd, transparent: true, depthWrite: false });
  const outline = new THREE.BufferGeometry();
  let overlay = false;
  let blocked = new Set();
  let mood;
  // Marco de la casilla enfocada con teclado; se ve aunque la tape una figura o un muro.
  const frame = new THREE.RingGeometry(0.52, 0.66, 4, 1, Math.PI / 4);
  const ink = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true });
  const cursor = new THREE.Mesh(frame, ink);
  cursor.rotation.x = -Math.PI / 2;
  cursor.renderOrder = 10;
  cursor.visible = false;

  function setCursor(tile) {
    cursor.visible = Boolean(tile);
    if (tile) cursor.position.set(tile.x, 0.05, tile.y);
  }

  function veil(color, opacity) {
    const key = `${color}:${opacity}`;
    if (!surfaces.has(key)) {
      surfaces.set(key, new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false }));
    }
    return surfaces.get(key);
  }

  function setGrid(mode) {
    grid.visible = mode !== 'off';
    lines.opacity = mode === 'full' ? 0.75 : 0.24;
  }
  setGrid('discreet');

  function drawGrid(tiles) {
    const points = tiles.flatMap(({ x, y }) => {
      const [left, right, top, bottom] = [x - 0.5, x + 0.5, y - 0.5, y + 0.5];
      return [left, top, right, top, right, top, right, bottom,
        right, bottom, left, bottom, left, bottom, left, top];
    });
    const positions = [];
    for (let index = 0; index < points.length; index += 2) positions.push(points[index], 0.016, points[index + 1]);
    outline.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    outline.computeBoundingSphere();
    grid.clear();
    grid.add(new THREE.LineSegments(outline, lines));
  }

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

  // Con escenario («themed») las casillas son un velo sobre su suelo y «props» ya tiene pieza propia.
  function setBoard(tiles, arena, bounds, { themed = false, props = new Set() } = {}) {
    overlay = themed;
    blocked = new Set(tiles.filter(tile => tile.wall).map(tile => tile.key));
    group.clear();
    drawGrid(tiles);
    floor.clear();
    mood = moods[arena.wallKind] ?? moods.pillar;
    const width = bounds.maxX - bounds.minX;
    const depth = bounds.maxY - bounds.minY;
    const x = (bounds.minX + bounds.maxX) / 2;
    const y = (bounds.minY + bounds.maxY) / 2;
    if (!overlay) {
      block(x, 0.3, y, width + 0.16, depth + 0.16, -0.28, material(0x222328));
      block(x, 0.05, y, width + 0.19, depth + 0.19, -0.14, material(mood[1]));
    }
    for (const tile of tiles) {
      const mesh = overlay
        ? block(tile.x, 0.012, tile.y, 0.94, 0.94, 0.008, veil(0, 0))
        : block(tile.x, 0.13, tile.y, 0.96, 0.96, -0.065, material(mood[0]));
      mesh.userData.tile = tile.key;
      floor.set(tile.key, mesh);
      if (tile.wall && !(overlay && props.has(tile.key))) {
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
      let surface = material(highlights[light] ?? base);
      if (overlay) {
        if (highlights[light]) surface = veil(highlights[light], 0.5);
        else surface = blocked.has(tile.key) ? veil(0x160d0a, 0.55) : veil(0, 0);
      }
      floor.get(tile.key).material = surface;
      if (projected) projected(tile, light);
    }
  }

  return {
    group, grid, cursor, setBoard, setGrid, setCursor, update,
    dispose() {
      geometry.dispose();
      outline.dispose();
      lines.dispose();
      frame.dispose();
      ink.dispose();
      for (const surface of surfaces.values()) surface.dispose();
    }
  };
}
