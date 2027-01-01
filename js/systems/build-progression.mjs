// Une los metadatos con la sesión: requisitos de creación, recomendaciones y repertorio.
import { BUILD_CATEGORIES } from '../data/progression-categories.mjs';
import { createBuildRecommendations } from './build-recommendations.mjs';
import { createBuildArchetypes } from './build-archetypes.mjs';
import { SKILL_PREREQUISITES } from './character-learning.mjs';
import { previousTalentRank } from './character-talents.mjs';
import { createCreationRequirements, needsInitialSkill, initialSkillLabel } from './creation-requirements.mjs';

export function createBuildProgression({ rules, skills, talents, classSkills, classTalents, remaining,
  hasLearned, initialTalent, canWeapon, skillPool, rank, wisdomFree, attribute, weaponFamily,
  weaponHands, relicKeys, maxRank, requiredSkillLevel, isUlt }) {
  const nameOf = (kind, key) => (kind === 'skill' ? skills : talents)[key]?.[0] ?? key;
  const requirements = createCreationRequirements({
    rules, remaining, hasLearned, initialTalent, canWeapon, classSkills, rank, wisdomFree,
    skillName: key => nameOf('skill', key)
  });
  const recommendations = createBuildRecommendations({
    rules, rank, attribute, weaponFamily, weaponHands, relicKeys, maxRank, nameOf,
    requiredLevel: (kind, key, next) => (kind === 'skill' && requiredSkillLevel
      ? requiredSkillLevel(key, next) : rules.requiredLevel(kind, key, next)),
    initialRequirement: (player, kind, key) => kind==='skill' && needsInitialSkill(player,key,classSkills(player),rank,rules)
      && initialSkillLabel(classSkills(player),rules),
    prerequisite: (kind, key) => {
      if (kind === 'skill') return SKILL_PREREQUISITES[key];
      const previous = previousTalentRank(key);
      return talents[previous] ? previous : undefined;
    },
    // Solo se puede llevar una habilidad definitiva.
    conflict: (player, kind, key) => {
      if (kind !== 'skill' || !isUlt?.(key)) return undefined;
      const owned = skillPool(player).find(other => other !== key && isUlt(other) && rank(player, other) > 0);
      return owned && nameOf('skill', owned);
    }
  });

  // Todo lo que la clase puede llegar a ofrecer, esté o no desbloqueado.
  const repertoire = player => ({
    skill: [...new Set([...classSkills(player), ...skillPool(player)])].filter(key => skills[key]),
    talent: classTalents(player).filter(key => talents[key])
  });

  const archetypes = createBuildArchetypes({
    rank, talents, maxRank, repertoire, skillPool, evaluate: recommendations.evaluate
  });

  // Una clave con varias categorías aparece en cada una de ellas.
  const byCategory = (kind, keys) => Object.keys(BUILD_CATEGORIES)
    .map(category => [category, keys.filter(key => rules.categories(kind, key).includes(category))])
    .filter(([, members]) => members.length);

  return Object.freeze({
    creationIssues: requirements.issues,
    creationWarnings: requirements.warnings,
    evaluate: recommendations.evaluate,
    sort: recommendations.sort,
    categories: rules.categories,
    levelMet: rules.levelMet,
    byCategory,
    repertoire,
    archetypeProfiles: archetypes.profiles,
    archetypeAdvice: archetypes.suggestions,
    nameOf,
    maxRank
  });
}
