// Formato de mapa. El JSON externo no es de confianza: se valida entero y se rechazan campos desconocidos.
import { catalog } from './catalog/index.mjs';
import { CONDITION, EFFECT } from '../exploration/conditions.mjs';
import { materials } from './materials.mjs';
import { creaturePresets } from '../creatures3d/presets.mjs';
import { monsterPresets } from '../monsters3d/presets.mjs';
import { cazalCivilians } from '../characters3d/cazal-civilians.mjs';

export const MAP_VERSION = 1;
export const WEATHER = Object.freeze(['smoke', 'fog', 'rain', 'ash']);
export const TIMES = Object.freeze(['day', 'night', 'interior']);
export const TERRAINS = Object.freeze(['wood', 'stone', 'cobble', 'pavement', 'dirt', 'sand', 'grass', 'water']);
// Personajes, animales y habitantes que pueden colocarse como PNJ de decorado.
export const NPC_PRESETS = Object.freeze(['herrero_cazal', 'exploradora_alba', 'alveric',
  ...Object.keys(cazalCivilians),
  ...Object.values(creaturePresets).filter(item => ['equine_horse', 'rat', 'mouse', 'snake', 'king_cobra'].includes(item.species))
    .map(item => item.id),
  ...Object.values(monsterPresets).filter(item => item.group === 'folk').map(item => item.id)]);

const ID = /^[a-z0-9]+(?:[_-][a-z0-9]+)*$/;
const COLOR = /^#[0-9a-f]{6}$/i;
export const CONNECTIONS = Object.freeze(['stairs', 'ladder', 'ramp', 'elevator', 'portal']);
export const POI_KINDS = Object.freeze(['door', 'chest', 'merchant', 'hidden', 'enemy_spawn', 'encounter', 'quest']);
const LIMITS = { terrain: 400, objects: 800, colliders: 200, list: 80, models: 24, layers: 32, materials: 48 };

const fail = (path, message) => { throw new Error(`${path}: ${message}`); };
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

const number = (min, max) => (value, path) => {
  if (!Number.isFinite(value) || value < min || value > max) fail(path, `debe estar entre ${min} y ${max}.`);
};
const text = max => (value, path) => {
  if (typeof value !== 'string' || !value.trim() || value.length > max) fail(path, `texto de 1 a ${max} caracteres.`);
};
const id = (value, path) => {
  if (typeof value !== 'string' || value.length > 64 || !ID.test(value)) fail(path, 'identificador no válido.');
};
const color = (value, path) => { if (typeof value !== 'string' || !COLOR.test(value)) fail(path, 'color #RRGGBB.'); };
const boolean = (value, path) => { if (typeof value !== 'boolean') fail(path, 'debe ser verdadero o falso.'); };
const oneOf = values => (value, path) => {
  if (!values.includes(value)) fail(path, `debe ser uno de: ${values.join(', ')}.`);
};
const vector = (value, path) => {
  if (!Array.isArray(value) || value.length !== 3) fail(path, 'se esperaban [ancho, alto, fondo].');
  value.forEach((item, index) => number(0.02, 40)(item, `${path}[${index}]`));
};

// Las claves acabadas en «?» son opcionales.
function shape(fields) {
  return (value, path) => {
    if (!isObject(value)) fail(path, 'se esperaba un objeto.');
    const names = Object.keys(fields).map(key => key.replace('?', ''));
    for (const key of Object.keys(value)) if (!names.includes(key)) fail(path, `campo desconocido «${key}».`);
    for (const [key, check] of Object.entries(fields)) {
      const name = key.replace('?', '');
      if (value[name] === undefined) {
        if (!key.endsWith('?')) fail(path, `falta «${name}».`);
      } else check(value[name], `${path}.${name}`);
    }
  };
}

const list = (check, max) => (value, path) => {
  if (!Array.isArray(value) || value.length > max) fail(path, `lista de hasta ${max} elementos.`);
  value.forEach((item, index) => check(item, `${path}[${index}]`));
};

const coordinate = number(-100, 100);
const point = { id, x: coordinate, z: coordinate };
const rect = { x: coordinate, z: coordinate, width: number(0.1, 100), depth: number(0.1, 100) };
const overrides = (value, path) => {
  if (!isObject(value)) fail(path, 'se esperaba un objeto.');
  for (const [slot, tint] of Object.entries(value)) {
    if (!Object.hasOwn(materials, slot)) fail(path, `material desconocido «${slot}».`);
    color(tint, `${path}.${slot}`);
  }
};

