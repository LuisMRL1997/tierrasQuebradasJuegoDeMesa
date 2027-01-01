// Editor de mapas: toda modificación pasa por el documento, que valida y permite deshacer.
import * as THREE from 'three';
import { catalog, footprintOf } from './catalog/index.mjs';
import { createVariantsPanel } from './editor-variants.mjs';
import { creaturePresets } from '../creatures3d/presets.mjs';
import { monsterPresets } from '../monsters3d/presets.mjs';
import { copyItems, pasteItems } from './clipboard.mjs';
import { surfacePoint, terrainAt, terrainIndexAt } from './collision.mjs';
import { blankMap, createMapDocument, keptRefs } from './document.mjs';
import { createCombatEditor } from './editor-combat.mjs';
import { createFilesPanel, download } from './editor-files.mjs';
import { createLayersPanel } from './editor-layers.mjs';
import { createLibraryPanel } from './editor-library.mjs';
import { createMaterialsPanel } from './editor-materials.mjs';
import { createExploration } from './exploration.mjs';
import { isEditable, isHidden } from './layers.mjs';
import { LIGHTING, materials } from './materials.mjs';
import { placePrefab } from './prefabs.mjs';
import { loadMap } from './registry.mjs';
import { CONNECTIONS, NPC_PRESETS, POI_KINDS, TERRAINS, TIMES, WEATHER } from './schema.mjs';
import { createView } from './view.mjs';

const $ = id => document.getElementById(id);
const view = createView($('viewport'));
const doc = createMapDocument(blankMap());
const playtest = createExploration({
  view, loadMap: async id => (id === doc.map.id ? doc.map : loadMap(id)),
  ui: { title: $('map-name'), status: $('status'), dialog: $('dialog'), action: $('action'), stick: $('stick') }
});
const markers = new THREE.Group();
const grid = new THREE.Group();
const raycaster = new THREE.Raycaster();
view.scene.add(markers, grid);

const MARKERS = {
  colliders: '#ff4d4d', spawns: '#55ff99', npcs: '#66b3ff', interactions: '#ffd84d',
  transitions: '#d58cff', combatZones: '#ff9a3c', pois: '#4ee6e0', connections: '#ffffff'
};
// El último elemento elegido es el que muestra el inspector.
const selection = { refs: [] };
let clipboard = null;
let pointerAt = null;
let testing = false;
let drag = null;

const combat = createCombatEditor({ doc, view, commit, refresh, $ });
const storage = window.localStorage;
const layers = createLayersPanel({ doc, commit, selection, $ });
const library = createLibraryPanel({ doc, selection, attempt, download, storage, $ });
const finishes = createMaterialsPanel({ doc, commit, selection, $ });
const variants = createVariantsPanel({ doc, commit, selection, $ });
const files = createFilesPanel({ doc, view, commit, attempt, storage, clearSelection: () => select([]), $ });

const option = (value, label = value) => new Option(label, value);
const LABELS = {
  wood: 'Madera', stone: 'Piedra', cobble: 'Adoquín', pavement: 'Acera', dirt: 'Tierra', sand: 'Arena',
  grass: 'Hierba', water: 'Agua', day: 'Día', night: 'Noche', interior: 'Interior',
  herrero_cazal: 'Herrero', exploradora_alba: 'Exploradora', alveric: 'Alveric',
  door: 'Puerta', chest: 'Cofre', merchant: 'Comerciante', hidden: 'Objeto escondido',
  enemy_spawn: 'Aparición de enemigos', encounter: 'Encuentro', quest: 'Futura misión',
  stairs: 'Escalera', ladder: 'Escala', ramp: 'Rampa', elevator: 'Elevador', portal: 'Paso'
};
const labelled = name => option(name, LABELS[name] ?? name);
const snap = value => {
  const step = $('snap').checked ? Number($('snap-step').value) : 0.01;
  return Math.round(Math.round(value / step) * step * 100) / 100;
};
const sameRef = (a, b) => a.key === b.key && a.index === b.index;
const select = refs => { selection.refs = refs; };
const primary = () => selection.refs.at(-1) ?? null;

