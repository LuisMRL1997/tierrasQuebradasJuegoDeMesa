// Composición de los servicios de resolución y mantenimiento. No importa la interfaz.
import * as combatHealing from './combat-healing.mjs';
import * as combatDamage from './combat-damage.mjs';
import * as combatPeriodic from './combat-periodic.mjs';
import * as combatStatus from './combat-status.mjs';
import * as combatDispel from './combat-dispel.mjs';
import * as enemyAI from './enemy-ai.mjs';

export function createCombatSupportSystems(contexts, {
  alive, getStats, normMax, talRank, activeHerbal, log, echoRank, addRenew, addRejuv, distance,
  presenceHit, ARM, adapted, protect26, earthBearReduction, guard44, current, hasOffShield,
  offhandItem, evShieldAbsorb, shareDamage, reprisal, evPreserve, earthLastStand, releaseBrokenResonance,
  restore, lastFlower, enforceHerbalLinks, radiationDeath, wildArmorInit, wildDeath, normRank, distDeath, evOwner,
  evRank, evMap, acR, acRecover, earnIra, reactiveIra, combatRank, secondWind, syncPartyAura, immune31,
  explode38, rank, normEnemy, channel40, normalThrow, near62, venom63, owner63, guard63, foes62,
  trait62, normEnemyDamage, attack57, enemyMove, recover61, damage, woundTick, evTick, evMastery, fireRank,
  fireSplash, wildRank, battleReward, earthRank, airEnemyTick, burn44, tick40, rendTick, radEnd,
  conjurerBurnEnd, wildEndEffects, distProgress, evEndEffects, tick63, wear62, mine62, distCount,
  distOwner, distRank, distClamp, S, isUlt, close62, once62, THROW_ITEMS, THROW_SKILLS, free,
  reachable, enemyRange, enemyBudget33, enemyTravel, herbalCell61, wounded61, party62, child63,
  chooseEnemyTarget, challenged, evImmobile, evAnchor, anchored38, distBoss, remove38, spent57,
  calmValue, enemyAirWeak, fearCut, normEnemyCast, normInitEnemy, normTrigger, hit62, impact61,
  pullVines, name61, step62, crystal62, burn63, spawn63, bonus35, aura57, interceptAttack,
  territoryIntercept, preparedCounter, earthRetaliate, wildSpinesAttack, evOffense,
  setAttackShieldOwner, start57, clawEnd, evPossessedTurn, furyTurn, device62, onCombatActor,
  onCombatLabel
}) {
  const combatHealingSystem = combatHealing.createCombatHealing(contexts.enemyAI,{
   alive,getStats,normMax,talRank,activeHerbal,log,echoRank,
   addRenew,addRejuv,distance,presenceHit
  });
  const combatDamageSystem = combatDamage.createCombatDamage(contexts.damage,{
   ARM,log,adapted,getStats,protect26,earthBearReduction,guard44,current,
   hasOffShield,offhandItem,evShieldAbsorb,shareDamage,reprisal,evPreserve,
   earthLastStand,releaseBrokenResonance,alive,restore,lastFlower,enforceHerbalLinks,radiationDeath,
   wildArmorInit,wildDeath,normMax,normRank,distDeath,evOwner,evRank,distance,
   evMap,acR,acRecover,echoRank,earnIra,reactiveIra,combatRank,secondWind,syncPartyAura,
   immune31,explode38,rank,normEnemy,channel40,
   normalThrow,near62,venom63,owner63,guard63,foes62,trait62,
   normEnemyDamage,attack57,enemyMove,recover61,damage
  });

  const combatPeriodicSystem = combatPeriodic.createCombatPeriodic(contexts.periodic,{alive,damage,log,woundTick,evTick,fireRank,fireSplash,
   wildRank,evOwner,evRank,distance,battleReward,evMastery});

  const combatStatusSystem = combatStatus.createCombatStatus(contexts.enemyAI,{
   alive,damage,restore,log,talRank,earthRank,evRank,trait62,
   distance,evTick,airEnemyTick,burn44,tick40,rendTick,radEnd,
   conjurerBurnEnd,wildEndEffects,distProgress,evEndEffects,tick63,wear62,mine62
  });

  const combatDispelSystem = combatDispel.createCombatDispel({
   normEnemy,normRank,getStats,distCount,distOwner,distRank,distClamp,log
  });

  const enemyAISystem = enemyAI.createEnemyAI(contexts.combat,{
   abilities:S,
   isUlt,
   meleeOnly:close62,
   oncePerCombat:once62,
   throwItems:THROW_ITEMS,
   throwSkills:THROW_SKILLS,
   alive,distance,free,reachable,
   enemyMove,enemyRange,enemyBudget33,enemyTravel,
   herbalCell61,wounded61,foes62,party62,near62,
   owner63,child63,trait62,getStats,chooseEnemyTarget,
   challenged,evImmobile,evAnchor,anchored38,
   immune31,distCount,distBoss,
   remove38,normMax,spent57,calmValue,
   enemyAirWeak,fearCut,
   damage,normEnemyDamage,normEnemyCast,
   normInitEnemy,normTrigger,attack57,
   hit62,impact61,recover61,pullVines,name61,
   step62,wear62,crystal62,
   burn63,venom63,spawn63,bonus35,aura57,
   interceptAttack,territoryIntercept,preparedCounter,
   earthRetaliate,wildSpinesAttack,evOffense,
   setAttackShieldOwner,
   airEnemyTick,start57,clawEnd,evPossessedTurn,
   furyTurn,device62,log,
   onCombatActor,
   onCombatLabel
  });
  return {combatHealingSystem,combatDamageSystem,combatPeriodicSystem,combatStatusSystem,
    combatDispelSystem,enemyAISystem};
}
