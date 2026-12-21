// Catálogo puro de arenas por capítulo y miniaturas/estatuas tácticas.
// Sin acceso al DOM ni importación del motor (js/data/ -> datos puros).

export const ARENAS = [
  {
    stage: 0,
    id: 'cap-1',
    name: 'La escuela abandonada',
    backdrop: 'assets/arenas/cap-1.svg',
    wallKind: 'ruin',
    ambient: '#d9a45b',
    floorTint: 'rgba(34, 42, 34, 0.24)'
  },
  {
    stage: 1,
    id: 'cap-2',
    name: 'El túnel de las fábricas',
    backdrop: 'assets/arenas/cap-2.svg',
    wallKind: 'pipe',
    ambient: '#c9884a',
    floorTint: 'rgba(36, 32, 28, 0.24)'
  },
  {
    stage: 2,
    id: 'cap-3',
    name: 'La cámara subterránea',
    backdrop: 'assets/arenas/cap-3.svg',
    wallKind: 'pillar',
    ambient: '#e2a34c',
    floorTint: 'rgba(28, 26, 24, 0.2)'
  },
  {
    stage: 3,
    id: 'cap-4',
    name: 'La fundición',
    backdrop: 'assets/arenas/cap-4.svg',
    wallKind: 'forge',
    ambient: '#e86f38',
    floorTint: 'rgba(48, 22, 16, 0.25)'
  },
  {
    stage: 4,
    id: 'cap-5',
    name: 'El pozo de las voces',
    backdrop: 'assets/arenas/cap-5.svg',
    wallKind: 'monolith',
    ambient: '#6fb4e8',
    floorTint: 'rgba(18, 24, 42, 0.28)'
  }
];