function attempt(action) {
  try {
    const result = action();
    $('status').textContent = '';
    return result;
  } catch (error) {
    $('status').textContent = error.message;
    return null;
  }
}

function clearGroup(group) {
  group.traverse(node => {
    node.geometry?.dispose();
    node.material?.dispose();
  });
  group.clear();
}

function marker(key, item, index) {
  const color = MARKERS[key];
  const size = item.width ? [item.width, 0.1, item.depth] : [0.4, 0.5, 0.4];
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: item.width ? 0.16 : 0.6, depthTest: false }));
  mesh.position.set(item.x, terrainAt(doc.map, item.x, item.z).elevation + size[1] / 2 + 0.02, item.z);
  mesh.userData.ref = { key, index };
  markers.add(mesh);
}

function overlays() {
  clearGroup(markers);
  clearGroup(grid);
  if (testing) return;
  if (!combat.previewing) for (const key of Object.keys(MARKERS)) doc.map[key].forEach((item, index) => marker(key, item, index));
  if ($('grid').checked) {
    const { width, depth } = doc.map.size;
    const points = [];
    for (let x = 0; x <= width; x++) points.push(x - width / 2, 0.08, -depth / 2, x - width / 2, 0.08, depth / 2);
    for (let z = 0; z <= depth; z++) points.push(-width / 2, 0.08, z - depth / 2, width / 2, 0.08, z - depth / 2);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    grid.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: '#8899aa' })));
  }
  combat.overlays(grid);
  if (combat.previewing) return;
  for (const ref of selection.refs) {
    const node = ref.key === 'objects' ? view.built?.objects[ref.index]
      : markers.children.find(child => child.userData.ref && sameRef(child.userData.ref, ref));
    if (node) markers.add(new THREE.BoxHelper(node, '#ffffff'));
  }
}

function inspector() {
  select(selection.refs.filter(ref => doc.get(ref) && isEditable(doc.map, ref)));
  const ref = primary();
  const item = doc.get(ref);
  $('inspector').hidden = !item;
  combat.inspector();
  layers.render();
  $('undo').disabled = !doc.canUndo;
  $('redo').disabled = !doc.canRedo;
  $('paste').disabled = !clipboard;
  const { map } = doc;
  $('map-title').value = map.name;
  $('map-id').value = map.id;
  $('width').value = map.size.width;
  $('depth').value = map.size.depth;
  $('ground').value = map.ground;
  $('time').value = map.lighting.time ?? 'night';
  const preset = LIGHTING[map.lighting.time ?? 'night'];
  $('ambient').value = map.lighting.ambient ?? preset.ambient;
  $('sun').value = map.lighting.sun ?? preset.sun;
  for (const name of WEATHER) $(`weather-${name}`).checked = Boolean(map.atmosphere.effects?.includes(name));
  if (!item) {
    finishes.render();
    return;
  }
  const count = selection.refs.length;
  $('selected-name').textContent = count > 1 ? `${count} elementos` : `${ref.key} · ${item.id ?? item.type}`;
  $('single-fields').hidden = count > 1;
  $('json-item').value = JSON.stringify(item, null, 2);
  for (const field of ['x', 'z', 'y', 'rotation', 'scale', 'elevation']) $(`item-${field}`).value = item[field] ?? '';
  $('poi-fields').hidden = ref.key !== 'pois';
  $('door-fields').hidden = ref.key !== 'transitions';
  for (const field of ['label', 'ref', 'kind', 'target', 'spawn']) $(`item-${field}`).value = item[field] ?? '';
  const isObject = ref.key === 'objects';
  $('object-fields').hidden = !isObject;
  if (isObject) {
    doc.sizeOf(item).forEach((value, index) => { $(`size-${index}`).value = value; });
    const entry = catalog[item.type];
    const blocks = !entry || (entry.solid && footprintOf(entry, doc.sizeOf(item), item.options).length > 0);
    $('solid').checked = item.solid ?? blocks;
    $('occludes').checked = item.occludes ?? catalog[item.type]?.occludes ?? false;
    const used = [...new Set(entry?.parts(doc.sizeOf(item), item.options).map(part => part.material) ?? [])];
    const slot = used.includes($('material').value) ? $('material').value : used[0];
    $('material').replaceChildren(...used.map(name => option(name)));
    $('material').value = slot ?? '';
    $('color').value = item.colors?.[slot] ?? materials[slot]?.color ?? '#ffffff';
    variants.render(entry, item);
  }
  finishes.render();
}

