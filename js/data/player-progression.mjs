import { POINTS } from './attributes.mjs';

export const PLAYER_PROGRESSION_RULES = Object.freeze({
  initialAttributePoints: POINTS,
  attributePointsPerLevel: 1,
  attributeBonusInterval: 5,
  attributeBonusPoints: 2,
  talentPointsPerLevel: 1,
  traitChoiceInterval: 3,
  legacyDefaultTalentPoints: 1
});
