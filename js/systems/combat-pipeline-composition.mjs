// Las tuberías comparten el contexto vivo y se construyen una sola vez por sesión.
import {createRelicCombat} from './relic-combat.mjs';
import {createSkillTextPipeline} from './skill-text-pipeline.mjs';
import {createCombatQueryPipeline} from './combat-query-pipeline.mjs';
import {createActionPipeline} from './combat-action-pipeline.mjs';

export function createCombatPipelines(context, classSystems, relicOptions, baseActions) {
  const relicCombat = createRelicCombat(context, relicOptions);
  const skillTextPipeline = createSkillTextPipeline(context, classSystems);
  const queryPipeline = createCombatQueryPipeline(context, classSystems, relicCombat);
  const actionPipeline = createActionPipeline(context, classSystems, relicCombat, baseActions);
  return {relicCombat, skillTextPipeline, queryPipeline, actionPipeline};
}