// Las capas ocultas solo desaparecen al editar: al probar el mapa se ve entero.
function applyLayers() {
  view.built?.objects.forEach((node, index) => {
    const visible = testing || combat.previewing || !isHidden(doc.map, { key: 'objects', index });
    node.visible = visible;
    if (node.userData.light) node.userData.light.visible = visible;
  });
}

let validated = null;

async function refresh() {
  if (testing) return;
  inspector();
  const shown = doc.map;
  if (shown !== validated) $('validation').replaceChildren();
  validated = shown;
  try {
    if (await view.show(combat.displayMap(shown))) {
      applyLayers();
      overlays();
      await combat.showFigures();
    }
  } catch (error) {
    if (shown !== doc.map) return;
    // Sin vista no se puede editar por error una pieza del mapa anterior.
    view.clear();
    overlays();
    $('status').textContent = `No se pudo mostrar el mapa (deshacer lo recupera). ${error.message}`;
  }
}

function commit(action) {
  if (attempt(() => action() ?? true) !== null) refresh();
  else inspector();
}

function groundPoint(event) {
  const box = view.renderer.domElement.getBoundingClientRect();
  const pointer = new THREE.Vector2((event.clientX - box.left) / box.width * 2 - 1,
    -(event.clientY - box.top) / box.height * 2 + 1);
  raycaster.setFromCamera(pointer, view.camera);
  const point = surfacePoint(doc.map, raycaster.ray.origin, raycaster.ray.direction);
  return point && { x: snap(point.x), z: snap(point.z), exact: point };
}

function pick() {
  const hits = raycaster.intersectObjects([...markers.children, ...(view.built?.objects ?? [])], true);
  for (const hit of hits) {
    let node = hit.object;
    if (node.isLineSegments) continue;
    while (node && !node.userData.ref) node = node.parent;
    if (node && isEditable(doc.map, node.userData.ref)) return node.userData.ref;
  }
  return null;
}

// Las piezas de un mismo grupo (un prefab colocado) se eligen juntas; con Alt, de una en una.
function expand(ref, alone) {
  const group = ref.key === 'objects' && doc.get(ref).group;
  if (!group || alone) return [ref];
  const rest = doc.map.objects.map((object, index) => ({ key: 'objects', index, group: object.group }))
    .filter(entry => entry.group === group && entry.index !== ref.index && isEditable(doc.map, entry))
    .map(({ key, index }) => ({ key, index }));
  return [...rest, ref];
}

const activeLayer = () => ($('active-layer').value ? { layer: $('active-layer').value } : {});

function place({ x, z }) {
  const tool = $('tool').value;
  if (tool === 'place') return [doc.add('objects', { type: $('resource').value, x, z, ...activeLayer() })];
  if (tool === 'prefab') {
    const prefab = library.current();
    if (!prefab) throw new Error('Elige un prefab.');
    const indices = doc.change(map => placePrefab(map, prefab, { x, z, ...activeLayer() }));
    return indices.map(index => ({ key: 'objects', index }));
  }
  if (tool === 'spawns') return [doc.add('spawns', { x, z })];
  if (tool === 'npcs') return [doc.add('npcs', { x, z, name: 'NPC provisional', preset: $('npc-preset').value })];
  if (tool === 'interactions') {
    return [doc.add('interactions', { x, z, radius: 1.2, prompt: 'Examinar', title: 'Objeto', text: 'Sin descripción.' })];
  }
  if (tool === 'pois') {
    const kind = $('poi-kind').value;
    return [doc.add('pois', { x, z, kind, label: LABELS[kind] })];
  }
  if (tool === 'connections') {
    const [from, to] = [$('connection-from').value, $('connection-to').value];
    if (!from || !to) throw new Error('Elige los niveles de origen y destino.');
    return [doc.add('connections', { x, z, from, to, kind: $('connection-kind').value })];
  }
  return [doc.add('transitions', { x, z, radius: 1, prompt: 'Entrar' })];
}

