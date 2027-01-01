// Traduce acontecimientos confirmados y el estado del tablero a efectos. Solo observa.
import { createGameEffects } from '../vfx3d/catalog.mjs';
import { planEvent, withEcho } from '../vfx3d/event-plan.mjs';
import { boardFields } from '../vfx3d/fields.mjs';
import { createVfxStage } from '../vfx3d/stage.mjs';
import { unitStates } from '../vfx3d/states.mjs';

export function createCombatVfx({ scene, getUnit, quality, reduced, registry = createGameEffects() }) {
  const stage = createVfxStage({ scene, getUnit, quality, reduced });
  let known = null;
  let casters = new Map();
  const seen = new Set();

  const descriptors = ids => new Map(ids.filter(Boolean).map(id => [id, getUnit(id)?.data]));
  const casterEffect = (effect, sourceId) =>
    withEcho(effect, casters.get(sourceId), registry.ownerOf(effect.id));

  function play(effect, sourceId, targets, still, onHit, rift) {
    stage.play(casterEffect(effect, sourceId), {
      source: getUnit(sourceId) ? sourceId : null, targets: targets.filter(id => getUnit(id)), still, onHit, rift
    });
  }

  return {
    registry,
    event(event, { still = false } = {}) {
      stage.cancel();
      const plan = planEvent(event, descriptors([event.sourceId, event.targetId]), registry, seen);
      if (!plan) return;
      play(plan.effect, plan.sourceId, [plan.targetId ?? plan.sourceId], still, true, plan.rift);
      if (plan.death) play(plan.death, null, [plan.targetId], still, true);
    },
    // Técnicas sin cambio de PS ni de casilla: metadatos de presentación del control usado.
    cast({ sourceId, skillId, aim }, { still = false } = {}) {
      stage.cancel();
      const effect = registry.resolve(skillId, 'generic:cast');
      const target = aim && Number.isInteger(aim.x) ? { point: [aim.x, 0.45, aim.y] } : sourceId;
      stage.play(casterEffect(effect, sourceId), { source: getUnit(sourceId) ? sourceId : null,
        targets: [typeof target === 'string' ? { unit: target } : target], still });
    },
    // Tras cada sincronización: estados, zonas y figuras que aparecen, cambian o se van.
    sync(state, figures) {
      stage.update(0);
      const units = [...state.party, ...state.enemies, ...state.fam];
      casters = new Map(units.map(unit => [unit.id, unit.cls]));
      seen.clear();
      const current = new Map(figures.map(figure =>
        [figure.id, { kind: `${figure.kind}:${figure.config?.species ?? ''}`, x: figure.x, y: figure.y }]));
      if (known?.stage === state.stage) {
        for (const [id, figure] of current) {
          const before = known.figures.get(id);
          if (!before) play(registry.get('generic:summon'), null, [id], reduced);
          else if (before.kind !== figure.kind) play(registry.get('generic:transform'), null, [id], reduced);
        }
        for (const [id, figure] of known.figures) {
          const alive = units.some(unit => unit.id === id && unit.hp > 0);
          if (!current.has(id) && !alive) {
            stage.play(registry.get('generic:vanish'), {
              targets: [{ point: [figure.x, 0.45, figure.y] }], still: reduced
            });
          }
        }
      }
      known = { stage: state.stage, figures: current };
      stage.setPersistent({
        units: units.filter(unit => current.has(unit.id)).map(unit => ({ id: unit.id, states: unitStates(unit) })),
        fields: boardFields(state)
      });
    },
    update: (dt, elapsed) => stage.update(dt, elapsed),
    cancel: () => stage.cancel(),
    configure: options => stage.configure(options),
    stats: () => stage.stats(),
    dispose: () => stage.dispose()
  };
}