const model = shape({
  url: (value, path) => {
    // Solo rutas relativas del propio sitio: un mapa importado no puede pedir recursos ajenos.
    if (typeof value !== 'string' || !/^assets\/[A-Za-z0-9_\-./]+\.(glb|gltf)$/.test(value) || value.includes('..')) {
      fail(path, 'ruta relativa dentro de assets/ a un .glb o .gltf.');
    }
  },
  size: vector, 'solid?': boolean, 'occludes?': boolean
});

const lighting = shape({
    'time?': oneOf(TIMES), 'sky?': color, 'ambient?': color, 'ambientIntensity?': number(0, 6),
    'sun?': color, 'sunIntensity?': number(0, 6)
  });
const atmosphere = shape({
    'effects?': list(oneOf(WEATHER), WEATHER.length), 'fogColor?': color,
    'fogNear?': number(0, 200), 'fogFar?': number(1, 400)
  });

const tile = { column: number(0, 39), row: number(0, 39) };
const battleFields = {
  region: shape({
    x: coordinate, z: coordinate, columns: number(2, 40), rows: number(2, 40), 'cell?': number(0.5, 4)
  }),
  'obstacles?': list(shape({ ...tile, kind: text(64) }), LIMITS.objects),
  'spawns?': list(shape({ id, side: oneOf(['ally', 'enemy']), ...tile }), LIMITS.list),
  'obstacleKind?': text(64),
  'keepScenery?': boolean,
  'encounter?': id,
  'variants?': (value, path) => {
    if (!isObject(value) || Object.keys(value).length > LIMITS.models) fail(path, 'objeto de variantes no válido.');
    for (const [key, entry] of Object.entries(value)) {
      id(key, `${path}.${key}`);
      shape({ 'lighting?': lighting, 'atmosphere?': atmosphere })(entry, `${path}.${key}`);
    }
  }
};

export const validateAmbience = shape({ 'lighting?': lighting, 'atmosphere?': atmosphere });

const unit = number(0, 1);
const material = shape({
  base: (value, path) => {
    if (!Object.hasOwn(materials, value)) fail(path, `material base desconocido «${value}».`);
  },
  'color?': color, 'roughness?': unit, 'metalness?': unit, 'opacity?': number(0.05, 1), 'emissive?': color
});
const choices = (value, path) => {
  if (!isObject(value)) fail(path, 'se esperaba un objeto.');
  for (const [name, choice] of Object.entries(value)) id(choice, `${path}.${name}`);
};

function checkVariants(object) {
  const variants = catalog[object.type]?.variants ?? {};
  for (const [name, choice] of Object.entries(object.options ?? {})) {
    if (!Object.hasOwn(variants, name) || !Object.hasOwn(variants[name].values, choice)) {
      fail(`mapa.objects.${object.id}`, `opción desconocida «${name}: ${choice}».`);
    }
  }
}

const finishes = (value, path) => {
  if (!isObject(value)) fail(path, 'se esperaba un objeto.');
  for (const [slot, name] of Object.entries(value)) {
    if (!Object.hasOwn(materials, slot)) fail(path, `material desconocido «${slot}».`);
    id(name, `${path}.${slot}`);
  }
};

const named = (check, max, label) => (value, path) => {
  if (!isObject(value) || Object.keys(value).length > max) fail(path, `objeto de ${label} no válido.`);
  for (const [key, entry] of Object.entries(value)) {
    id(key, `${path}.${key}`);
    check(entry, `${path}.${key}`, key);
  }
};

export const INTERACTION_KINDS = Object.freeze([
  'conversation', 'merchant', 'quest', 'chest', 'door', 'pickup', 'examine', 'clue', 'hidden', 'encounter', 'rest'
]);

const matching = (pattern, label) => (value, path) => {
  if (typeof value !== 'string' || value.length > 100 || !pattern.test(value)) fail(path, `${label} no válido: «${value}».`);
};
const conditions = list(matching(CONDITION, 'condición'), 8);
const effects = list(matching(EFFECT, 'efecto'), 8);
const dialogue = list(shape({
  id, text: text(600),
  'options?': list(shape({
    text: text(120), 'next?': id, 'requires?': conditions, 'effects?': effects, 'encounter?': id
  }), 6)
}), 40);