function boxSelection(start, end) {
  const inside = (value, a, b) => value >= Math.min(a, b) && value <= Math.max(a, b);
  return doc.map.objects.map((object, index) => ({ key: 'objects', index, x: object.x, z: object.z }))
    .filter(entry => inside(entry.x, start.x, end.x) && inside(entry.z, start.z, end.z) && isEditable(doc.map, entry))
    .map(({ key, index }) => ({ key, index }));
}

const AREAS = ['terrain', 'colliders', 'combatZones', 'boxSelect'];

view.renderer.domElement.addEventListener('pointerdown', event => {
  if (testing || combat.previewing || event.button !== 0) return;
  const point = groundPoint(event);
  if (!point) return;
  const tool = $('tool').value;
  if (combat.handle(tool, point)) return;
  if (tool === 'select' || tool === 'erase') {
    const painted = terrainIndexAt(doc.map, point.exact.x, point.exact.z);
    const ref = pick() ?? (painted < 0 ? null : { key: 'terrain', index: painted });
    if (tool === 'erase') {
      if (ref) commit(() => { doc.remove(ref); select([]); });
      return;
    }
    const chosen = ref ? expand(ref, event.altKey) : [];
    const already = ref && selection.refs.some(item => sameRef(item, ref));
    if (event.shiftKey || event.ctrlKey || event.metaKey) {
      const others = selection.refs.filter(item => !chosen.some(next => sameRef(next, item)));
      select(already ? others : [...others, ...chosen]);
    } else if (!already || event.altKey) select(chosen);
    else select([...selection.refs.filter(item => !sameRef(item, ref)), ref]);
    drag = ref && selection.refs.some(item => sameRef(item, ref))
      && { refs: [...selection.refs], ref, from: point, end: point, moved: false };
    inspector();
    overlays();
  } else if (AREAS.includes(tool)) {
    drag = { area: tool, start: point, end: point, add: event.shiftKey };
  } else {
    commit(() => { select(place(point)); });
  }
  view.renderer.domElement.setPointerCapture(event.pointerId);
});
view.renderer.domElement.addEventListener('pointermove', event => {
  const point = groundPoint(event);
  if (!point) return;
  pointerAt = point;
  if (!drag) return;
  drag.end = point;
  drag.moved = true;
  if (!drag.refs) return;
  for (const { key, index } of drag.refs) {
    const node = key === 'objects' && view.built?.objects[index];
    if (!node) continue;
    const item = doc.map.objects[index];
    node.position.set(item.x + point.x - drag.from.x, node.position.y, item.z + point.z - drag.from.z);
  }
});
view.renderer.domElement.addEventListener('pointerup', () => {
  const current = drag;
  drag = null;
  if (!current) return;
  if (current.area === 'boxSelect') {
    const found = boxSelection(current.start.exact, current.end.exact);
    const kept = current.add ? selection.refs.filter(item => !found.some(next => sameRef(next, item))) : [];
    select([...kept, ...found]);
    inspector();
    overlays();
  } else if (current.area) {
    const { start, end, area } = current;
    // El rectángulo cubre casillas completas desde el inicio hasta el final del arrastre.
    const axis = (a, b, half) => {
      const low = Math.floor(Math.min(a, b) + half);
      const high = Math.floor(Math.max(a, b) + half) + 1;
      return [(low + high) / 2 - half, high - low];
    };
    const [x, width] = axis(start.x, end.x, doc.map.size.width / 2);
    const [z, depth] = axis(start.z, end.z, doc.map.size.depth / 2);
    const extra = area === 'terrain' ? { type: $('terrain-type').value, elevation: Number($('paint-elevation').value) } : {};
    commit(() => { select([doc.add(area, { x, z, width, depth, ...extra })]); });
  } else if (current.moved) {
    // La pieza arrastrada se ajusta a la rejilla y el resto conserva su posición relativa.
    const item = doc.get(current.ref);
    const dx = snap(item.x + current.end.x - current.from.x) - item.x;
    const dz = snap(item.z + current.end.z - current.from.z) - item.z;
    if (dx || dz) commit(() => doc.transform(current.refs, { dx, dz }));
    else refresh();
  }
});
view.renderer.domElement.addEventListener('wheel', event => {
  event.preventDefault();
  view.setZoom(view.zoom + Math.sign(event.deltaY) * 2);
}, { passive: false });

