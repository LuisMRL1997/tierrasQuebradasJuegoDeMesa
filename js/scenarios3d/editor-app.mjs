// Editor de mapas: toda modificación pasa por el documento, que valida y permite deshacer.
import * as THREE from 'three';
import { catalog, categories } from './catalog/index.mjs';
import { surfacePoint, terrainAt, terrainIndexAt } from './collision.mjs';
import { blankMap, createMapDocument } from './document.mjs';
import { createCombatEditor } from './editor-combat.mjs';
import { createExploration } from './exploration.mjs';
import { BUILTIN_MAPS, loadMap } from './maps.mjs';
import { LIGHTING, materials } from './materials.mjs';
import { NPC_PRESETS, parseMap, serializeMap, TERRAINS, TIMES, WEATHER } from './schema.mjs';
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
  transitions: '#d58cff', combatZones: '#ff9a3c'
};
let selection = null;
let testing = false;
let drag = null;

const combat = createCombatEditor({ doc, view, commit, refresh, $ });

const option = (value, label = value) => new Option(label, value);
const LABELS = {
  wood: 'Madera', stone: 'Piedra', cobble: 'Adoquín', pavement: 'Acera', dirt: 'Tierra', sand: 'Arena',
  grass: 'Hierba', water: 'Agua', day: 'Día', night: 'Noche', interior: 'Interior',
  herrero_cazal: 'Herrero', exploradora_alba: 'Exploradora'
};
const labelled = name => option(name, LABELS[name] ?? name);
const snap = value => ($('snap').checked ? Math.round(value * 4) / 4 : Math.round(value * 100) / 100);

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
  const selected = !combat.previewing && selection && selection.key !== 'terrain' && (selection.key === 'objects'
    ? view.built?.objects[selection.index]
    : markers.children.find(node => node.userData.ref.key === selection.key
      && node.userData.ref.index === selection.index));
  if (selected) markers.add(new THREE.BoxHelper(selected, '#ffffff'));
}

function inspector() {
  const item = doc.get(selection);
  if (!item) selection = null;
  $('inspector').hidden = !item;
  combat.inspector();
  $('undo').disabled = !doc.canUndo;
  $('redo').disabled = !doc.canRedo;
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
  if (!item) return;
  $('selected-name').textContent = `${selection.key} · ${item.id ?? item.type}`;
  $('json-item').value = JSON.stringify(item, null, 2);
  for (const field of ['x', 'z', 'y', 'rotation', 'scale', 'elevation']) $(`item-${field}`).value = item[field] ?? '';
  const isObject = selection.key === 'objects';
  $('object-fields').hidden = !isObject;
  if (isObject) {
    doc.sizeOf(item).forEach((value, index) => { $(`size-${index}`).value = value; });
    $('solid').checked = item.solid ?? catalog[item.type]?.solid ?? true;
    const used = [...new Set(catalog[item.type]?.parts(doc.sizeOf(item)).map(part => part.material) ?? [])];
    $('material').replaceChildren(...used.map(slot => option(slot)));
    $('color').value = item.colors?.[used[0]] ?? materials[used[0]]?.color ?? '#ffffff';
  }
}

