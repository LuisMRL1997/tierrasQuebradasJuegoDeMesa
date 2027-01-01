// Sonidos de un acontecimiento confirmado, a los mismos tiempos que su efecto visual y su animación.
import { createGameEffects } from '../vfx3d/catalog.mjs';
import { planEvent } from '../vfx3d/event-plan.mjs';
import { IMPACT_AT } from '../vfx3d/timeline.mjs';

const RESOLUTION_AT = IMPACT_AT + 0.2;
// Segundos que tarda en acabar de oírse el último sonido de un acontecimiento.
export const COMBAT_TAIL = RESOLUTION_AT + 0.7;
const CLASSES = ['arcanista', 'barbaro', 'aruspice', 'conjurador', 'evocador', 'encantador', 'mistico'];
const ELEMENTS = {
  fuego: 'fire', agua: 'water', viento: 'air', tierra: 'earth', veneno: 'wild', hielo: 'frost',
  electricidad: 'electric', normalidad: 'normality', deformidad: 'distortion'
};

export const INNATE_CUE = /· (?:Sobremarcha \+|Eco recupera)|Furia desvía/i;

function magicFamily(effect, owner) {
  if (!CLASSES.includes(owner)) return null;
  const element = effect.id === 'familiar_wild' ? 'wild' : ELEMENTS[effect.palette];
  return owner === 'conjurador' && element ? `${owner}.${element}` : owner;
}

// Efectos genéricos o de arma: [lanzamiento, impacto].
const FAMILIES = {
  'weapon:blade': ['combat.swing', 'combat.cut'],
  'weapon:heavy-blade': ['combat.swing', 'combat.cut'],
  'weapon:blunt': ['combat.swing', 'combat.blunt'],
  'weapon:spear': ['combat.swing', 'combat.thrust'],
  'weapon:unarmed': ['combat.swing', 'combat.melee'],
  'weapon:bow': ['combat.bow', 'combat.impact'],
  'weapon:gun': ['combat.shot', 'combat.impact'],
  'weapon:magic': ['magic.evocador.cast', 'magic.evocador.impact'],
  'creature:claw': ['combat.swing', 'combat.cut'],
  'creature:bite': ['combat.swing', 'combat.bite'],
  'creature:shot': ['combat.throw', 'combat.impact'],
  'generic:damage': [null, 'combat.damage'],
  'generic:heal': [null, 'combat.heal'],
  'generic:block': [null, 'combat.block'],
  'generic:teleport': ['magic.arcanista.cast', 'magic.arcanista.impact']
};

// Palabras de la habilidad que afinan la respuesta, sea cual sea su clase.
const SPECIALS = [
  [/explo|bomb|grenade|granada/i, 'combat.explosion'],
  [/shield|escudo|barrier|aegis/i, 'combat.shield'],
  [/summon|invo|familiar/i, 'combat.summon'],
  [/trap|mine|enDevice/i, 'magic.detail.device']
];

const DEVICE_DEPLOYMENTS = new Set(['enContact', 'enProximity', 'turret']);

function specialSound(effect) {
  if (DEVICE_DEPLOYMENTS.has(effect.id)) return 'magic.detail.device';
  if (effect.impact?.some(part => part.component === 'explosion')) return 'combat.explosion';
  if (effect.impact?.some(part => part.component === 'invocacion')) return 'combat.summon';
  return SPECIALS.find(([pattern]) => pattern.test(effect.id))?.[1];
}

export function planCastSound(skillId, registry) {
  const effect = registry.resolve(skillId);
  const family = magicFamily(effect, registry.ownerOf(effect.id));
  const special = specialSound(effect);
  return { id: family ? `magic.${family}.cast` : special ?? 'combat.shield', special };
}

export function planCombatSounds(event, units, registry = createGameEffects()) {
  const source = units.get(event.sourceId);
  const target = units.get(event.targetId);
  const cues = [];
  const add = (id, at, from = source, volume = 1) => {
    if (id && !cues.some(cue => cue.id === id && cue.at === at)) {
      cues.push({ id, at, volume, position: from && { x: from.x, z: from.y } });
    }
  };
  // La armadura rota o reparada puede anunciarse sin cambio de PS y, por tanto, sin efecto visual.
  const words = `${event.action} ${event.detail ?? ''}`;
  if (/· Sobremarcha \+/i.test(words)) add('magic.detail.drive', 0);
  else if (/· Eco recupera/i.test(words)) add('magic.detail.echo', 0);
  else if (/Furia desvía/i.test(words)) add('magic.barbaro.cast', 0);
  if (/armadura rota/i.test(words)) add('combat.armorbreak', IMPACT_AT, target ?? source);
  else if (/\brepara(r|ción)?(?![a-záéíóú])/i.test(words)) add('combat.repair', 0);
  if (/venen|quemad|ard[ei]|sangr|aturd|inmoviliz|congel|maldi|ralentiz/i.test(event.detail ?? '')) {
    add('combat.status', IMPACT_AT, target ?? source);
  }
  if (/bloque[ao]/i.test(words) && event.to < event.from) add('combat.block', IMPACT_AT, target);
  const plan = planEvent(event, units, registry);
  if (!plan) return cues;
  // Un teletransporte o una técnica que desplaza conserva su propio sonido; solo caminar da pasos.
  if (plan.effect.id === 'move') {
    add('step.stone', 0, target ?? source);
    add('step.stone', IMPACT_AT, target ?? source);
    return cues;
  }
  const effect = plan.effect;
  const mineHit = (effect.id === 'enContact' || effect.id === 'enProximity') &&
    !event.moved && event.from !== undefined && event.to <= event.from;
  const family = magicFamily(effect, registry.ownerOf(effect.id));
  const special = mineHit ? null : specialSound(effect);
  const throwing = event.skillId?.startsWith('throw');
  const lands = effect.travel || effect.cast?.length || event.from !== undefined ? IMPACT_AT : 0.08;
  if (mineHit) {
    add('combat.explosion', IMPACT_AT, target);
  } else if (family) {
    add(`magic.${family}.cast`, 0);
    if (effect.travel) add(`magic.${family}.travel`, IMPACT_AT * 0.45);
    add(`magic.${family}.impact`, lands, target, special ? .68 : 1);
  } else {
    const [cast, impact] = FAMILIES[effect.id] ?? ['combat.swing', 'combat.impact'];
    add(throwing ? 'combat.throw' : cast, 0);
    if (effect.travel) add('combat.projectile', IMPACT_AT * 0.45);
    add(impact, lands, target);
  }
  add(special, lands, target, .72);
  if (event.to < event.from) {
    const critical = /crít/i.test(`${event.action} ${event.detail ?? ''}`);
    if (critical) add('combat.critical', IMPACT_AT, target);
    if (/armadura(?! rota)/i.test(event.detail ?? '')) add('combat.armor', IMPACT_AT, target);
    if (event.to <= 0) add('combat.death', RESOLUTION_AT, target);
  } else if (event.to > event.from && !cues.some(cue => cue.id === 'combat.heal')) {
    add('combat.heal', RESOLUTION_AT, target);
  } else if (/esquiv|falla/i.test(event.detail ?? '')) {
    add('combat.dodge', IMPACT_AT, target);
  }
  return cues;
}