function pan(dx, dz) {
  view.focus.x += dx;
  view.focus.z += dz;
}

async function setTesting(next) {
  testing = next;
  document.body.classList.toggle('testing', testing);
  $('test').textContent = testing ? 'Volver a editar' : 'Probar escenario';
  if (testing) {
    $('combat-preview').checked = false;
    $('combat-preview').dispatchEvent(new Event('change'));
    await combat.showFigures();
    await view.show(doc.map);
    applyLayers();
    overlays();
    $('camera').value = 'isometric';
    view.setMode('isometric');
    view.setZoom(9);
    playtest.start();
    await playtest.enter(doc.map);
  } else {
    playtest.stop();
    view.focus.set(0, 0, 0);
    view.setZoom(Math.max(doc.map.size.width, doc.map.size.depth));
    await refresh();
  }
}

$('combat-obstacle-kind').append(option('', 'Bloque genérico'),
  ...Object.entries(catalog).map(([id, entry]) => option(id, entry.label)));
combat.bind();
layers.bind();
finishes.bind();
$('poi-kind').append(...POI_KINDS.map(labelled));
$('item-kind').append(...POI_KINDS.map(labelled));
$('connection-kind').append(...CONNECTIONS.map(labelled));
$('terrain-type').append(...TERRAINS.map(labelled));
$('ground').append(...TERRAINS.map(labelled));
$('time').append(...TIMES.map(labelled));
$('npc-preset').append(...NPC_PRESETS.map(id =>
  option(id, (creaturePresets[id] ?? monsterPresets[id])?.name ?? LABELS[id] ?? id)));
$('weather').append(...WEATHER.map(name => {
  const label = document.createElement('label');
  const input = Object.assign(document.createElement('input'), { type: 'checkbox', id: `weather-${name}` });
  label.append(input, ` ${{ smoke: 'Humo', fog: 'Niebla', rain: 'Lluvia', ash: 'Ceniza' }[name]}`);
  input.addEventListener('change', () => commit(() => doc.change(map => {
    map.atmosphere.effects = WEATHER.filter(kind => $(`weather-${kind}`).checked);
  })));
  return label;
}));

const bind = (id, mutate) => $(id).addEventListener('change', () => commit(() => doc.change(map => mutate(map, $(id).value))));
bind('map-title', (map, value) => { map.name = value; });
bind('map-id', (map, value) => { map.id = value; });
bind('width', (map, value) => { map.size.width = Number(value); });
bind('depth', (map, value) => { map.size.depth = Number(value); });
bind('ground', (map, value) => { map.ground = value; });
bind('time', (map, value) => { map.lighting = { time: value }; });
bind('ambient', (map, value) => { map.lighting.ambient = value; });
bind('sun', (map, value) => { map.lighting.sun = value; });

for (const field of ['x', 'z', 'y', 'rotation', 'scale', 'elevation']) {
  $(`item-${field}`).addEventListener('change', () => {
    const raw = $(`item-${field}`).value;
    commit(() => doc.update(primary(), { [field]: raw === '' ? undefined : Number(raw) }));
  });
}
for (const index of [0, 1, 2]) {
  $(`size-${index}`).addEventListener('change', () => commit(() => doc.update(primary(), {
    size: [0, 1, 2].map(axis => Number($(`size-${axis}`).value))
  })));
}
for (const field of ['label', 'ref', 'kind', 'target', 'spawn']) {
  $(`item-${field}`).addEventListener('change', () => commit(() => doc.update(primary(), {
    [field]: $(`item-${field}`).value.trim() || undefined
  })));
}
for (const field of ['solid', 'occludes']) {
  $(field).addEventListener('change', () => commit(() => doc.update(primary(), { [field]: $(field).checked })));
}
$('material').addEventListener('change', () => {
  $('color').value = doc.get(primary()).colors?.[$('material').value] ?? materials[$('material').value].color;
  finishes.render();
});
// El color se aplica a todas las piezas elegidas que usen ese material.
$('color').addEventListener('change', () => commit(() => doc.change(map => {
  for (const { index } of selection.refs.filter(ref => ref.key === 'objects')) {
    const object = map.objects[index];
    object.colors = { ...object.colors, [$('material').value]: $('color').value };
  }
})));
// Si no es válido no se repinta el inspector: el borrador queda para corregirlo.
$('apply-item').addEventListener('click', () => {
  const applied = attempt(() => doc.change(map => {
    map[primary().key][primary().index] = JSON.parse($('json-item').value);
    return true;
  }));
  if (applied) refresh();
});

