import { PLAYER_PROGRESSION_RULES } from '../data/player-progression.mjs';

function isPositiveInteger(value) {
  return Number.isInteger(value) && value >= 1;
}

export function getAttributePointsForLevel(level, rules = PLAYER_PROGRESSION_RULES) {
  if (!isPositiveInteger(level)) return 0;
  return level % rules.attributeBonusInterval === 0
    ? rules.attributeBonusPoints
    : rules.attributePointsPerLevel;
}

export function getTalentPointsForLevel(level, rules = PLAYER_PROGRESSION_RULES) {
  if (!isPositiveInteger(level)) return 0;
  return rules.talentPointsPerLevel;
}

export function getLevelRewards(level, rules = PLAYER_PROGRESSION_RULES) {
  const valid = isPositiveInteger(level);
  return {
    level,
    attributePoints: getAttributePointsForLevel(level, rules),
    talentPoints: getTalentPointsForLevel(level, rules),
    grantsTraitChoice: valid && level % rules.traitChoiceInterval === 0
  };
}

export function getAvailableAttributePoints(character) {
  return Number.isInteger(character?.upgrade) && character.upgrade > 0 ? character.upgrade : 0;
}

export function getAvailableTalentPoints(character) {
  return Number.isInteger(character?.tp) && character.tp > 0 ? character.tp : 0;
}

export function getRemainingInitialAttributePoints(
  character,
  initialPoints = PLAYER_PROGRESSION_RULES.initialAttributePoints
) {
  const spent = (character?.attrs || []).reduce((sum, value) => sum + value, 0);
  return initialPoints - spent;
}

export function grantAttributePoints(character, amount) {
  if (!character || !isPositiveInteger(amount)) return getAvailableAttributePoints(character);
  character.upgrade = (character.upgrade || 0) + amount;
  return character.upgrade;
}

export function grantTalentPoints(character, amount) {
  if (!character || !isPositiveInteger(amount)) return getAvailableTalentPoints(character);
  character.tp = (character.tp || 0) + amount;
  return character.tp;
}

// Separa la aplicación de la subida de nivel de la condición que la dispara.
export function levelUp(character, rules = PLAYER_PROGRESSION_RULES) {
  if (!character) return null;
  const currentLevel = isPositiveInteger(character.level) ? character.level : 1;
  const nextLevel = currentLevel + 1;
  const rewards = getLevelRewards(nextLevel, rules);
  character.level = nextLevel;
  grantAttributePoints(character, rewards.attributePoints);
  grantTalentPoints(character, rewards.talentPoints);
  return rewards;
}

export function advancePartyLevel(party, rules = PLAYER_PROGRESSION_RULES) {
  if (!Array.isArray(party)) return [];
  return party.map(character => levelUp(character, rules));
}

export function canAllocateAttribute(character, index) {
  if (!character || !Array.isArray(character.attrs)) return false;
  if (!Number.isInteger(index) || index < 0 || index >= character.attrs.length) return false;
  return getAvailableAttributePoints(character) > 0;
}

export function allocateAttribute(character, index) {
  if (!canAllocateAttribute(character, index)) return false;
  character.attrs[index]++;
  character.upgrade--;
  return true;
}

export function adjustInitialAttribute(
  character,
  index,
  delta,
  initialPoints = PLAYER_PROGRESSION_RULES.initialAttributePoints
) {
  if (!character || !Array.isArray(character.attrs)) return false;
  if (!Number.isInteger(index) || index < 0 || index >= character.attrs.length) return false;
  if (delta === 1 && getRemainingInitialAttributePoints(character, initialPoints) > 0) {
    character.attrs[index]++;
    return true;
  }
  if (delta === -1 && character.attrs[index] > 0) {
    character.attrs[index]--;
    return true;
  }
  return false;
}

export function spendTalentPoint(character, key, canLearn) {
  if (!character || getAvailableTalentPoints(character) <= 0) return false;
  if (typeof canLearn === 'function' && !canLearn(character, key)) return false;
  character.talents ??= [];
  character.talents.push(key);
  character.tp--;
  return true;
}
