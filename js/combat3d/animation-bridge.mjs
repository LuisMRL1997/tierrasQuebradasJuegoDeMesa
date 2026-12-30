import { getAnimation, resolveIntent } from '../animations3d/catalog.mjs';
import '../monsters3d/clips.mjs';

function attackIntent(event, source) {
  if (event.skillId?.startsWith('throw')) return 'attack_ranged';
  if (event.action === 'Ataque mágico') return 'cast';
  if (event.skillId === 'hit' || event.action === 'Ataque básico' || event.side === 'Familiar') {
    return source.ranged ? 'attack_ranged' : 'attack_melee';
  }
  return 'cast';
}

function animation(unit, intent) {
  const clip = resolveIntent(unit.anatomy, intent, unit)
    ?? (['cast', 'attack_ranged'].includes(intent) ? resolveIntent(unit.anatomy, 'attack_melee', unit) : null);
  return clip;
}

export const idleClip = unit => animation(unit, 'idle');

export function playbackCues(event, units) {
  const source = units.get(event.sourceId);
  const target = units.get(event.targetId);
  const cues = [];
  const destination = [event.x, event.y];
  if (event.moved && target && [event.fromX, event.fromY, ...destination].every(Number.isFinite)) {
    cues.push({ id: target.id, intent: 'move', clip: animation(target, 'move'),
      from: [event.fromX, event.fromY], to: destination });
  }
  if (event.from !== undefined && !event.moved && source && source.id !== target?.id
    && event.to <= event.from && (event.skillId || event.side !== 'Aliado'
      || event.action === 'Ataque básico' || event.action === 'Ataque mágico')) {
    const intent = attackIntent(event, source);
    cues.push({ id: source.id, intent, clip: animation(source, intent), face: destination });
  } else if (event.to > event.from && source && event.skillId) {
    cues.push({ id: source.id, intent: 'cast', clip: animation(source, 'cast'), face: destination });
  }
  if (target && event.to < event.from) {
    const intent = event.to <= 0 ? 'death' : 'hit';
    cues.push({ id: target.id, intent, clip: animation(target, intent), hp: event.to });
  } else if (target && event.to > event.from) {
    cues.push({ id: target.id, intent: 'heal', hp: event.to });
  }
  return cues;
}

export function finishCue(unit) {
  const cue = unit.cue;
  if (!cue) return;
  if (cue.to) unit.root.position.set(cue.to[0], 0, cue.to[1]);
  if (cue.hp !== undefined) unit.setHealth(cue.hp);
  unit.root.visible = cue.intent !== 'death';
  unit.label.hidden = !unit.root.visible;
  unit.model.rotation.x = 0;
  unit.cue = null;
  const idle = idleClip(unit.data);
  if (idle && unit.root.visible) unit.controller.play(idle);
}

export function startCue(unit, cue) {
  const origin = cue.from ?? [unit.root.position.x, unit.root.position.z];
  const facing = cue.to ?? cue.face;
  if (facing?.every(Number.isFinite) && (facing[0] !== origin[0] || facing[1] !== origin[1])) {
    unit.root.rotation.y = Math.atan2(facing[0] - origin[0], facing[1] - origin[1]);
  }
  if (cue.from) unit.root.position.set(cue.from[0], 0, cue.from[1]);
  unit.cue = cue;
  unit.elapsed = 0;
  if (cue.clip && unit.controller) {
    unit.controller.play(cue.clip, { loop: false, speed: getAnimation(cue.clip).duration / 0.85, crossFade: 0.08 });
  }
}

export function updateCue(unit, dt) {
  unit.controller?.update(dt);
  const cue = unit.cue;
  if (!cue) return;
  unit.elapsed = Math.min(1, unit.elapsed + dt / 0.85);
  const ratio = unit.elapsed * unit.elapsed * (3 - 2 * unit.elapsed);
  if (cue.to) {
    const [x, y] = cue.from.map((start, axis) => start + (cue.to[axis] - start) * ratio);
    unit.root.position.set(x, 0, y);
  }
  if (cue.hp !== undefined && ratio >= 0.45) unit.setHealth(cue.hp);
  if (!cue.clip && ['hit', 'death', 'cast', 'attack_melee', 'attack_ranged'].includes(cue.intent)) {
    unit.model.rotation.x = Math.sin(ratio * Math.PI) * (cue.intent === 'hit' ? -0.35 : 0.35);
  }
}
