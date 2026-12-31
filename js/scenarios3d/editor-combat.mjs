// Herramientas del editor para la región de batalla: datos tácticos explícitos, validación y vista previa.
import * as THREE from 'three';
import { createAssetCache } from '../combat3d/asset-cache.mjs';
import { createUnits } from '../combat3d/board-units.mjs';
import { mapUnit } from '../combat3d/unit-mapper.mjs';
import { composeBattle } from './battle-composition.mjs';
import {
  boardTransform, cellToWorld, combatIssues, ENGINE_BOARD, engineObstacles, regionOf, withRegion, withVariant,
  worldToCell
} from './battle-region.mjs';
import { addEntry } from './layers.mjs';

const SPAWN_SIDES = { combatAlly: 'ally', combatEnemy: 'enemy' };
const COLORS = { obstacle: '#ff4d4d', ally: '#4da3ff', enemy: '#ff8c2a' };

export function createCombatEditor({ doc, view, commit, refresh, $ }) {
  const figures = new THREE.Group();
  const assets = createAssetCache();
  const units = createUnits(figures, document.createElement('div'), assets);
  view.scene.add(figures);
  let previewing = false;

  // Vacío es la región principal («combat»); el resto son las regiones adicionales del mapa.
  const regionId = () => (doc.map.combatRegions.some(item => item.id === $('combat-region').value)
    ? $('combat-region').value : '');
  const regionMap = () => withRegion(doc.map, regionId());
  const entryOf = map => (regionId() ? map.combatRegions.find(item => item.id === regionId()) : map.combat);
  function edit(mutate) {
    doc.change(map => {
      if (!entryOf(map)) throw new Error('Primero define la región de batalla.');
      mutate(entryOf(map), map);
    });
  }

  const variantName = () => $('combat-variant').value;

  function placeRegion(map, point) {
    const cell = entryOf(map)?.region.cell ?? 1;
    const corner = (value, size, cells) =>
      Math.max(0, Math.min(Math.floor(size - cells * cell), Math.floor(value + size / 2))) - size / 2;
    const region = {
      x: corner(point.x, map.size.width, ENGINE_BOARD.columns),
      z: corner(point.z, map.size.depth, ENGINE_BOARD.rows),
      ...ENGINE_BOARD,
      ...(cell !== 1 && { cell })
    };
    if (regionId()) entryOf(map).region = region;
    else map.combat = { ...map.combat, region };
  }

  // Pulsar una casilla marcada la desmarca.
  function toggle(combat, tool, { column, row }) {
    const same = item => item.column === column && item.row === row;
    const name = tool === 'combatObstacle' ? 'obstacles' : 'spawns';
    const list = combat[name] ??= [];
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
    const region = regionOf(regionMap());
    const cell = region && worldToCell(region, point.exact.x, point.exact.z);
    commit(() => {
      if (!region) throw new Error('Primero define la región de batalla.');
      if (!cell) throw new Error('Esa casilla está fuera de la región de batalla.');
      edit(combat => toggle(combat, tool, cell));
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
    const shown = regionMap();
    const region = regionOf(shown);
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
    for (const item of shown.combat.obstacles ?? []) {
      quad(group, region, item.column, item.row, COLORS.obstacle, 0.7);
    }
    for (const item of shown.combat.spawns ?? []) {
      quad(group, region, item.column, item.row, COLORS[item.side], 0.5);
    }
  }

  async function showFigures() {
    const region = previewing && regionOf(regionMap());
    const spawns = region ? regionMap().combat.spawns ?? [] : [];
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
    const chosenRegion = regionId();
    $('combat-region').replaceChildren(new Option('Principal', ''),
      ...doc.map.combatRegions.map(item => new Option(item.name, item.id)));
    $('combat-region').value = chosenRegion;
    const { combat } = regionMap();
    $('combat-encounter').value = combat?.encounter ?? '';
    $('combat-cell').value = combat?.region.cell ?? 1;
    const variants = Object.keys(combat?.variants ?? {});
    const chosen = variants.includes(variantName()) ? variantName() : '';
    $('combat-variant').replaceChildren(new Option('Base', ''), ...variants.map(name => new Option(name, name)));
    $('combat-variant').value = chosen;
    $('combat-obstacle-kind').value = combat?.obstacleKind ?? '';
    const issues = combat ? combatIssues(regionMap()) : ['Sin región de batalla.'];
    $('combat-issues').replaceChildren(...(issues.length ? issues : ['Configuración coherente.']).map(text =>
      Object.assign(document.createElement('li'), { textContent: text })));
  }

  return {
    get previewing() { return previewing; },
    handle, overlays, inspector, showFigures,
    // En vista previa se dibuja lo mismo que en una partida, con los obstáculos declarados.
    displayMap(map) {
      const shown = previewing ? withRegion(map, regionId()) : map;
      if (!previewing || !shown.combat) return map;
      const walls = engineObstacles(shown).map(([x, y]) => ({ x, y }));
      return composeBattle(withVariant(shown, variantName()), walls).map;
    },
    bind() {
      $('combat-preview').addEventListener('change', () => {
        previewing = $('combat-preview').checked;
        refresh();
      });
      for (const id of ['combat-region', 'combat-variant', 'tactical']) $(id).addEventListener('change', refresh);
      $('combat-region-add').addEventListener('click', () => {
        let id = '';
        commit(() => doc.change(map => {
          const corner = { x: -map.size.width / 2, z: -map.size.depth / 2 };
          id = addEntry(map, 'combatRegions', $('combat-region-name').value, { region: { ...corner, ...ENGINE_BOARD } });
        }));
        if (!doc.map.combatRegions.some(item => item.id === id)) return;
        $('combat-region').replaceChildren(new Option(id, id));
        $('combat-region-name').value = '';
        refresh();
      });
      $('combat-obstacle-kind').addEventListener('change', () => commit(() => edit(combat => {
        if ($('combat-obstacle-kind').value) combat.obstacleKind = $('combat-obstacle-kind').value;
        else delete combat.obstacleKind;
      })));
      $('combat-encounter').addEventListener('change', () => commit(() => edit(combat => {
        if ($('combat-encounter').value.trim()) combat.encounter = $('combat-encounter').value.trim();
        else delete combat.encounter;
      })));
      $('combat-cell').addEventListener('change', () => commit(() => edit(combat => {
        combat.region.cell = Number($('combat-cell').value);
      })));
      $('combat-save-variant').addEventListener('click', () => commit(() => edit((combat, map) => {
        const name = $('combat-variant-name').value.trim();
        if (!name) throw new Error('Escribe un identificador para la variante.');
        combat.variants = {
          ...combat.variants,
          [name]: { lighting: { ...map.lighting }, atmosphere: { effects: [], ...map.atmosphere } }
        };
      })));
      $('combat-remove').addEventListener('click', () => commit(() => doc.change(map => {
        if (regionId()) map.combatRegions = map.combatRegions.filter(item => item.id !== regionId());
        else delete map.combat;
      })));
    }
  };
}
