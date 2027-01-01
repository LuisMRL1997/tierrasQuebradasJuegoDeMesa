// Une efectos, figuras y anclajes en una escena ya existente, sin renderizador propio.
import * as THREE from 'three';
import { resolveAnchor } from '../animations3d/anchors.mjs';
import { components } from './components.mjs';
import { FIELD_STYLES } from './fields.mjs';
import { createPrimitiveFactory } from './primitives.mjs';
import { createVfxRuntime } from './runtime.mjs';
import { STATE_INTENSITY, UNIT_STATES } from './states.mjs';
import { instanceFor, planEffect } from './timeline.mjs';

const HEIGHTS = { head: 0.95, chest: 0.55, ground: 0.04, origin: 0.04 };

// getUnit(id) → { root, model, data: { anatomy, grip } }
export function createVfxStage({ scene, getUnit, quality, reduced }) {
  const offset = new THREE.Vector3();

  function locate(reference, target) {
    if (reference.point) {
      target.set(...reference.point);
      return true;
    }
    const unit = getUnit(reference.unit);
    if (!unit) return false;
    const { anchor } = reference;
    if (anchor !== 'ground' && anchor !== 'origin' && unit.model) {
      const found = resolveAnchor(anchor, {
        anatomy: unit.data.anatomy ?? 'humanoid', grip: unit.data.grip, root: unit.model
      });
      if (found) {
        found.node.updateWorldMatrix(true, false);
        target.copy(found.node.localToWorld(offset.set(...found.offset)));
        return true;
      }
    }
    target.copy(unit.root.position);
    target.y += HEIGHTS[anchor] ?? HEIGHTS.chest;
    return true;
  }

  const factory = createPrimitiveFactory({ scene, locate });
  const runtime = createVfxRuntime({ factory, quality, reduced });

  function persistentEntry(key, signature, componentName, palette, reference) {
    const instance = {
      ...instanceFor({ component: componentName }, { palette }, { start: 0, duration: 1, from: reference, to: reference }),
      persistent: true
    };
    return { key, signature, instance };
  }

  return {
    play(effect, { source, targets = [], still = false, onHit, rift }) {
      const instances = planEffect(effect, {
        source, onHit, rift, targets: targets.map(target => (typeof target === 'string' ? { unit: target } : target))
      });
      const impacts = instances.filter(instance => instance.start > 0);
      runtime.play(still && impacts.length ? impacts : instances, { still });
      return instances;
    },
    // units: [{ id, states }], fields: resultado de boardFields().
    setPersistent({ units = [], fields = [] }) {
      const entries = [];
      for (const { id, states } of units) {
        for (const { id: stateId, level } of states) {
          const style = UNIT_STATES.find(entry => entry.id === stateId);
          const entry = persistentEntry(`state:${id}:${stateId}`, String(level), style.component, style.palette,
            { unit: id, anchor: style.anchor });
          const base = components[style.component].params;
          if (Object.hasOwn(STATE_INTENSITY, stateId) && style.component !== 'aura') {
            entry.instance.params.count = level;
            entry.instance.params.pulses = Math.min(3, level);
          } else if (base.count) {
            entry.instance.params.count = Math.min(base.count, 6);
          }
          entries.push(entry);
        }
      }
      for (const field of fields) {
        const style = FIELD_STYLES[field.kind];
        const signature = JSON.stringify([field.center, field.tiles.length]);
        const center = { point: [field.center[0], 0.3, field.center[1]] };
        entries.push(persistentEntry(field.key, signature, style.component, style.palette, center));
        for (const [x, y] of field.tiles) {
          entries.push(persistentEntry(`${field.key}:${x},${y}`, signature, 'casillas', style.palette,
            { point: [x, 0, y] }));
        }
      }
      runtime.setPersistent(entries);
    },
    update: (dt, elapsed) => runtime.update(dt, elapsed),
    cancel: () => runtime.cancel(),
    configure: options => runtime.configure(options),
    stats: () => runtime.stats(),
    dispose: () => runtime.dispose()
  };
}
