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

// Umbrales compartidos por aprendizaje, combate y presentación.
export const ULTIMATE_LEVEL = 20;
export const BARYON_SPECIALIZATION_LEVELS = Object.freeze([1, 6, 11]);
export const TEMPEST_LEVEL = 16;
