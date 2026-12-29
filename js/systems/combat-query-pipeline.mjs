import {createCommonQueryLayers} from './combat-query-layers.mjs';

// Compose from base to outermost layer once per session, in historical order.
export function createCombatQueryPipeline(context, systems, relicCombat) {
  const {
    waterBaryon, earthBaryon, masteryArcane, familiarsBaryon, echoBorrowing,
    echoMastery, controlArcane, echoImitation, spectralEther, techniquesEther,
    rulesArcane, starsArcane, barbarianCombatTalents, barbarianMastery,
    ritesEther, enchanterDevices, enchanterGear, distortionBaryon, frostBaryon
  } = systems;
  const common = createCommonQueryLayers(context);
  const previous = {};
  const capture = (name, handler) => delegate => {
    previous[name] = delegate;
    return handler;
  };
  const compose = (base, layers) => layers.reduce((delegate, layer) => layer(delegate), base);

  return {
    availableSkills: compose(common.availableSkills, [
      familiarsBaryon.stormAvailLayer,
      echoBorrowing.availableSkillsLayer,
      echoMastery.starBookLayer,
      relicCombat.availableSkillsLayer
    ]),
    abilityRange: compose(common.abilityRange, [
      waterBaryon.waterRangeLayer,
      earthBaryon.earthRangeLayer,
      common.equipmentRange,
      masteryArcane.rangeLayer,
      relicCombat.abilityRangeLayer
    ]),
    reachable: compose(common.reachable, [
      spectralEther.evReachLayer,
      controlArcane.reachableLayer,
      capture('reach38', enchanterGear.reachableWithHarpoon)
    ]),
    chooseEnemyTarget: compose(common.chooseEnemyTarget, [
      familiarsBaryon.stormTargetLayer,
      controlArcane.chooseEnemyLayer,
      echoImitation.enemyTargetLayer,
      common.spectralTarget
    ]),
    pendingReserved: compose(common.pendingReserved, [
      techniquesEther.evPendingLayer,
      rulesArcane.pendingLayer,
      starsArcane.pendingLayer,
      common.leadershipReserved,
      echoMastery.pendingLayer,
      common.spectralReserved,
      capture('aimPending23', barbarianCombatTalents.reserveBounce),
      capture('oldPending25', barbarianMastery.reserveSpin),
      capture('pending31', ritesEther.pendingReservedLayer),
      capture('pending32', enchanterDevices.reserveDevices)
    ]),
    enemyMove: compose(common.enemyMove, [
      distortionBaryon.distEnemyMoveLayer,
      spectralEther.evMoveEnemyLayer,
      controlArcane.enemyMoveLayer,
      common.travelMove,
      frostBaryon.frostMoveLayer
    ]),
    enemyRange: compose(common.enemyRange, [controlArcane.enemyRangeLayer]),
    rangePreview: common.rangePreview,
    zoneReach31: common.zoneReach31,
    routes38: common.routes38,
    previous
  };
}