const mapShape = shape({
  version: oneOf([MAP_VERSION]),
  id,
  name: text(80),
  size: shape({ width: number(4, 100), depth: number(4, 100) }),
  'ground?': oneOf(TERRAINS),
  'models?': named((entry, path, key) => {
    if (Object.hasOwn(catalog, key)) fail(path, `«${key}» ya existe en el catálogo.`);
    model(entry, path);
  }, LIMITS.models, 'modelos'),
  'materials?': named(material, LIMITS.materials, 'materiales'),
  'layers?': list(shape({ id, name: text(40), 'hidden?': boolean, 'locked?': boolean }), LIMITS.layers),
  'levels?': list(shape({ id, name: text(40), elevation: number(-10, 30) }), LIMITS.layers),
  'connections?': list(shape({ id, kind: oneOf(CONNECTIONS), from: id, to: id, x: coordinate, z: coordinate }), LIMITS.list),
  'pois?': list(shape({
    ...point, kind: oneOf(POI_KINDS), label: text(60), 'radius?': number(0.3, 6), 'rotation?': number(-360, 360),
    'ref?': id
  }), LIMITS.list),
  'terrain?': list(shape({ type: oneOf(TERRAINS), ...rect, 'elevation?': number(0, 10) }), LIMITS.terrain),
  'objects?': list(shape({
    ...point, type: text(64), 'y?': number(-5, 30), 'rotation?': number(-360, 360), 'scale?': number(0.1, 10),
    'size?': vector, 'colors?': overrides, 'solid?': boolean, 'occludes?': boolean, 'light?': boolean,
    'options?': choices,
    'finishes?': finishes, 'layer?': id, 'level?': id, 'group?': id
  }), LIMITS.objects),
  'colliders?': list(shape({ id, ...rect }), LIMITS.colliders),
  'spawns': list(shape({ ...point, 'rotation?': number(-360, 360) }), LIMITS.list),
  'npcs?': list(shape({
    ...point, name: text(60), preset: oneOf(NPC_PRESETS), 'rotation?': number(-360, 360), 'interaction?': id
  }), LIMITS.list),
  'interactions?': list(shape({
    ...point, radius: number(0.3, 6), prompt: text(80), title: text(80), text: text(600), 'hidden?': boolean,
    'kind?': oneOf(INTERACTION_KINDS), 'requires?': conditions, 'effects?': effects, 'encounter?': id,
    'nodes?': dialogue, 'scope?': oneOf(['shared', 'individual'])
  }), LIMITS.list),
  'transitions?': list(shape({
    ...point, radius: number(0.3, 6), prompt: text(80), 'target?': id, 'spawn?': id,
    'requires?': conditions, 'lockedText?': text(200), 'hidden?': boolean
  }), LIMITS.list),
  'combatZones?': list(shape({ id, ...rect }), LIMITS.list),
  'encounters?': list(shape({
    id, title: text(60), stage: oneOf([0, 1, 2, 3, 4]), 'region?': id, 'requires?': conditions, 'foe?': text(40)
  }), LIMITS.list),
  'lighting?': lighting,
  'atmosphere?': atmosphere,
  'combat?': shape(battleFields),
  'combatRegions?': list(shape({ id, name: text(60), ...battleFields }), LIMITS.layers)
});

const LISTS = [
  'terrain', 'objects', 'colliders', 'spawns', 'npcs', 'interactions', 'transitions', 'combatZones',
  'layers', 'levels', 'connections', 'pois', 'combatRegions', 'encounters'
];

// Coherencia interna de los datos tácticos; la relación con el decorado la revisa combatIssues.
function checkCombat(map, combat, path) {
  const { region, obstacles = [], spawns = [], obstacleKind } = combat;
  const { x, z, columns, rows, cell = 1 } = region;
  if (!Number.isInteger(columns) || !Number.isInteger(rows)) fail(`${path}.region`, 'columnas y filas enteras.');
  if (x < -map.size.width / 2 || z < -map.size.depth / 2
    || x + columns * cell > map.size.width / 2 || z + rows * cell > map.size.depth / 2) {
    fail(`${path}.region`, 'la región de batalla se sale del mapa.');
  }
  for (const [name, list] of [['obstacles', obstacles], ['spawns', spawns]]) {
    const used = new Set();
    for (const { column, row } of list) {
      if (!Number.isInteger(column) || !Number.isInteger(row) || column >= columns || row >= rows) {
        fail(`${path}.${name}`, `casilla ${column},${row} fuera de la región.`);
      }
      if (used.has(`${column},${row}`)) fail(`${path}.${name}`, `casilla ${column},${row} repetida.`);
      used.add(`${column},${row}`);
    }
  }
  if (new Set(spawns.map(item => item.id)).size !== spawns.length) {
    fail(`${path}.spawns`, 'identificadores repetidos.');
  }
  for (const kind of [obstacleKind, ...obstacles.map(item => item.kind)]) {
    if (kind && !Object.hasOwn(catalog, kind)) fail(path, `obstáculo desconocido «${kind}».`);
  }
}