export const MINIATURES = {
  // --- 1. Clases de héroes (7) ---
  aruspice: { id: 'aruspice', name: 'Teurgo', category: 'hero', shape: 'caster_staff', primary: '#d9b562', secondary: '#557d6a', glow: '#f8e3a0' },
  conjurador: { id: 'conjurador', name: 'Zahorí', category: 'hero', shape: 'elemental_mage', primary: '#e08b46', secondary: '#3c7a9c', glow: '#ffc57a' },
  evocador: { id: 'evocador', name: 'Hechicero', category: 'hero', shape: 'necromancer', primary: '#5bc78b', secondary: '#4d3a6b', glow: '#8cf2bd' },
  arcanista: { id: 'arcanista', name: 'Arcanista', category: 'hero', shape: 'arcane_hat', primary: '#5882d6', secondary: '#3f326b', glow: '#9ec4ff' },
  barbaro: { id: 'barbaro', name: 'Bárbaro', category: 'hero', shape: 'warrior_axe', primary: '#b96d3c', secondary: '#6b4730', glow: '#f4c287' },
  encantador: { id: 'encantador', name: 'Encantador', category: 'hero', shape: 'tinkerer', primary: '#c8b68c', secondary: '#5b6d7a', glow: '#ffe7b3' },
  mistico: { id: 'mistico', name: 'Místico', category: 'hero', shape: 'mirror_sage', primary: '#c978b8', secondary: '#43587a', glow: '#f5b8e8' },

  // --- 2. Enemigos y jefes por capítulo (5) ---
  acechador: { id: 'acechador', name: 'Acechador', category: 'boss', shape: 'stalker', primary: '#4c525c', secondary: '#1c1f24', glow: '#d95b5b' },
  aberracion: { id: 'aberracion', name: 'Aberración', category: 'boss', shape: 'aberration', primary: '#8c6252', secondary: '#3c2b26', glow: '#e06d53' },
  custodio: { id: 'custodio', name: 'Custodio Mayor', category: 'boss', shape: 'heavy_warden', primary: '#9a8c68', secondary: '#454035', glow: '#e8b86b' },
  vigia_fundicion: { id: 'vigia_fundicion', name: 'Vigía de la fundición', category: 'boss', shape: 'forge_overseer', primary: '#b55f3c', secondary: '#3f2924', glow: '#ff8a4c' },
  guardian_pozo: { id: 'guardian_pozo', name: 'Guardián del pozo', category: 'boss', shape: 'abyssal_titan', primary: '#5a6b9e', secondary: '#222840', glow: '#8ab4ff' },

  // --- 3. Arquetipos enemigos (7) ---
  centinela: { id: 'centinela', name: 'Centinela', category: 'archetype', shape: 'shield_knight', primary: '#8a8274', secondary: '#3d3a36', glow: '#e06060' },
  devastador: { id: 'devastador', name: 'Devastador', category: 'archetype', shape: 'berserker', primary: '#94624c', secondary: '#3a2924', glow: '#e86858' },
  duelista: { id: 'duelista', name: 'Duelista', category: 'archetype', shape: 'dual_blades', primary: '#8c7a62', secondary: '#33302c', glow: '#e87868' },
  hostigador: { id: 'hostigador', name: 'Hostigador', category: 'archetype', shape: 'skirmisher', primary: '#7a7560', secondary: '#2f322c', glow: '#e08458' },
  taumaturgo: { id: 'taumaturgo', name: 'Taumaturgo', category: 'archetype', shape: 'dark_caster', primary: '#6c5a8a', secondary: '#272036', glow: '#c87aff' },
  auxiliar: { id: 'auxiliar', name: 'Auxiliar', category: 'archetype', shape: 'support_cleric', primary: '#a89f8a', secondary: '#3b4a42', glow: '#98e0b8' },
  mistico_enemigo: { id: 'mistico_enemigo', name: 'Místico Enemigo', category: 'archetype', shape: 'mirror_sage', primary: '#9e5a88', secondary: '#2c2238', glow: '#ef8cd4' },

  // --- 4. Criaturas, familiares, invocaciones y artilugios (21) ---
  leon_fuego: { id: 'leon_fuego', name: 'León de Fuego', category: 'summon', shape: 'quadruped_lion', primary: '#e87a30', secondary: '#7a2c14', glow: '#ffbf5e' },
  hidra_agua: { id: 'hidra_agua', name: 'Hidra de Agua', category: 'summon', shape: 'hydra', primary: '#4998b8', secondary: '#1c445c', glow: '#8ce3ff' },
  cabeza_hidra: { id: 'cabeza_hidra', name: 'Cabeza de Hidra', category: 'summon', shape: 'serpent', primary: '#4da878', secondary: '#1e4a38', glow: '#8ef0bc' },
  halcon_aire: { id: 'halcon_aire', name: 'Halcón de Aire', category: 'summon', shape: 'bird', primary: '#b59264', secondary: '#4d3e2e', glow: '#dceeff' },
  oso_tierra: { id: 'oso_tierra', name: 'Oso de Tierra', category: 'summon', shape: 'bear', primary: '#8c7252', secondary: '#403428', glow: '#c8b288' },
  zorro_blanco: { id: 'zorro_blanco', name: 'Zorro Blanco', category: 'summon', shape: 'fox', primary: '#dce4ec', secondary: '#6c7c8e', glow: '#ffffff' },
  aberracion_disforme: { id: 'aberracion_disforme', name: 'Aberración Disforme', category: 'summon', shape: 'spider', primary: '#6c4d7a', secondary: '#261a2e', glow: '#c580f0' },
  escarabajo_espinoso: { id: 'escarabajo_espinoso', name: 'Escarabajo Espinoso', category: 'summon', shape: 'beetle', primary: '#8c6a42', secondary: '#3b2b1a', glow: '#d8b46c' },
  dragon_tempestad: { id: 'dragon_tempestad', name: 'Dragón de Tempestad', category: 'summon', shape: 'dragon', primary: '#4e7ea6', secondary: '#1e3044', glow: '#88d8ff' },
  esqueleto: { id: 'esqueleto', name: 'Esqueleto', category: 'summon', shape: 'skeleton', primary: '#cfc8b8', secondary: '#47433c', glow: '#8ce6b0' },
  demonio_menor: { id: 'demonio_menor', name: 'Demonio Menor', category: 'summon', shape: 'demon', primary: '#b8423c', secondary: '#421818', glow: '#ff7a6b' },
  demonio_invocado: { id: 'demonio_invocado', name: 'Demonio Invocado', category: 'summon', shape: 'demon_fire', primary: '#d9542b', secondary: '#4a1a12', glow: '#ffaa54' },
  torreta: { id: 'torreta', name: 'Torreta Automática', category: 'summon', shape: 'turret', primary: '#b88f50', secondary: '#473c2c', glow: '#ffd68a' },
  torreta_hombro: { id: 'torreta_hombro', name: 'Torreta de Hombro', category: 'summon', shape: 'turret', primary: '#a6824c', secondary: '#3e3528', glow: '#ffd080' },
  muro_cristal: { id: 'muro_cristal', name: 'Muro de Cristal', category: 'summon', shape: 'crystal_wall', primary: '#6cb8e6', secondary: '#244666', glow: '#b8ecff' },
  reflejo_arcano: { id: 'reflejo_arcano', name: 'Reflejo Arcano', category: 'summon', shape: 'ghost', primary: '#68b4f0', secondary: '#26466b', glow: '#b4e4ff' },
  herbal: { id: 'herbal', name: 'Herbal', category: 'summon', shape: 'plant', primary: '#68b86a', secondary: '#2a4d2c', glow: '#fff08a' },
  robot_reparacion: { id: 'robot_reparacion', name: 'Robot de Reparación', category: 'summon', shape: 'robot', primary: '#b89458', secondary: '#4a3d2b', glow: '#8cf2c8' },
  parasito: { id: 'parasito', name: 'Parásito', category: 'summon', shape: 'parasite', primary: '#9c4c64', secondary: '#381a24', glow: '#ff7aa0' },
  arana_acido: { id: 'arana_acido', name: 'Araña de Ácido', category: 'summon', shape: 'spider', primary: '#5ca854', secondary: '#1f3d1e', glow: '#9eff7a' },
  bestia_caos: { id: 'bestia_caos', name: 'Bestia del Caos', category: 'summon', shape: 'wolf', primary: '#8c4c42', secondary: '#361b18', glow: '#ff8a6b' },

  // --- 5. Transformaciones y estados especiales (7) ---
  forma_tigre: { id: 'forma_tigre', name: 'Forma de Tigre', category: 'form', shape: 'quadruped_lion', primary: '#d98838', secondary: '#4a2b14', glow: '#ffd080' },
  forma_oso: { id: 'forma_oso', name: 'Forma de Oso', category: 'form', shape: 'bear', primary: '#8c6240', secondary: '#3b281a', glow: '#d9b48a' },
  forma_cuervo: { id: 'forma_cuervo', name: 'Forma de Cuervo', category: 'form', shape: 'bird', primary: '#4e5866', secondary: '#1a1f26', glow: '#9ec4e8' },
  forma_lobo: { id: 'forma_lobo', name: 'Licantropía (Lobo)', category: 'form', shape: 'wolf', primary: '#7c8694', secondary: '#2c3138', glow: '#d0e2f8' },
  oveja: { id: 'oveja', name: 'Oveja (Polimorfia)', category: 'form', shape: 'sheep', primary: '#e6e0d4', secondary: '#6c665c', glow: '#fff9e6' },
  exotraje: { id: 'exotraje', name: 'Exotraje', category: 'form', shape: 'exosuit', primary: '#c49e56', secondary: '#4a3d28', glow: '#ffe49e' },
  mutante_disforme: { id: 'mutante_disforme', name: 'Mutante Disforme', category: 'form', shape: 'aberration', primary: '#8a528c', secondary: '#301b36', glow: '#df8eff' },

  // --- Fallback seguro ---
  desconocido: { id: 'desconocido', name: 'Combatiente', category: 'fallback', shape: 'shield_knight', primary: '#9e8f72', secondary: '#3a362f', glow: '#e8cfa0' }
};

