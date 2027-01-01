// Convierte un efecto en instancias temporizadas, sincronizadas con la animación corporal.
import { components } from './components.mjs';
import { palettes } from './palettes.mjs';
import { textureForPalette } from './texture-art.mjs';

export const STEP_SECONDS = 0.85;
// Coincide con el instante en que el tablero actualiza los PS.
export const IMPACT_AT = STEP_SECONDS * 0.45;

export const resolvePalette = value => (typeof value === 'string' ? palettes[value] : value);

export function instanceFor(step, effect, { start, duration, from, to }) {
  const component = components[step.component];
  const params = { ...component.params };
  for (const key of ['count', 'size']) {
    if (step[key] !== undefined) params[key] = step[key];
  }
  return {
    component: step.component,
    primitive: component.primitive,
    params,
    texture: textureForPalette(step.palette ?? effect.palette),
    colors: resolvePalette(step.palette ?? effect.palette),
    start: start + (step.delay ?? 0) * STEP_SECONDS,
    duration: duration * (params.duration ?? 1),
    from,
    to
  };
}

// onHit: el impacto acompaña a un cambio de PS, aunque no haya preparación ni proyectil.
export function planEffect(effect, { source, targets = [], onHit = Boolean(source), rift }) {
  const instances = [];
  if (rift) {
    for (const [steps, position, start, duration] of [
      [effect.cast, rift.from, 0, IMPACT_AT + 0.035],
      [effect.impact, rift.to, IMPACT_AT, 0.46]
    ]) {
      for (const step of steps ?? []) {
        const at = { point: [position[0], step.anchor === 'ground' ? 0.05 : 0.55, position[1]] };
        instances.push(instanceFor(step, effect, { start, duration, from: at, to: at }));
      }
    }
    return instances;
  }
  const receivers = targets.length ? targets : [null];
  const impactStart = onHit || effect.travel || effect.cast?.length ? IMPACT_AT : 0.08;
  if (source) {
    for (const step of effect.cast ?? []) {
      const at = { unit: source, anchor: step.anchor ?? 'hand_r' };
      instances.push(instanceFor(step, effect, { start: 0, duration: IMPACT_AT + 0.2, from: at, to: at }));
    }
  }
  for (const target of receivers) {
    if (!target) continue;
    if (effect.travel && source) {
      instances.push(instanceFor(effect.travel, effect, {
        start: IMPACT_AT * 0.45,
        duration: IMPACT_AT * 0.55,
        from: { unit: source, anchor: effect.travel.anchor ?? 'hand_r' },
        to: { ...target, anchor: 'chest' }
      }));
    }
    for (const step of effect.impact ?? []) {
      const at = { ...target, anchor: step.anchor ?? 'chest' };
      const from = source ? { unit: source, anchor: 'chest' } : at;
      instances.push(instanceFor(step, effect, { start: impactStart, duration: 0.55, from, to: at }));
    }
  }
  return instances;
}