function removeSelected() {
  if (primary()) commit(() => { doc.removeMany(selection.refs); select([]); });
}
function copySelected() {
  if (!primary()) return;
  clipboard = copyItems(doc.map, selection.refs);
  inspector();
}
function paste(clip, at) {
  if (clip) commit(() => { select(doc.change(map => pasteItems(map, clip, at))); });
}
// Sin puntero sobre el mapa, la copia cae junto al original.
const beside = clip => ({ x: clip.centre.x + 0.5, z: clip.centre.z + 0.5 });
function duplicateSelected() {
  const clip = copyItems(doc.map, selection.refs.filter(ref => ref.key !== 'terrain'));
  if (clip) paste(clip, beside(clip));
}
function turnSelected(turn) {
  const refs = selection.refs.filter(ref => ref.key !== 'terrain');
  if (refs.length) commit(() => doc.transform(refs, { turn }));
}
const history = action => {
  const before = doc.map;
  if (!action()) return;
  select(keptRefs(before, doc.map, selection.refs));
  refresh();
};

$('remove').addEventListener('click', removeSelected);
$('duplicate').addEventListener('click', duplicateSelected);
$('copy').addEventListener('click', copySelected);
$('paste').addEventListener('click', () => clipboard && paste(clipboard, beside(clipboard)));
$('rotate').addEventListener('click', () => turnSelected(45));
$('scale-apply').addEventListener('click', () => commit(() =>
  doc.transform(selection.refs.filter(ref => ref.key === 'objects'), { factor: Number($('scale-factor').value) })));
$('undo').addEventListener('click', () => history(() => doc.undo()));
$('redo').addEventListener('click', () => history(() => doc.redo()));
$('grid').addEventListener('change', overlays);
$('camera').addEventListener('change', () => view.setMode($('camera').value));
$('test').addEventListener('click', () => setTesting(!testing));

window.addEventListener('keydown', event => {
  if (testing || event.target.closest('input, select, textarea')) return;
  const command = event.ctrlKey || event.metaKey;
  if (command && event.code === 'KeyZ') history(() => (event.shiftKey ? doc.redo() : doc.undo()));
  else if (command && event.code === 'KeyY') history(() => doc.redo());
  else if (command && event.code === 'KeyD') duplicateSelected();
  else if (command && event.code === 'KeyC') copySelected();
  else if (command && event.code === 'KeyV') {
    if (clipboard) paste(clipboard, pointerAt ?? beside(clipboard));
  } else if (event.key === 'Escape') {
    select([]);
    inspector();
    overlays();
  } else if (event.code === 'KeyR') turnSelected(45);
  else if (event.key === 'Delete' || event.key === 'Backspace') removeSelected();
  else if (event.code === 'ArrowLeft') pan(-1, 0);
  else if (event.code === 'ArrowRight') pan(1, 0);
  else if (event.code === 'ArrowUp') pan(0, -1);
  else if (event.code === 'ArrowDown') pan(0, 1);
  else return;
  event.preventDefault();
});

let last = 0;
function paint(time) {
  if (!testing) view.render(Math.min(0.05, (time - last) / 1000 || 0));
  last = time;
  requestAnimationFrame(paint);
}
view.setZoom(16);
requestAnimationFrame(paint);
refresh();
Promise.all([files.bind(), library.bind()]).catch(error => { $('status').textContent = error.message; });
window.scenarioEditor = { doc, playtest, view, selection };
