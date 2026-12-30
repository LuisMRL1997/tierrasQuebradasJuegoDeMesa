// Herramientas del editor para la región de batalla: datos tácticos explícitos, validación y vista previa.
import * as THREE from 'three';
import { createAssetCache } from '../combat3d/asset-cache.mjs';
import { createUnits } from '../combat3d/board-units.mjs';
import { mapUnit } from '../combat3d/unit-mapper.mjs';
import { composeBattle } from './battle-composition.mjs';
import {
  boardTransform, cellToWorld, combatIssues, ENGINE_BOARD, engineObstacles, regionOf, withVariant, worldToCell
} from './battle-region.mjs';

const SPAWN_SIDES = { combatAlly: 'ally', combatEnemy: 'enemy' };
const COLORS = { obstacle: '#ff4d4d', ally: '#4da3ff', enemy: '#ff8c2a' };

export function createCombatEditor({ doc, view, commit, refresh, $ }) {
  const figures = new THREE.Group();
  const assets = createAssetCache();
  const units = createUnits(figures, document.createElement('div'), assets);
  view.scene.add(figures);
  let previewing = false;

  const variantName = () => $('combat-variant').value;

  function placeRegion(map, point) {
    const corner = (value, size, cells) => Math.max(0, Math.min(size - cells, Math.floor(value + size / 2))) - size / 2;
    map.combat = {
      ...map.combat,
      region: {
        x: corner(point.x, map.size.width, ENGINE_BOARD.columns),
        z: corner(point.z, map.size.depth, ENGINE_BOARD.rows),
        ...ENGINE_BOARD
      }
    };
  }

  // Pulsar una casilla marcada la desmarca.
  function toggle(map, tool, { column, row }) {
    const same = item => item.column === column && item.row === row;
    const name = tool === 'combatObstacle' ? 'obstacles' : 'spawns';
    const list = map.combat[name] ??= [];
    const index = list.findIndex(same);
    if (index >= 0) {
      list.splice(index, 1);
      return;
    }
    if (name === 'obstacles') list.push({ column, row, kind: $('resource').value });
    else {
      const side = SPAWN_SIDES[tool];
      let number = 1;
      while (list.some(item => item.id === `${side}-${number}`)) number++;
      list.push({ id: `${side}-${number}`, side, column, row });
    }
  }

  function handle(tool, point) {
    if (tool === 'combatRegion') {
      commit(() => doc.change(map => placeRegion(map, point.exact)));
      return true;
    }
    if (tool !== 'combatObstacle' && !SPAWN_SIDES[tool]) return false;
    const region = regionOf(doc.map);
    const cell = region && worldToCell(region, point.exact.x, point.exact.z);
    commit(() => {
      if (!region) throw new Error('Primero define la región de batalla.');
      if (!cell) throw new Error('Esa casilla está fuera de la región de batalla.');
      doc.change(map => toggle(map, tool, cell));
    });
    return true;
  }

  function quad(group, region, column, row, color, size) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size * region.cell, size * region.cell).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthTest: false }));
    const { x, z } = cellToWorld(region, column, row);
    mesh.position.set(x, 0.1, z);
    group.add(mesh);
  }

  function overlays(group) {
    const region = regionOf(doc.map);
    if (!region || !$('tactical').checked) return;
    const { x, z, columns, rows, cell } = region;
    const points = [];
    for (let column = 0; column <= columns; column++) {
      points.push(x + column * cell, 0.11, z, x + column * cell, 0.11, z + rows * cell);
    }
    for (let row = 0; row <= rows; row++) {
      points.push(x, 0.11, z + row * cell, x + columns * cell, 0.11, z + row * cell);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    group.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: '#ffd27a', depthTest: false })));
    if (previewing) return;
    for (const item of doc.map.combat.obstacles ?? []) {
      quad(group, region, item.column, item.row, COLORS.obstacle, 0.7);
    }
    for (const item of doc.map.combat.spawns ?? []) {
      quad(group, region, item.column, item.row, COLORS[item.side], 0.5);
    }
  }

  async function showFigures() {
    const region = previewing && regionOf(doc.map);
    const spawns = region ? doc.map.combat.spawns ?? [] : [];
    if (region) {
      const transform = boardTransform(region);
      const first = transform.toMap(0, 0, 0);
      figures.position.set(...first);
      figures.scale.setScalar(region.cell);
    }
    let enemies = 0;
    await units.sync(spawns.map(({ id, side, column, row }) => {
      const unit = side === 'ally'
        ? { id, name: 'Héroe', cls: 'arcanista', x: column, y: row, hp: 1 }
        : { id, name: ['Acechador', 'Aberración', 'Custodio'][enemies++ % 3], x: column, y: row, hp: 1 };
      return mapUnit(unit, side);
    }));
  }

  function inspector() {
    const { combat } = doc.map;
    const variants = Object.keys(combat?.variants ?? {});
    const chosen = variants.includes(variantName()) ? variantName() : '';
    $('combat-variant').replaceChildren(new Option('Base', ''), ...variants.map(name => new Option(name, name)));
    $('combat-variant').value = chosen;
    $('combat-obstacle-kind').value = combat?.obstacleKind ?? '';
    const issues = combat ? combatIssues(doc.map) : ['Sin región de batalla.'];
    $('combat-issues').replaceChildren(...(issues.length ? issues : ['Configuración coherente.']).map(text =>
      Object.assign(document.createElement('li'), { textContent: text })));
  }

  return {
    get previewing() { return previewing; },
    handle, overlays, inspector, showFigures,
    // En vista previa se dibuja lo mismo que en una partida, con los obstáculos declarados.
    displayMap(map) {
      if (!previewing || !map.combat) return map;
      const walls = engineObstacles(map).map(([x, y]) => ({ x, y }));
      return composeBattle(withVariant(map, variantName()), walls).map;
    },
    bind() {
      $('combat-preview').addEventListener('change', () => {
        previewing = $('combat-preview').checked;
        refresh();
      });
      $('combat-variant').addEventListener('change', refresh);
      $('tactical').addEventListener('change', refresh);
      $('combat-obstacle-kind').addEventListener('change', () => commit(() => doc.change(map => {
        if (!map.combat) throw new Error('Primero define la región de batalla.');
        if ($('combat-obstacle-kind').value) map.combat.obstacleKind = $('combat-obstacle-kind').value;
        else delete map.combat.obstacleKind;
      })));
      $('combat-save-variant').addEventListener('click', () => commit(() => doc.change(map => {
        if (!map.combat) throw new Error('Primero define la región de batalla.');
        const name = $('combat-variant-name').value.trim();
        if (!name) throw new Error('Escribe un identificador para la variante.');
        map.combat.variants = {
          ...map.combat.variants,
          [name]: { lighting: { ...map.lighting }, atmosphere: { effects: [], ...map.atmosphere } }
        };
      })));
      $('combat-remove').addEventListener('click', () => commit(() => doc.change(map => { delete map.combat; })));
    }
  };
}
