import { resolveMiniature } from '../data/miniatures.mjs';
import { WEAP } from '../data/weapons.mjs';
import { mergeAppearanceWithGear, sanitizeAppearance } from '../characters3d/appearance-contract.mjs';
import { weapons } from '../characters3d/equipment-catalog.mjs';
import { species } from '../creatures3d/catalog.mjs';
import { creaturePresets } from '../creatures3d/presets.mjs';
import { ENEMY_COLORS } from '../data/enemies.mjs';
import { monsterPresets } from '../monsters3d/presets.mjs';
import { monsterAnatomy } from '../monsters3d/schema.mjs';

const creatureSpecies = {
  forma_lobo: 'canine_wolf',
  forma_tigre: 'feline_tiger',
  forma_oso: 'ursid_bear',
  leon_fuego: 'feline_lion',
  hidra_agua: 'hydra_water',
  cabeza_hidra: 'hydra_head',
  halcon_aire: 'avian_falcon',
  oso_tierra: 'ursid_bear',
  zorro_blanco: 'canine_fox',
  escarabajo_espinoso: 'arthropod_beetle',
  dragon_tempestad: 'dragon_tempest',
  forma_cuervo: 'avian_falcon'
};
// Los enemigos de región no tienen miniatura propia: se visten con modelos que ya existen.
const foeCreatures = {
  serpent: { species: 'snake' },
  rat: { species: 'rat' },
  sewerCrocodile: { species: 'crocodile' }
};
const foeHumanoids = { thug: 'hostigador', knifer: 'duelista', burglar: 'auxiliar', bruiser: 'devastador', mobster: 'centinela' };
const foeMonsters = { ratPrince: 'principe_rata' };
const speciesLooks = {
  forma_cuervo: { coatColor: '#23242C', secondaryColor: '#3A3D4A', beak: 'falcon_short', tail: 'falcon_fan', claws: 'falcon_talons' }
};
const grips = {
  arco_compuesto: 'bow', pistola: 'pistol', carabina_resortes: 'rifle',
  baston_conductor: 'staff', foco_canalizacion: 'focus', amplificador_campo: 'focus',
  varita_magica: 'focus', pistola_auxiliar: 'pistol'
};
const sideColors = { ally: '#79dbc3', enemy: '#ef988c', familiar: '#aec7ff' };

function heroModel(unit, name) {
  const appearance = sanitizeAppearance(unit.appearance3d, unit.cls);
  const config = mergeAppearanceWithGear(appearance, unit, name);
  const { weapon, offhand } = config;
  return {
    kind: 'hero',
    anatomy: 'humanoid',
    grip: grips[weapon] ?? weapons[weapon]?.grip ?? 'unarmed',
    ...(grips[offhand] && { offhandGrip: grips[offhand] }),
    ranged: WEAP[unit.weapon]?.[2] > 1 && weapon !== 'pica_industrial',
    config,
  };
}

// El equipo activo se añade sobre el héroe para no perder su identidad.
function addons(unit) {
  return [
    (unit.suit37 || unit.exosuit) && 'exosuit_frame',
    unit.enShoulder && 'shoulder_turret',
    unit.enRepair && 'companion_drone',
  ].filter(Boolean);
}

function monsterModel(unit, id, name) {
  const preset = monsterPresets[id];
  const character = preset.character && { ...preset.character };
  if (character && preset.group === 'archetype' && Object.hasOwn(ENEMY_COLORS, unit.enemyClass)) {
    character.shirtColor = ENEMY_COLORS[unit.enemyClass].toUpperCase();
    character.capeColor = character.shirtColor;
  }
  const weapon = character?.weapon;
  return {
    kind: 'monster',
    anatomy: monsterAnatomy(preset),
    grip: grips[weapon] ?? weapons[weapon]?.grip ?? 'unarmed',
    config: { ...preset, name, ...(character && { character }) },
  };
}

export function mapUnit(unit, side, maxHealth) {
  const miniature = resolveMiniature(unit, { isEnemy: side === 'enemy', isFamiliar: side === 'familiar' });
  const name = String(unit.name || miniature.name).trim().slice(0, 80) || miniature.name;
  const description = {
    id: unit.id, name, side, color: sideColors[side], x: unit.x, y: unit.y, hp: unit.hp,
    max: maxHealth ?? (unit.max || unit.hp || 1), ranged: (unit.range ?? 1) > 1
  };
  const disguised = unit.sheep || unit.polymorph;
  const foe = disguised ? undefined : foeCreatures[unit.foeKind];
  const speciesId = disguised ? null
    : foe?.species ?? creatureSpecies[miniature.id] ?? (unit.radDeerMove ? 'ungulate_deer' : null);
  if (speciesId) {
    const preset = Object.values(creaturePresets).find(config => config.species === speciesId);
    return {
      ...description, kind: 'creature', anatomy: species[speciesId].family,
      config: { ...preset, ...speciesLooks[miniature.id], ...foe, id: speciesId, name, species: speciesId }
    };
  }
  if (!disguised && Object.hasOwn(foeHumanoids, unit.foeKind)) {
    return { ...description, ...monsterModel(unit, foeHumanoids[unit.foeKind], name) };
  }
  if (!disguised && Object.hasOwn(foeMonsters, unit.foeKind)) {
    return { ...description, ...monsterModel(unit, foeMonsters[unit.foeKind], name) };
  }
  const hero = side === 'ally' && unit.cls && !disguised;
  if (hero && (miniature.category !== 'form' || miniature.id === 'exotraje')) {
    return { ...description, ...heroModel(unit, name), addons: addons(unit) };
  }
  if (!disguised && Object.hasOwn(monsterPresets, miniature.id)) {
    return { ...description, ...monsterModel(unit, miniature.id, name) };
  }
  return { ...description, kind: 'provisional', anatomy: null, silhouette: miniature.shape };
}

export function projectUnits(view) {
  const { state, actor, at, board, getStats } = view;
  const units = [];
  for (const tile of board.children) {
    const unit = at(Number(tile.dataset.x), Number(tile.dataset.y));
    if (!unit || unit.hp <= 0) continue;
    const side = state.enemies.includes(unit) ? 'enemy' : state.fam.includes(unit) ? 'familiar' : 'ally';
    const maxHealth = side === 'ally' ? getStats?.(unit).hp : undefined;
    const descriptor = mapUnit(unit, side, maxHealth);
    units.push({ ...descriptor, active: unit.id === actor.id });
  }
  return units;
}