function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const NAME_MATCHERS = [
  [/leon/, 'leon_fuego'],
  [/cabeza.*hidra/, 'cabeza_hidra'],
  [/hidra/, 'hidra_agua'],
  [/halcon|aguila|ave/, 'halcon_aire'],
  [/oso.*tierra/, 'oso_tierra'],
  [/zorro/, 'zorro_blanco'],
  [/escarabajo/, 'escarabajo_espinoso'],
  [/dragon|tempestad/, 'dragon_tempestad'],
  [/esqueleto/, 'esqueleto'],
  [/demonio.*invocado/, 'demonio_invocado'],
  [/demonio/, 'demonio_menor'],
  [/torreta.*hombro/, 'torreta_hombro'],
  [/torreta|canon/, 'torreta'],
  [/muro.*cristal|cristal/, 'muro_cristal'],
  [/reflejo|clon|espejismo/, 'reflejo_arcano'],
  [/herbal|flor|brote|planta/, 'herbal'],
  [/robot|dron/, 'robot_reparacion'],
  [/parasito/, 'parasito'],
  [/arana/, 'arana_acido'],
  [/bestia.*caos/, 'bestia_caos'],
  [/mutante/, 'mutante_disforme'],
  [/oveja/, 'oveja'],
  [/exotraje/, 'exotraje'],
  [/acechador/, 'acechador'],
  [/aberracion.*disforme/, 'aberracion_disforme'],
  [/aberracion/, 'aberracion'],
  [/custodio/, 'custodio'],
  [/vigia|fundicion|capataz/, 'vigia_fundicion'],
  [/guardian.*pozo|profundidades/, 'guardian_pozo'],
  [/centinela/, 'centinela'],
  [/devastador/, 'devastador'],
  [/duelista/, 'duelista'],
  [/hostigador/, 'hostigador'],
  [/taumaturgo/, 'taumaturgo'],
  [/auxiliar/, 'auxiliar'],
  [/mistico/, 'mistico_enemigo']
];

