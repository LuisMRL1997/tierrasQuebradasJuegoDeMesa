import { SERPENT_DAGGER_ID, WEAPON_EFFECTS } from '../data/weapons.mjs';
import { COMBAT_COOLDOWN, turns } from './timing.mjs';

export function equipmentEffects({ weapon, relics, talent }) {
  const effects = [];
  const add = (id, trigger, cooldown, activate) => effects.push({ id, trigger, cooldown, activate });
  if (talent === 'baScavenge' || talent === 'enCollector') {
    add('turnKnife', 'onInterval', turns(1), ({ inventory, inCombat }) => {
      if (!inCombat) return false;
      inventory.knife++;
      return true;
    });
  }
  const { kind, power } = WEAPON_EFFECTS[weapon] ?? {};
  if (kind === 'axe') add(kind, 'onHit', turns(2), c => c.wear(power));
  if (kind === 'hammer') add(kind, 'onHit', turns(2), ({ target }) => {
    if (!target.hp) return false;
    target.dazed = Math.max(target.dazed ?? 0, power);
    return true;
  });
  if (kind === 'drain') add(kind, 'onHit', turns(2), c => c.drain(power));
  if (kind === 'bleed') add(kind, 'onHit', 0, c => c.bleed(power));
  if (kind === 'crit' || weapon === SERPENT_DAGGER_ID) {
    add('weaponCrit', 'onCritProgress', turns(2), c => c.advanceCrit(power ?? 1));
  }
  if (weapon === SERPENT_DAGGER_ID) add('serpentDagger', 'onSkillUse', turns(5), c => c.summon('serpent'));
  if (relics.includes('ratPrinceCrown')) {
    add('ratPrinceCrown', 'onCombatStart', COMBAT_COOLDOWN, c => c.summon('rat'));
  }
  if (relics.includes('crocodileJaw')) {
    add('crocodileJaw', 'onHit', COMBAT_COOLDOWN, ({ target, damage, time }) => {
      if (!damage || !target.hp) return false;
      target.rooted = Math.max(target.rooted ?? 0, time + turns(1));
      return true;
    });
  }
  if (relics.includes('heart')) {
    add('stagnant', 'onHealthThreshold', COMBAT_COOLDOWN, ({ target, previous }) => {
      if (previous < target.maxHp / 2 || target.hp >= target.maxHp / 2 || target.fv >= target.maxFv) return false;
      target.fv = Math.min(target.maxFv, target.fv + 2);
      return true;
    });
  }
  return effects;
}
