// Decide qué efecto representa cada acontecimiento confirmado. No inventa impactos.
import { riftRoute } from './displacement.mjs';
const BLUNT = /martillo|maza|hammer|mace|porra|mayal/i;
const SPEAR = /pica|lanza|spear|pike|estoque/i;
const BLADE = /machete|espada|hacha|daga|cuchill|sable|hoz|sword|axe|dagger|blade/i;
const equipmentEffects = new Map([
  ['espadon', 'heavy-blade'], ['hacha_mano', 'blade'], ['hacha_guerra', 'heavy-blade'],
  ['martillo_mano', 'blunt'], ['martillo_guerra', 'blunt'], ['hoz', 'blade'], ['guadana', 'heavy-blade'],
  ['cuchillo_carnicero', 'blade'], ['cuchilla_verdugo', 'heavy-blade'], ['daga', 'spear'],
  ['katana', 'blade'], ['lanza', 'spear'], ['varita_magica', 'magic'],
  ['cuchilla_demolicion', 'heavy-blade'], ['daga_serpiente', 'spear'],
]);

export function fallbackFor(unit) {
  if (!unit) return 'generic:damage';
  if (unit.kind === 'creature') {
    return ['quadruped', 'dragon'].includes(unit.anatomy) ? 'creature:claw' : 'creature:bite';
  }
  if (unit.kind === 'monster' && unit.anatomy !== 'humanoid') {
    return unit.ranged ? 'creature:shot' : 'creature:bite';
  }
  const weapon = String(unit.config?.weapon ?? unit.config?.character?.weapon ?? '');
  if (equipmentEffects.has(weapon)) return `weapon:${equipmentEffects.get(weapon)}`;
  if (unit.grip === 'bow') return 'weapon:bow';
  if (unit.grip === 'pistol' || unit.grip === 'rifle') return 'weapon:gun';
  if (unit.grip === 'staff' || unit.grip === 'focus') return unit.ranged ? 'weapon:magic' : 'weapon:blunt';
  if (unit.ranged) return 'weapon:magic';
  if (BLUNT.test(weapon)) return 'weapon:blunt';
  if (SPEAR.test(weapon)) return 'weapon:spear';
  return BLADE.test(weapon) ? 'weapon:blade' : 'weapon:unarmed';
}

// Devuelve { effect, sourceId, targetId, cast } o null cuando no hay nada que representar.
export function planEvent(event, units, registry, seen = new Set()) {
  const source = units.get(event.sourceId);
  const target = units.get(event.targetId);
  const known = event.skillId ? registry.get(event.skillId) : null;
  const plain = !known || ['hit', 'move'].includes(event.skillId);
  const result = (id, targetId = event.targetId) => ({
    effect: registry.resolve(id), sourceId: event.sourceId, targetId
  });
  if (!target && event.from === undefined) return null;
  const rift = riftRoute(event);
  if (rift && known) {
    const planned = { ...result(event.skillId), rift };
    return event.to <= 0 && event.from > 0 ? { ...planned, death: registry.get('generic:death') } : planned;
  }
  if (event.moved && !(event.to < event.from)) {
    if (known && event.skillId !== 'move') return result(event.skillId);
    // Un «Mover» puede superar las 4 casillas (Estampida y otras bonificaciones) y sigue siendo caminar.
    const jumped = event.skillId !== 'move' && Math.max(Math.abs(event.x - event.fromX), Math.abs(event.y - event.fromY)) > 4;
    return result(jumped ? 'generic:teleport' : 'move');
  }
  const lethal = event.to <= 0 && event.from > 0;
  const hostile = event.sourceId !== event.targetId;
  let planned = null;
  if (event.to < event.from) {
    const fallback = source && hostile ? fallbackFor(source) : 'generic:damage';
    planned = result(plain ? fallback : event.skillId);
  } else if (event.to > event.from) {
    planned = result(known ? event.skillId : 'generic:heal');
  } else if (event.from !== undefined && hostile) {
    planned = result(known ? event.skillId : 'generic:block');
  }
  if (!planned) return null;
  // La preparación se muestra una vez aunque la técnica alcance a varios objetivos.
  const castKey = `${event.sourceId}:${event.skillId}`;
  if (event.skillId && seen.has(castKey)) planned.effect = { ...planned.effect, cast: [] };
  seen.add(castKey);
  return lethal ? { ...planned, death: registry.get('generic:death') } : planned;
}

// Las técnicas prestadas por el Místico reutilizan el efecto original y añaden su eco.
export function withEcho(effect, casterClass, owner) {
  if (casterClass !== 'mistico' || ['mistico', 'universal', 'fallback'].includes(owner)) return effect;
  return { ...effect, cast: [...(effect.cast ?? []).slice(0, 5), { component: 'eco', anchor: 'chest', palette: 'eco' }] };
}
