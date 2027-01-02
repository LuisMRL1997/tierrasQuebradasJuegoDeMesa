import { TURN_SECONDS } from './timing.mjs';

export const stunned = (unit, time) => unit.stunned > time;
export const canMove = (unit, time) => !stunned(unit, time) && !(unit.rooted > time);
export const canAct = (unit, time, { magic, weapon }) => !stunned(unit, time)
  && !(magic && unit.silenced > time) && !(weapon && unit.disarmed > time);
export const speedMultiplier = (unit, time) => unit.slowed > time ? 0.5 : 1;
export const preferTarget = (unit, candidates, time) =>
  unit.tauntUntil > time && candidates.find(target => target.id === unit.tauntedBy);

export function applyImpactStatus(unit, owner, skill, time) {
  if (!unit.hp) return;
  for (const [key, duration] of Object.entries({
    rooted: skill.root, stunned: skill.stun, silenced: skill.silence, disarmed: skill.disarm, slowed: skill.slow
  })) {
    if (duration) unit[key] = Math.max(unit[key] ?? 0, time + duration);
  }
  if (skill.daze) unit.dazed = Math.max(unit.dazed ?? 0, skill.daze);
  if (skill.taunt) {
    unit.tauntUntil = time + skill.taunt;
    unit.tauntedBy = owner.id;
  }
  if (skill.burn) periodic(unit, 'burn', owner, skill.burnPower ?? 1, time, skill.burn, skill.burnPower ? TURN_SECONDS : 1);
}

export function periodic(unit, key, owner, power, time, remaining, interval = TURN_SECONDS) {
  const previous = unit[key];
  unit[key] = { owner: owner.id, power: Math.max(power, previous?.power ?? 0),
    next: previous?.next ?? time + interval, remaining, interval };
}

export function tickStatus(unit, time, damage) {
  for (const key of ['burn', 'venom', 'bleed']) tickPeriodic(unit, key, time, damage);
}

export function tickPeriodic(unit, key, time, apply) {
  const effect = unit[key];
  if (!effect || effect.next > time + 1e-7 || !unit.hp) return;
  if (--effect.remaining === 0) delete unit[key];
  else effect.next += effect.interval;
  apply(effect.owner, unit, effect.power);
}
