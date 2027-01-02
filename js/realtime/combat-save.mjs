const nonnegative = value => Number.isFinite(value) && value >= 0;
const count = value => Number.isSafeInteger(value) && value >= 0;
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const values = (value, valid) => record(value) && Object.values(value).every(valid);
const strings = value => Array.isArray(value) && value.every(id => typeof id === 'string');

export const validInventory = value => values(value, count);

function validStatus(status) {
  return record(status) && Object.entries(status).every(([key, value]) => {
    if (['burn', 'venom', 'bleed', 'renewal', 'repairBot'].includes(key)) {
      return record(value) && typeof value.owner === 'string' && nonnegative(value.power)
        && nonnegative(value.next) && count(value.remaining) && value.remaining > 0
        && Number.isFinite(value.interval) && value.interval > 0;
    }
    return key === 'tauntedBy' ? typeof value === 'string'
      : ['rooted', 'stunned', 'silenced', 'disarmed', 'slowed', 'dazed', 'tauntUntil'].includes(key) && nonnegative(value);
  });
}

function validEnemy({ x, z, hp, maxHp, durability, ready, nextSummon, cooldowns, ...status }) {
  return Number.isFinite(x) && Number.isFinite(z) && (hp === undefined || nonnegative(hp)) && count(durability)
    && (maxHp === undefined || (Number.isFinite(maxHp) && maxHp > 0))
    && (cooldowns === undefined || values(cooldowns, nonnegative))
    && nonnegative(ready) && (nextSummon === undefined || nonnegative(nextSummon)) && validStatus(status);
}

function validClass(value) {
  if (!record(value) || !count(value.charges) || !values(value.boosts, boost =>
    values(boost, nonnegative) && nonnegative(boost.until))) return false;
  const validCopy = copy => record(copy) && ['arc', 'beam', 'projectile'].includes(copy.type)
    && nonnegative(copy.range) && nonnegative(copy.bonus)
    && ['angle', 'speed'].every(key => copy[key] === undefined || nonnegative(copy[key]));
  return (value.imprint === undefined || validCopy(value.imprint))
    && (value.link === undefined || (validCopy(value.link) && nonnegative(value.link.until)));
}

export function validCombat(value) {
  return record(value) && ['time', 'masteryReady', 'arcaneReady', 'blockReady', 'stamina', 'meter'].every(key => nonnegative(value[key]))
    && (value.combatUntil === undefined || nonnegative(value.combatUntil))
    && (value.grenades === undefined || (Array.isArray(value.grenades) && value.grenades.every(item =>
      record(item) && ['x', 'y', 'z'].every(key => Number.isFinite(item[key]))
      && ['due', 'radius', 'damage'].every(key => nonnegative(item[key])))))
    && Array.isArray(value.savedAt) && value.savedAt.every(nonnegative) && values(value.cooldowns, nonnegative)
    && validClass(value.classCombat) && values(value.effects, nonnegative) && strings(value.engaged)
    && validStatus(value.heroStatus) && values(value.enemies, enemy => record(enemy) && validEnemy(enemy));
}