async function refresh() {
  if (testing) return;
  inspector();
  const shown = doc.map;
  try {
    if (await view.show(combat.displayMap(shown))) {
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
  const hit = raycaster.intersectObjects([...markers.children, ...(view.built?.objects ?? [])], true)
    .find(entry => !entry.object.isLineSegments);
  let node = hit?.object;
  while (node && !node.userData.ref) node = node.parent;
  return node?.userData.ref ?? null;
}

function place({ x, z }) {
  const tool = $('tool').value;
  if (tool === 'place') return doc.add('objects', { type: $('resource').value, x, z });
  if (tool === 'spawns') return doc.add('spawns', { x, z });
  if (tool === 'npcs') return doc.add('npcs', { x, z, name: 'NPC provisional', preset: $('npc-preset').value });
  if (tool === 'interactions') {
    return doc.add('interactions', { x, z, radius: 1.2, prompt: 'Examinar', title: 'Objeto', text: 'Sin descripción.' });
  }
  return doc.add('transitions', { x, z, radius: 1, prompt: 'Entrar' });
}

const AREAS = ['terrain', 'colliders', 'combatZones'];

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
      if (ref) commit(() => { doc.remove(ref); selection = null; });
      return;
    }
    selection = ref;
    const item = doc.get(ref);
    drag = item && { ref, offset: { x: item.x - point.x, z: item.z - point.z }, moved: false, end: point };
    inspector();
    overlays();
  } else if (AREAS.includes(tool)) {
    drag = { area: tool, start: point, end: point };
  } else {
    commit(() => { selection = place(point); });
  }
  view.renderer.domElement.setPointerCapture(event.pointerId);
});
view.renderer.domElement.addEventListener('pointermove', event => {
  if (!drag) return;
  const point = groundPoint(event);
  if (!point) return;
  drag.end = point;
  drag.moved = true;
  const node = drag.ref?.key === 'objects' && view.built?.objects[drag.ref.index];
  if (node) node.position.set(point.x + drag.offset.x, node.position.y, point.z + drag.offset.z);
});
view.renderer.domElement.addEventListener('pointerup', () => {
  const current = drag;
  drag = null;
  if (!current) return;
  if (current.area) {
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
    commit(() => { selection = doc.add(area, { x, z, width, depth, ...extra }); });
  } else if (current.moved) {
    commit(() => doc.update(current.ref, {
      x: snap(current.end.x + current.offset.x), z: snap(current.end.z + current.offset.z)
    }));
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

for (const category of categories()) {
  const group = document.createElement('optgroup');
  group.label = category;
  group.append(...Object.entries(catalog).filter(([, entry]) => entry.category === category)
    .map(([id, entry]) => option(id, entry.label)));
  $('resource').append(group);
}
$('combat-obstacle-kind').append(option('', 'Bloque genérico'),
  ...Object.entries(catalog).map(([id, entry]) => option(id, entry.label)));
combat.bind();
$('terrain-type').append(...TERRAINS.map(labelled));
$('ground').append(...TERRAINS.map(labelled));
$('time').append(...TIMES.map(labelled));
$('npc-preset').append(...NPC_PRESETS.map(labelled));
$('builtin').append(...Object.entries(BUILTIN_MAPS).map(([id, label]) => option(id, label)));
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
    commit(() => doc.update(selection, { [field]: raw === '' ? undefined : Number(raw) }));
  });
}
for (const index of [0, 1, 2]) {
  $(`size-${index}`).addEventListener('change', () => commit(() => doc.update(selection, {
    size: [0, 1, 2].map(axis => Number($(`size-${axis}`).value))
  })));
}
$('solid').addEventListener('change', () => commit(() => doc.update(selection, { solid: $('solid').checked })));
$('material').addEventListener('change', () => {
  $('color').value = doc.get(selection).colors?.[$('material').value] ?? materials[$('material').value].color;
});
$('color').addEventListener('change', () => commit(() => doc.update(selection, {
  colors: { ...doc.get(selection).colors, [$('material').value]: $('color').value }
})));
// Si no es válido no se repinta el inspector: el borrador queda para corregirlo.
$('apply-item').addEventListener('click', () => {
  const applied = attempt(() => doc.change(map => {
    map[selection.key][selection.index] = JSON.parse($('json-item').value);
    return true;
  }));
  if (applied) refresh();
});

function removeSelected() {
  if (selection) commit(() => { doc.remove(selection); selection = null; });
}
function duplicateSelected() {
  if (selection && selection.key !== 'terrain') commit(() => { selection = doc.duplicate(selection); });
}
const history = action => { if (action()) refresh(); };

$('remove').addEventListener('click', removeSelected);
$('duplicate').addEventListener('click', duplicateSelected);
$('rotate').addEventListener('click', () => {
  if (selection?.key === 'objects') {
    commit(() => doc.update(selection, { rotation: ((doc.get(selection).rotation ?? 0) + 45) % 360 }));
  }
});
$('undo').addEventListener('click', () => history(() => doc.undo()));
$('redo').addEventListener('click', () => history(() => doc.redo()));
$('grid').addEventListener('change', overlays);
$('camera').addEventListener('change', () => view.setMode($('camera').value));
$('test').addEventListener('click', () => setTesting(!testing));
$('new').addEventListener('click', () => commit(() => { doc.load(blankMap()); selection = null; }));
$('builtin').addEventListener('change', async () => {
  const id = $('builtin').value;
  if (!id) return;
  try {
    const map = await loadMap(id);
    commit(() => { doc.load(map); selection = null; });
    view.setZoom(Math.max(map.size.width, map.size.depth));
  } catch (error) {
    $('status').textContent = error.message;
  }
  $('builtin').value = '';
});
$('export').addEventListener('click', () => {
  const text = serializeMap(doc.map);
  $('json-map').value = text;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  link.download = `${doc.map.id}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 0);
});
const importText = text => commit(() => { doc.load(parseMap(text)); selection = null; });
$('import').addEventListener('click', () => importText($('json-map').value));
$('file').addEventListener('change', async () => {
  const [file] = $('file').files;
  if (file) importText(await file.text());
  $('file').value = '';
});

window.addEventListener('keydown', event => {
  if (testing || event.target.closest('input, select, textarea')) return;
  const command = event.ctrlKey || event.metaKey;
  if (command && event.code === 'KeyZ') history(() => (event.shiftKey ? doc.redo() : doc.undo()));
  else if (command && event.code === 'KeyY') history(() => doc.redo());
  else if (command && event.code === 'KeyD') duplicateSelected();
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
window.scenarioEditor = { doc, playtest, view };