// Cada respuesta lleva a una frase existente y cada encuentro citado está definido con su región.
function checkStory(map) {
  const encounters = new Set(map.encounters.map(item => item.id));
  const known = (name, path) => { if (name && !encounters.has(name)) fail(path, `encuentro inexistente «${name}».`); };
  for (const encounter of map.encounters) {
    const region = encounter.region
      ? map.combatRegions.find(item => item.id === encounter.region) : map.combat;
    if (!region) fail(`mapa.encounters.${encounter.id}`, 'no tiene región de batalla.');
  }
  for (const item of map.interactions) {
    const path = `mapa.interactions.${item.id}`;
    known(item.encounter, path);
    const nodes = new Set(item.nodes?.map(node => node.id));
    if (nodes.size !== (item.nodes?.length ?? 0)) fail(path, 'frases con identificador repetido.');
    for (const option of item.nodes?.flatMap(node => node.options ?? []) ?? []) {
      known(option.encounter, path);
      if (option.next && !nodes.has(option.next)) fail(path, `frase inexistente «${option.next}».`);
    }
  }
}

function checkReferences(map) {
  const layers = new Set(map.layers.map(item => item.id));
  const levels = new Set(map.levels.map(item => item.id));
  for (const object of map.objects) {
    const path = `mapa.objects.${object.id}`;
    if (object.layer && !layers.has(object.layer)) fail(path, `capa inexistente «${object.layer}».`);
    if (object.level && !levels.has(object.level)) fail(path, `nivel inexistente «${object.level}».`);
    for (const name of Object.values(object.finishes ?? {})) {
      if (!Object.hasOwn(map.materials, name)) fail(path, `material propio inexistente «${name}».`);
    }
  }
  for (const link of map.connections) {
    for (const end of [link.from, link.to]) {
      if (!levels.has(end)) fail(`mapa.connections.${link.id}`, `nivel inexistente «${end}».`);
    }
  }
}

export function validateMap(input) {
  mapShape(input, 'mapa');
  const map = structuredClone(input);
  map.ground ??= 'stone';
  map.models ??= {};
  map.lighting ??= {};
  map.atmosphere ??= {};
  map.materials ??= {};
  for (const key of LISTS) map[key] ??= [];
  for (const key of LISTS.filter(name => name !== 'terrain')) {
    const ids = map[key].map(item => item.id);
    if (new Set(ids).size !== ids.length) fail(`mapa.${key}`, 'identificadores repetidos.');
  }
  for (const object of map.objects) {
    if (!Object.hasOwn(catalog, object.type) && !Object.hasOwn(map.models, object.type)) {
      fail(`mapa.objects.${object.id}`, `recurso desconocido «${object.type}».`);
    }
    checkVariants(object);
  }
  if (!map.spawns.length) fail('mapa.spawns', 'se necesita al menos un punto de aparición.');
  if (map.combat) checkCombat(map, map.combat, 'mapa.combat');
  for (const entry of map.combatRegions) checkCombat(map, entry, `mapa.combatRegions.${entry.id}`);
  checkReferences(map);
  checkStory(map);
  const known = new Set(map.interactions.map(item => item.id));
  for (const npc of map.npcs) {
    if (npc.interaction && !known.has(npc.interaction)) fail(`mapa.npcs.${npc.id}`, 'interacción inexistente.');
  }
  return map;
}

export const parseMap = textValue => {
  if (textValue.length > 1_000_000) throw new Error('El mapa supera 1 MB.');
  return validateMap(JSON.parse(textValue));
};
export const serializeMap = map => `${JSON.stringify(validateMap(map), null, 2)}\n`;
