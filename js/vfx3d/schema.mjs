// Validación de configuraciones declarativas; el JSON importado no es de confianza.
import { components } from './components.mjs';
import { palettes } from './palettes.mjs';

export const COVERAGE = Object.freeze(['specific', 'composed', 'generic', 'pending']);
export const ANCHORS = Object.freeze([
  'hand_r', 'hand_l', 'weapon_tip', 'weapon_muzzle', 'head', 'chest', 'ground', 'origin'
]);
export const BODY_INTENTS = Object.freeze(['cast', 'attack_melee', 'attack_ranged']);

const STEP_KEYS = new Set(['component', 'anchor', 'count', 'size', 'palette', 'delay']);
const EFFECT_KEYS = new Set(['id', 'coverage', 'palette', 'body', 'cast', 'travel', 'impact', 'note']);
const HEX = /^#[0-9a-f]{6}$/i;
export const MAX_STEPS = 6;

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function checkPalette(value, path) {
  if (typeof value === 'string' && Object.hasOwn(palettes, value)) return;
  if (isObject(value) && ['primary', 'secondary', 'glow'].every(key => HEX.test(value[key]))
    && Object.keys(value).length === 3) return;
  throw new Error(`${path}: paleta no válida.`);
}

function checkRange(value, min, max, path) {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(`${path}: debe estar entre ${min} y ${max}.`);
  }
}

function checkStep(step, path) {
  if (!isObject(step)) throw new Error(`${path}: se esperaba un objeto.`);
  for (const key of Object.keys(step)) {
    if (!STEP_KEYS.has(key)) throw new Error(`${path}: campo desconocido «${key}».`);
  }
  if (!Object.hasOwn(components, step.component)) throw new Error(`${path}: componente desconocido.`);
  if (step.anchor !== undefined && !ANCHORS.includes(step.anchor)) throw new Error(`${path}: anclaje desconocido.`);
  if (step.palette !== undefined) checkPalette(step.palette, path);
  if (step.count !== undefined) checkRange(step.count, 1, 64, `${path}.count`);
  if (step.size !== undefined) checkRange(step.size, 0.02, 3, `${path}.size`);
  if (step.delay !== undefined) checkRange(step.delay, 0, 1, `${path}.delay`);
}

export function validateEffect(effect) {
  if (!isObject(effect)) throw new Error('El efecto debe ser un objeto.');
  if (typeof effect.id !== 'string' || !/^[A-Za-z0-9_:-]{1,64}$/.test(effect.id)) {
    throw new Error('El efecto necesita un identificador estable.');
  }
  for (const key of Object.keys(effect)) {
    if (!EFFECT_KEYS.has(key)) throw new Error(`${effect.id}: campo desconocido «${key}».`);
  }
  if (!COVERAGE.includes(effect.coverage)) throw new Error(`${effect.id}: cobertura no válida.`);
  checkPalette(effect.palette, effect.id);
  if (effect.body !== undefined && !BODY_INTENTS.includes(effect.body)) {
    throw new Error(`${effect.id}: animación corporal no válida.`);
  }
  if (effect.note !== undefined && (typeof effect.note !== 'string' || effect.note.length > 240)) {
    throw new Error(`${effect.id}: nota no válida.`);
  }
  for (const phase of ['cast', 'impact']) {
    const steps = effect[phase] ?? [];
    if (!Array.isArray(steps) || steps.length > MAX_STEPS) throw new Error(`${effect.id}.${phase}: lista no válida.`);
    steps.forEach((step, index) => checkStep(step, `${effect.id}.${phase}[${index}]`));
  }
  if (effect.travel !== undefined) checkStep(effect.travel, `${effect.id}.travel`);
  if (effect.coverage !== 'pending' && !effect.cast?.length && !effect.travel && !effect.impact?.length) {
    throw new Error(`${effect.id}: no define ningún efecto.`);
  }
  return effect;
}
