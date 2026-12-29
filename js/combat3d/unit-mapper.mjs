import { resolveMiniature } from '../data/miniatures.mjs';
import { WEAP } from '../data/weapons.mjs';
import { mergeAppearanceWithGear, sanitizeAppearance } from '../characters3d/appearance-contract.mjs';
import { weapons } from '../characters3d/equipment-catalog.mjs';
import { checkModelVariant } from '../characters3d/model-variants.mjs';
import { species } from '../creatures3d/catalog.mjs';
import { creaturePresets } from '../creatures3d/presets.mjs';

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
  dragon_tempestad: 'dragon_tempest'
};

const grips = {
  arco_compuesto: 'bow',
  pistola: 'pistol',
  carabina_resortes: 'rifle',
  baston_conductor: 'staff',
  foco_canalizacion: 'focus',
  amplificador_campo: 'focus'
};

const sideColors = {
  ally: '#79dbc3',
  enemy: '#ef988c',
  familiar: '#aec7ff'
};

function heroModel(unit, name, variant) {
  const appearance = sanitizeAppearance(unit.appearance3d, unit.cls);
  const config = mergeAppearanceWithGear(appearance, unit, name);
  const { weapon } = config;

  return {
    kind: 'hero',
    anatomy: 'humanoid',
    grip: grips[weapon] ?? weapons[weapon]?.grip ?? 'unarmed',
    ranged: WEAP[unit.weapon]?.[2] > 1 && weapon !== 'pica_industrial',
    variant: variant ?? appearance.modelVariant,
    config
  };
}

export function mapUnit(unit, side, variant, maxHealth) {
  if (variant !== undefined) checkModelVariant(variant);

  const miniature = resolveMiniature(unit, {
    isEnemy: side === 'enemy',
    isFamiliar: side === 'familiar'
  });

  const name = String(unit.name || miniature.name)
    .trim().slice(0, 80) || miniature.name;

  const description = {
    id: unit.id,
    name,
    side,
    color: sideColors[side],
    x: unit.x,
    y: unit.y,
    hp: unit.hp,
    max: maxHealth ?? (unit.max || unit.hp || 1),
    ranged: (unit.range ?? 1) > 1
  };

  const speciesId = unit.sheep || unit.polymorph
    ? null
    : creatureSpecies[miniature.id]
      ?? (unit.radDeerMove ? 'ungulate_deer' : null);

  if (speciesId) {
    const preset = Object.values(creaturePresets)
      .find(config => config.species === speciesId);

    return {
      ...description,
      kind: 'creature',
      anatomy: species[speciesId].family,
      config: { ...preset, id: speciesId, name, species: speciesId }
    };
  }

  if (side === 'ally' && unit.cls && miniature.category !== 'form') {
    return {
      ...description,
      ...heroModel(unit, name, variant)
    };
  }

  return {
    ...description,
    kind: 'provisional',
    anatomy: null,
    silhouette: miniature.shape
  };
}

export function projectUnits(view, variant) {
  const { state, actor, at, board, getStats } = view;
  const units = [];

  for (const tile of board.children) {
    const unit = at(Number(tile.dataset.x), Number(tile.dataset.y));
    if (!unit || unit.hp <= 0) continue;

    const side = state.enemies.includes(unit)
      ? 'enemy'
      : state.fam.includes(unit) ? 'familiar' : 'ally';

    const maxHealth = side === 'ally'
      ? getStats?.(unit).hp
      : undefined;

    const descriptor = mapUnit(unit, side, variant, maxHealth);

    units.push({
      ...descriptor,
      active: unit.id === actor.id
    });
  }

  return units;
}