export function getArenaForStage(stage = 0) {
  const idx = Math.max(0, Math.min(ARENAS.length - 1, Number(stage) || 0));
  return ARENAS[idx];
}

export function miniatureImagePath(miniature) {
  if (!miniature || miniature.category === 'fallback') {
    return '';
  }
  return `assets/miniatures/${miniature.id}.webp`;
}

export function resolveMiniature(unit, { isEnemy = false, isFamiliar = false } = {}) {
  if (!unit) {
    return MINIATURES.desconocido;
  }
  // 1. Transformaciones activas tienen prioridad sobre la clase base
  if (unit.sheep || unit.polymorph) {
    return MINIATURES.oveja;
  }
  if (unit.suit37 || unit.exosuit) {
    return MINIATURES.exotraje;
  }
  if (unit.wolf) {
    return MINIATURES.forma_lobo;
  }
  if (unit.tiger) {
    return MINIATURES.forma_tigre;
  }
  if (unit.bear) {
    return MINIATURES.forma_oso;
  }
  if (unit.crow || unit.birdForm) {
    return MINIATURES.forma_cuervo;
  }
  if (unit.mutant || unit.type === 'mutant') {
    return MINIATURES.mutante_disforme;
  }

  // 2. Familiares, invocaciones, jefes y arquetipos por nombre o clave
  const normName = normalizeText(unit.name);
  const normType = normalizeText(unit.type || unit.archetype || '');

  if (isFamiliar || isEnemy || !unit.cls) {
    for (const [pattern, key] of NAME_MATCHERS) {
      if (pattern.test(normName) || (normType && pattern.test(normType))) {
        return MINIATURES[key];
      }
    }
  }

  // 3. Arquetipo enemigo directo si vino como propiedad
  if (isEnemy && unit.archetype) {
    const archKey = unit.archetype === 'zahori'
      ? 'taumaturgo'
      : unit.archetype === 'mistico'
        ? 'mistico_enemigo'
        : unit.archetype;
    if (MINIATURES[archKey]) {
      return MINIATURES[archKey];
    }
  }

  // 4. Clase de héroe
  if (unit.cls && MINIATURES[unit.cls]) {
    return MINIATURES[unit.cls];
  }

  // 5. Búsqueda general por nombre y fallback seguro
  for (const [pattern, key] of NAME_MATCHERS) {
    if (pattern.test(normName)) {
      return MINIATURES[key];
    }
  }
  return MINIATURES.desconocido;
}
