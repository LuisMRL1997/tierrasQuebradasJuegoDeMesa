// Sonidos de un acontecimiento confirmado, a los mismos tiempos que su efecto visual y su animación.
import { createGameEffects } from '../vfx3d/catalog.mjs';
import { planEvent } from '../vfx3d/event-plan.mjs';
import { IMPACT_AT } from '../vfx3d/timeline.mjs';

const RESOLUTION_AT = IMPACT_AT + 0.2;
// Segundos que tarda en acabar de oírse el último sonido de un acontecimiento.
export const COMBAT_TAIL = RESOLUTION_AT + 0.7;
const CLASSES = ['arcanista', 'barbaro', 'aruspice', 'conjurador', 'evocador', 'encantador', 'mistico'];

// Efectos genéricos o de arma: [lanzamiento, impacto].
const FAMILIES = {
  'weapon:blade': ['combat.swing', 'combat.cut'],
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
  [/summon|invo|familiar/i, 'combat.summon']
];

export function planCombatSounds(event, units, registry = createGameEffects()) {
  const source = units.get(event.sourceId);
  const target = units.get(event.targetId);
  const cues = [];
  const add = (id, at, from = source) => {
    if (id) cues.push({ id, at, position: from && { x: from.x, z: from.y } });
  };
  // La armadura rota o reparada puede anunciarse sin cambio de PS y, por tanto, sin efecto visual.
  const words = `${event.action} ${event.detail ?? ''}`;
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
  const owner = registry.ownerOf(effect.id);
  const special = SPECIALS.find(([pattern]) => pattern.test(event.skillId ?? ''))?.[1];
  const throwing = event.skillId?.startsWith('throw');
  const lands = effect.travel || effect.cast?.length || event.from !== undefined ? IMPACT_AT : 0.08;
  if (CLASSES.includes(owner)) {
    add(`magic.${owner}.cast`, 0);
    if (effect.travel) add(`magic.${owner}.travel`, IMPACT_AT * 0.45);
    add(`magic.${owner}.impact`, lands, target);
  } else {
    const [cast, impact] = FAMILIES[effect.id] ?? ['combat.swing', 'combat.impact'];
    add(throwing ? 'combat.throw' : cast, 0);
    if (effect.travel) add('combat.projectile', IMPACT_AT * 0.45);
    add(impact, lands, target);
  }
  add(special, lands, target);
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
