// Señales sobre el escenario: puntos de interés y cuadrícula táctica. Solo dibuja.
import * as THREE from 'three';
import { terrainAt } from '../scenarios3d/collision.mjs';
import { cellToWorld } from '../scenarios3d/battle-region.mjs';

export function createSceneOverlay(scene) {
  const marks = new THREE.Group();
  const grid = new THREE.Group();
  scene.add(marks, grid);
  const gem = new THREE.OctahedronGeometry(0.09);
  const colors = { interaction: '#ffd28a', transition: '#8fd3ff' };
  const paints = Object.fromEntries(Object.entries(colors)
    .map(([kind, color]) => [kind, new THREE.MeshBasicMaterial({ color })]));
  let shownKey = '';

  function emptyGrid() {
    for (const child of [...grid.children]) {
      child.removeFromParent();
      child.geometry.dispose();
      child.material.dispose();
    }
  }

  function tile(map, x, z, color, opacity) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
    mesh.position.set(x, terrainAt(map, x, z).elevation + 0.06, z);
    grid.add(mesh);
  }

  return {
    mark(map, entries) {
      const key = `${map.id}:${entries.map(({ item }) => item.id).join()}`;
      if (key === shownKey) return;
      shownKey = key;
      marks.clear();
      for (const { kind, item } of entries) {
        const mesh = new THREE.Mesh(gem, paints[kind]);
        mesh.position.set(item.x, terrainAt(map, item.x, item.z).elevation + 1.35, item.z);
        marks.add(mesh);
      }
    },
    showGrid(map, plan) {
      emptyGrid();
      const region = plan.region;
      const blocked = new Set(plan.obstacles.map(String));
      for (let row = 0; row < region.rows; row++) {
        for (let column = 0; column < region.columns; column++) {
          const { x, z } = cellToWorld(region, column, row);
          const wall = blocked.has(`${column},${row}`);
          tile(map, x, z, wall ? '#2b1b14' : '#ffcf8a', wall ? 0.6 : 0.16);
        }
      }
      for (const enemy of plan.enemies) {
        const { x, z } = cellToWorld(region, enemy.column, enemy.row);
        tile(map, x, z, '#ff4f3d', 0.65);
      }
    },
    hideGrid: emptyGrid,
    get cells() { return grid.children.length; },
    spin(dt) {
      for (const mesh of marks.children) mesh.rotation.y += dt * 1.6;
    },
    clear() {
      marks.clear();
      shownKey = '';
      emptyGrid();
    },
    dispose() {
      this.clear();
      gem.dispose();
      for (const paint of Object.values(paints)) paint.dispose();
      marks.removeFromParent();
      grid.removeFromParent();
    }
  };
}
