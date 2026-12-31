import {createCampaignSessionOperations} from '../systems/campaign-session-operations.mjs';
import { createCombatSupportSystems } from '../systems/combat-support-composition.mjs';
import { createCombatPipelines } from '../systems/combat-pipeline-composition.mjs';
import * as characterLearning from '../systems/character-learning.mjs';
import * as characterTalents from '../systems/character-talents.mjs';
import * as characterEquipment from '../systems/character-equipment.mjs';
import {createSessionCombatContext} from './session-combat-context.mjs';
import * as combatClassComposition from '../systems/combat-class-composition.mjs';
import * as enemyUnits from '../systems/enemy-units.mjs';
import * as enemyStrikes from '../systems/enemy-strikes.mjs';
import * as enemyTurnEffects from '../systems/enemy-turn-effects.mjs';
import * as combatOutcome from '../systems/combat-outcome.mjs';
import * as combatEncounter from '../systems/combat-encounter.mjs';
import * as combatActions from '../systems/combat-actions.mjs';
import { createCombatPersonalActions } from '../systems/combat-personal-actions.mjs';
import * as campActions from '../systems/camp-actions.mjs';
import * as characterActions from '../systems/character-actions.mjs';
import * as saveSession from '../systems/save-session.mjs';
import * as saveValidation from '../systems/save-validation.mjs';
import * as saveClassMigrations from '../systems/save-class-migrations.mjs';
import * as saveEquipmentMigrations from '../systems/save-equipment-migrations.mjs';
import * as saveInitialization from '../systems/save-initialization.mjs';
import * as combatStatus from '../systems/combat-status.mjs';
import * as combatPeriodic from '../systems/combat-periodic.mjs';
import * as combatDamage from '../systems/combat-damage.mjs';
import * as combatTurns from '../systems/combat-turns.mjs';
import * as playerProgression from '../systems/player-progression.mjs';
import * as playerAttributes from '../systems/player-attributes.mjs';
import * as playerStats from '../systems/player-stats.mjs';
import { FAMILIARS as specs57, MASTERY_LABELS as labels57, ONCE_PER_COMBAT as once62, MELEE_ONLY as close62 } from '../data/enemy-repertoires.mjs';
import * as enemyGeneration from '../systems/enemy-generation.mjs';
import * as enemyStats from '../systems/enemy-stats.mjs';
import * as relicSystem from '../systems/relics.mjs';
import * as bookSystem from '../systems/books.mjs';
import * as effectSystem from '../systems/relic-effects.mjs';
import * as traitSystem from '../systems/traits.mjs';
import * as rewardSystem from '../systems/rewards.mjs';
import { C, ATTR, S, WEAP, MAPS } from '../data/catalogs.mjs';
import { FIXED_WEAPON_SKILLS } from '../data/abilities.mjs';
import { EV_SKILLS } from '../data/classes/evocador/abilities.mjs';
import { ARC } from '../data/classes/arcanista/abilities.mjs';
import { PLAYER_PROGRESSION_RULES } from '../data/player-progression.mjs';
import { ULT } from '../data/class-catalog.mjs';
import { TAL, TALENT_GROUPS } from '../data/talents.mjs';
import { REL } from '../data/relics.mjs';
import { ITEMS } from '../data/items.mjs';
import { createBasicAttack } from '../systems/combat-basic-attack.mjs';
import { changeCombatPreference } from '../systems/combat-preferences.mjs';
import { THROW_ITEMS, THROW_SKILLS, AMMO_BAGS } from '../data/throwables.mjs';
import { WEAPON_ATTRS } from '../data/weapons.mjs';
import { OFFHAND } from '../data/offhands.mjs';
import { ARM } from '../data/armor.mjs';
import { COSTS_55 } from '../data/equipment-progression.mjs';
import { ENEMY_COLORS as colors50, ENEMY_ARCHETYPES as types50 } from '../data/enemies.mjs';
import * as enemyAI from '../systems/enemy-ai.mjs';
import { CLASS_TALENTS, PROGRESSION_METADATA } from '../data/progression-metadata.mjs';
import { createBuildProgression } from '../systems/build-progression.mjs';
import { createProgressionRules } from '../systems/progression-rules.mjs';
import { createSessionContexts, createSessionState } from '../systems/session-state.mjs';

// Raíz de composición de dominio: la presentación se inyecta al final.
// El puerto mount/render permite usar la misma sesión sin importar js/ui/.
// viewContext y attrLabel solo se conservan para las regresiones de integración.
export function createGameSession(platform, createPresentation) {
// El estado de una sesión pertenece a esta instancia.
let render=(...args)=>presentation.render(...args);

const sessionState=createSessionState({},platform);
const sessionContexts=createSessionContexts(sessionState);
const progressionRules=createProgressionRules(platform.progressionMetadata??PROGRESSION_METADATA);
const {
 remaining,relicCap,hasRelic,allocate,allocateUpgradePoint,start,traitAttribute,
 relicRecord,relicDefinition,equippedRelicDefs,traitCounts,addRelic,initState,
 addBook,bookResult,progressionClamp,relicRemovalBlock,equipRelic,unequipRelic,
 awardCombatReward,updateTraitChoices
}=createCampaignSessionOperations(sessionState,platform,()=>({
 get normalizeEquipment(){return normalizeEquipment},
 get trimWisdom(){return trimWisdom},
 get save(){return save},
 get creationIssues(){return buildProgression.creationIssues},
 get load(){return load},
 get render(){return render},
 get initializeProgression(){return initializeProgression},
 get initDisplayNames(){return initDisplayNames},
 get effectiveAttr(){return effectiveAttr},
 get wisdomFree(){return wisdomFree},
 get getStats(){return getStats},
 get wisdom(){return wisdom},
 get wisdomUsed(){return wisdomUsed},
 get strengthTotal(){return strengthTotal},
 get strengthUsed(){return strengthUsed},
 get partyAura(){return partyAura},
}));
// Dependencias vivas: las capas históricas se conectan en su orden original.
const combatClassContext=createSessionCombatContext(sessionState,()=>ruleDefinitions,{
 get canRank(){return canRank},
 get evBonus(){return evBonus},
 get wisdom(){return wisdom},
 get strengthTotal(){return strengthTotal},
 get restRank(){return restRank},
 get isArea58(){return isArea58},
 get zone62(){return zone62},
 get canThrow(){return canThrow},
 get AC_AMMO(){return AC_AMMO},
 get AC_ONCE(){return AC_ONCE},
 get AC_TURN(){return AC_TURN},
 get AC_ULT(){return AC_ULT},
 get acHit(){return acHit},
 get armContribution(){return armContribution},
 get aegis31(){return aegis31},
 get dur31(){return dur31},
 get EV_FIELDS(){return EV_FIELDS},
 get EV_ONCE(){return EV_ONCE},
 get EV_TURN(){return EV_TURN},
 get EV_TWIN_AMMO(){return EV_TWIN_AMMO},
 get EV_ULT(){return EV_ULT},
 get evCrystals(){return evCrystals},
 get evMastery(){return evMastery},
 get evMist(){return evMist},
 get normEnemyCast(){return normEnemyCast},
 get normEnemyDamage(){return normEnemyDamage},
 get wall(){return wall},
 get after62(){return after62},
 get airDamage(){return airDamage},
 get autoFamiliar(){return autoFamiliar},
 get CJ_FAMILIAR_PASSIVE(){return CJ_FAMILIAR_PASSIVE},
 get CJ_ITEMS(){return CJ_ITEMS},
 get combatStatusSystem(){return combatStatusSystem},
 get conjMastery(){return conjMastery},
 get conjPurge(){return conjPurge},
 get DIST_ALL(){return DIST_ALL},
 get earthBear(){return earthBear},
 get evPay(){return evPay},
 get failedSummon(){return failedSummon},
 get familiarDestination(){return familiarDestination},
 get familiarOnHit(){return familiarOnHit},
 get FIRE_BURNS(){return FIRE_BURNS},
 get itemAllowed(){return itemAllowed},
 get markCount(){return markCount},
 get NORMAL_ALL(){return NORMAL_ALL},
 get normEffectOptions(){return normEffectOptions},
 get normPurge(){return normPurge},
 get normSet(){return normSet},
 get normShield(){return normShield},
 get pendingBurn(){return pendingBurn},
 get personalUsable(){return personalUsable},
 get putFireBurn(){return putFireBurn},
 get quickFree(){return quickFree},
 get rankedFVCost(){return rankedFVCost},
 get recover61(){return recover61},
 get restValue(){return restValue},
 get spent57(){return spent57},
 get stormMain(){return stormMain},
 get summon53(){return summon53},
 get talentOptions(){return talentOptions},
 get trait62(){return trait62},
 get WILD_AMMO(){return WILD_AMMO},
 get alive(){return alive},
 get ammoDamage(){return ammoDamage},
 get ammoRange(){return ammoRange},
 get area58(){return area58},
 get at(){return at},
 get auraValue(){return auraValue},
 get battlePresence(){return battlePresence},
 get canUseSkill(){return canUseSkill},
 get check(){return check},
 get clearPhysical(){return clearPhysical},
 get contactBasic(){return contactBasic},
 get contactSkill(){return contactSkill},
 get current(){return current},
 get distance(){return distance},
 get earthControl(){return earthControl},
 get effectiveAttr(){return effectiveAttr},
 get enemy38(){return enemy38},
 get enemyTravel(){return enemyTravel},
 get evAnchor(){return evAnchor},
 get evImmobile(){return evImmobile},
 get free(){return free},
 get getStats(){return getStats},
 get grantPhysical(){return grantPhysical},
 get hasTalent(){return hasTalent},
 get hurt(){return hurt},
 get limitedBarb(){return limitedBarb},
 get log(){return log},
 get normalThrow(){return normalThrow},
 get normMax(){return normMax},
 get physicalBase(){return physicalBase},
 get physicalFor(){return physicalFor},
 get rank(){return rank},
 get render(){return render},
 get round58(){return round58},
 get save(){return save},
 get scale41(){return scale41},
 get skill58(){return skill58},
 get skillPool(){return skillPool},
 get strike38(){return strike38},
 get turret58(){return turret58},
 get valid(){return valid},
 get basicAttack(){return basicAttack},
 get weaponFamily(){return weaponFamily},
 get WILD_BLADES(){return WILD_BLADES},
 // Dependencias adicionales de Radiancia.
 get addRejuv(){return addRejuv},
 get addRenew(){return addRenew},
 get attack57(){return attack57},
 get bleed61(){return bleed61},
 get calmValue(){return calmValue},
 get critical52(){return critical52},
 get directHeal(){return directHeal},
 get enforceHerbalLinks(){return enforceHerbalLinks},
 get healMost(){return healMost},
 get immune31(){return immune31},
 get restore(){return restore},
 get skillPower(){return skillPower},
 get weaponPower(){return weaponPower},
 get woundTick(){return woundTick},
 get dexBonus(){return dexBonus},
 get general58(){return general58},
 get maxSkill26(){return maxSkill26},
 get wisdomFree(){return wisdomFree},
 get burn63(){return burn63},
 get child63(){return child63},
 get crystal62(){return crystal62},
 get earthLastStand(){return earthLastStand},
 get earthRetaliate(){return earthRetaliate},
 get foes62(){return foes62},
 get hit62(){return hit62},
 get name61(){return name61},
 get near62(){return near62},
 get owner63(){return owner63},
 get party62(){return party62},
 get relicAttacker(){return relicCombat.attacker}, set relicAttacker(value){relicCombat.attacker=value},
 get venom63(){return venom63},
 get wildSpinesAttack(){return wildSpinesAttack},
 get wounded61(){return wounded61},
}, {
 classSystems:()=>classSystems,
 queryPipeline:()=>queryPipeline,
 actionPipelinePrevious:()=>actionPipeline.previous,
 queryPipelinePrevious:()=>queryPipeline.previous,
 skillTextPipelinePrevious:()=>skillTextPipeline.previous,
 relicCombat:()=>relicCombat,
 skillTextPipeline:()=>skillTextPipeline,
 enemyStats:()=>({pick52}),
});
const classSystems=combatClassComposition.createClassSystems(combatClassContext,sessionState.random);
const {
 auraRules, barbarianTechniques, barbarianCombatTalents, barbarianMastery,
 enchanterDevices, enchanterProjectiles, enchanterGear, enchanterEnchantments,
 enchanterMastery, radianceTechniques, radianceMastery, radianceHerbal,
 radianceControl, rulesBaryon, fireBaryon, airBaryon,
 waterBaryon, earthBaryon, familiarsBaryon, wildBaryon, frostBaryon, electricBaryon,
 normalityBaryon, distortionBaryon, tempestBaryon, techniquesEther,
 necromancyEther, protectionEther, resonanceEther, spectralEther,
 masteryEther, ritesEther, rulesArcane, projectilesArcane,
 offenseArcane, controlArcane, techniquesArcane, turnsArcane,
 masteryArcane, starsArcane, echoBorrowing, echoLinks,
 echoMastery, echoImitation, echoReactions, echoActions,
 echoTurns
}=classSystems;
const {
 usesAura, collect36, powerProgress, geniusFree, auraContext, syncPartyAura, presenceHit
}=auraRules;
const {
 iraRank, earnIra, generateIra, reactiveIra, consumeIra, activateFrenzy, castFury, separationLanding, separation, comboReady, comboFree, rushCell,
 interceptAttack, takeCry, barbAct, coneEnemies, barbTechnique, preparedCounter
}=barbarianTechniques;
const {
 combatRank, secondWind, battleReward, battleHit, basicSteps, meleeEffects,
 beginCombatTalentTurn, isShot, focusLimit, loadedShot, payShot, fireShot, berserk, provoke,
 challenged
}=barbarianCombatTalents;
const {
 isShout24, freeShout, hymn, executeEnemy, stampede25, spin25, endSpinTurn, radius26,
 protect26, cast26
}=barbarianMastery;
const {
 weapon32, fireTurrets32, cast32
}=enchanterDevices;
const {
 isShot33, enemyBudget33, useAmmo33, shoot33, beginGrenadeTurn, bonus35, rate35, maxDur35,
 repair35, fire35, reload35
}=enchanterProjectiles;
let {
 free37, cast37, hook38, remove38, gearAct38, begin38, claim38, strike38, explode38,
 anchored38, towPath38, tow38
}=enchanterGear;
const {
 missile39, tier40
}=enchanterEnchantments;
const {
 boost44, free44, bonus47, guard44, heavy44, light44, cover44, cap45, power45, reset45,
 prime45, improve45, convert46, beginOverdriveTurn
}=enchanterMastery;
const {
 radiantAct, ultimateAct, adaptationFree
}=radianceTechniques;
const {
 masteryHeal, masteryStart, talRank, painCount, painfulBonus, criticalPain, boilingBlood,
 rawFlesh, sacrificeBonus, devotionRest, burnPenalty, applyRadiantBurn, burnText
}=radianceMastery;
let {
 herbalLimit, activeHerbal, enforceHerbalLinks, photosynthesisStart, lastFlower,
 herbalBreaksAt, herbalEnd, territoryIntercept, maintainHerbal
}=radianceHerbal;
let {
 furyTurn, pullVines
}=radianceControl;
let {
 chaosCount, chaosChance, chaosRisk, applyChaos, failedSummon, specs, freeElement, specLimit,
 familiarOnHit, beginFamiliarTurn, useConjItem
}=rulesBaryon;
const {
 fireRank, fireCritical, fireSplash
}=fireBaryon;
let {
 airRank, airLimit, airDamage, airEnemyTick, enemyAirWeak, beginAirTurn
}=airBaryon;
const {
 waterRank, headsOf, chosenHead, headRange, headLimit, waterBonus, beginWaterTurn
}=waterBaryon;
let {
 earthRank, earthBear, earthBearReduction, earthGuard, resetEarth, earthRetaliate,
 earthLastStand, beginEarthTurn
}=earthBaryon;
let {
 familiarDestination, autoFamiliar, endFamiliarTurn, conjMaintenanceUnits,
 maintainConjurations, stormMain, stormDragon, petElements, petActions, petRemaining
}=familiarsBaryon;
let {
 wildRank, wildAmmoName, wildPoisonTotal, wildNeuroTotal, wildBladePreview, wildConsume,
 wildArmorInit, wildDeath, wildSpinesAttack, beginWildTurn, endWildTurn, enemyWildRound
}=wildBaryon;
let {
 normRank, normEnemy, normShield, normFV, normInitEnemy, normTrigger, beginNormalizationTurn,
 normEnemyCast, normEnemyDamage
}=normalityBaryon;
const {
 distRank, distOwner, distCount, distDamageCut, distMoveCut, distBoss, distExtra, distClamp,
 distProgress, distDeath, beginDistortionTurn, endDistortionTurn
}=distortionBaryon;
const {
 stormRank, stormAmmoNeeded, stormAmmo, beginStormTurn
}=tempestBaryon;
const {
 evRank, evOwner, beginEvocationTurn
}=techniquesEther;
const {
 evMap, evPossessedTurn
}=necromancyEther;
const {
 evShieldAbsorb, evPreserve, evTick
}=protectionEther;
const {
 evRes, evOffense
}=resonanceEther;
const {
 freePath, spectralStart, spectralMove, spectralStrike, fearCut
}=spectralEther;
const {
 evMastery, evNumb, evDebt, evOverexert, beginEvocationControlTurn, evStrikeRank
}=masteryEther;
const {
 zone31, ossFree31, beginCrystalTurn
}=ritesEther;
const {
 acR
}=rulesArcane;
const {
 acRecover
}=projectilesArcane;
let {
 acHit
}=offenseArcane;
const {
 prepare51, enemyArcaneRound
}=controlArcane;
const {
 beginArcaneTurn, endArcaneTurn
}=turnsArcane;
const {
 acFade, acFadeGain, acFadeRest, acVisionRange, acRawMove
}=masteryArcane;
const {
 acStarCount, acStarReady, beginArcaneStarsTurn, endArcaneStarsTurn, star58
}=starsArcane;
const {
 echoSource, ecoRanks, ecoRestore, echoRank, adapted
}=echoBorrowing;
const {
 checkLinks
}=echoLinks;
const {
 ecoRecover, freeEchoRest, echoStarReady
}=echoMastery;
const {
 swap29, face29
}=echoImitation;
const {
 shareDamage, reprisal, resolveResonance
}=echoReactions;
const {
 beginMysticTurn, endMysticTurn
}=echoTurns;
const {relicCombat,skillTextPipeline,queryPipeline,actionPipeline}=createCombatPipelines(
 combatClassContext,classSystems,
 {damageEnemyProtection,hasRelic:(...args)=>hasRelic(...args),equippedRelicDefs,random:sessionState.random,
  onImpact:(...args)=>sessionState.desktop?.combat.impact(...args),
  onRadianceDeath:(p,hp)=>{radianceTechniques.expansion.onDeath(p,hp);enforceHerbalLinks()}},
 {canUseSkill,valid,spend,advancedAct,act}
);
const {damage,emitRelicEvent,canUseBeggarCore}=relicCombat;
const {skillDef,skillDescription}=skillTextPipeline;
const {availableSkills,abilityRange,rangePreview,pendingReserved,reachable,chooseEnemyTarget,enemyMove,enemyRange,
 zoneReach31,routes38}=queryPipeline;
({canUseSkill,valid,spend,advancedAct,act}=actionPipeline);
const basicAttack=createBasicAttack({current:()=>current(),at:(x,y)=>at(x,y),alive:unit=>alive(unit),valid:(...args)=>valid(...args),canUseSkill:(...args)=>canUseSkill(...args),
 rank:(...args)=>rank(...args),render:()=>render(),
 get state(){return sessionState.state},free:(...args)=>free(...args),distance:(...args)=>distance(...args),log:(...args)=>log(...args),
 get selected(){return sessionState.selected},set selected(value){sessionState.selected=value}});
act=basicAttack.actLayer(act);
spend=basicAttack.spendLayer(spend);
const turnHooks=combatTurns.createTurnHooks(combatClassContext,{
 emitRelicEvent, expireHourglassMove:effectSystem.expireHourglassMove
});
const turnCycle=combatTurns.createTurnCycle({
 ...turnHooks,
 beginOverdriveTurn, beginGrenadeTurn, beginCrystalTurn, beginCombatTalentTurn,
 beginMysticTurn, beginArcaneStarsTurn, beginArcaneTurn, beginEvocationControlTurn,
 beginEvocationTurn, beginStormTurn, beginDistortionTurn, beginNormalizationTurn,
 beginWildTurn, beginEarthTurn, beginWaterTurn, beginAirTurn,
 beginFamiliarTurn, beginBaseTurn,
 endSpinTurn, endMysticTurn, endArcaneStarsTurn, endArcaneTurn,
 endDistortionTurn, endWildTurn, endFamiliarTurn, endBaseTurn,
 enemyArcaneRound, enemyWildRound, enemyBaseRound,
});
const {hasTalent,isUlt,skillPool,rank,skillCost,wisdomUsed,wisdomFree,hasLearned,maxSkill26,
 canRank,requiredLevel,trimWisdom,rankedFVCost}=characterLearning.createCharacterLearning(combatClassContext,progressionRules);
const {talentOptions,canTalent,initialTalent,validSpecs,cjAdaptBonus}=characterTalents.createCharacterTalents(combatClassContext,classSystems,progressionRules);
const {oldCost55,weaponFamily,defaultWeapon,equipCap,equipLv,gearPrice,canUpgrade,upgradeGear,offhandItem,
 weaponClassOK,pieceCost55,gearValue,strengthUsed,strengthFree,canWeapon,canArmor,canOffhand,normalizeEquipment,
 gearLegal,hasOffShield,spellAdjustment,contactSkill,contactBasic,scaleArm,physicalBase,weaponPower,skillPower
}=characterEquipment.createCharacterEquipment(combatClassContext);
const buildProgression=createBuildProgression({
 rules:progressionRules,skills:S,talents:TAL,skillPool,rank,wisdomFree,remaining,hasLearned,initialTalent,
 canWeapon,weaponFamily,maxRank:maxSkill26,isUlt,requiredSkillLevel:requiredLevel,
 attribute:(p,i)=>effectiveAttr(p,i),
 weaponHands:i=>WEAP[i]?.[3],
 relicKeys:p=>relicSystem.equippedRelicKeys(p,sessionState.state?.relicInventory),
 classTalents:p=>CLASS_TALENTS[p.cls]??[],
 classSkills:p=>p.cls==='conjurador'
   ?[...CJ_COMMON,...Object.values(CJ_SPEC).map(s=>s.skill),...FIRE_SKILLS,...AIR_SKILLS,...WATER_SKILLS,
     ...EARTH_SKILLS,...WILD_SKILLS,...FROST_SKILLS,...ELECTRIC_SKILLS,...NORMAL_SKILLS,...DIST_SKILLS,
     'invokedragon']
   :skillPool(p)
});
const zeroAttrs=()=>Array(ATTR.length).fill(0);

sessionState.draft.forEach(p=>{p.attrs=zeroAttrs();p.level=1;p.weapon=defaultWeapon(p)});

function log(s){sessionState.desktop?.combat.checkpoint(sessionState.state,s);sessionState.state.log.unshift(s);sessionState.state.log=sessionState.state.log.slice(0,70)}
const {alive,allUnits,current,distance,wall,at,free}=combatActions.createBoardQueries(()=>sessionState.state);
function valid(p,k,x,y){
 return combatActions.validateBase({
  alive, evBonus, quickFree, get state(){return sessionState.state}, canUseSkill, skillDef, at, distance,
  separationLanding, wall, coneEnemies, rushCell, comboReady, comboFree, reachable, getStats, free
 }, p, k, x, y);
}
function hurt(p,t,base,ignore=0,magic=true,ability=magic,recordHit=null){
 return combatDamage.resolvePlayerHit({contactBasic,contactSkill,spectralStrike,rawFlesh,sacrificeBonus,FIXED_WEAPON_SKILLS,skillPower,getStats,claim38,basicSteps,cover44,skill58,echoMagic:sessionState.echoMagic,hasTalent,echoRank,rank,isShot33,prime45,weaponFamily,waterBonus,painfulBonus,talRank,distance,log,battlePresence,takeCry,distDamageCut,boost44,battleHit,meleeEffects,combatRank,criticalPain,fireCritical,addClaw,addGreatClaw,action24:sessionState.action24,turretActive58:sessionState.turretActive58,starTarget58:sessionState.starTarget58},p,t,base,ignore,magic,ability,recordHit)
}

function spend(p,k){
 return combatActions.spendBase({
  skillDef, useAmmo33, wildConsume, geniusFree, log, adaptationFree, airRank, quickFree, fireRank,
  get action24(){return sessionState.action24}, skillPool, isShout24, EN37, BA25, isShot, payShot, freePath, evBonus,
  evPay, burnPenalty, usesAura, syncPartyAura, S, acFadeGain, evOverexert, chaosCount, immune31,
  hasTalent
 }, p, k);
}
function act(x,y){
 return combatActions.resolveBase({
  current, get selected(){return sessionState.selected}, set selected(value){sessionState.selected=value}, valid, hook38,
  towPath38, at, getStats, comboReady, comboFree, spend, alive, failedSummon, missile39, improve45,
  light44, rank, heavy44, gearAct38, cast37, ultimateAct, radiantAct, reachable, skillDef, distance,
  spectralMove, tow38, bleed61, damage, mine62, log, powerProgress, ecoRecover, hurt, shoot33, fireShot,
  stampede25, spin25, cast26, cast32, hymn, executeEnemy, provoke, berserk, castFury, barbTechnique,
  separation, barbAct, get state(){return sessionState.state}, hasTalent, effectiveAttr, weaponPower, echoSource,
  advancedAct, boilingBlood, applyRadiantBurn, applyChaos, check, endTurn, save, render
 }, x, y);
}
function beginTurn(p,...args){
 return turnCycle.beginTurn(p,...args)
}

function beginBaseTurn(p){
 const result=combatTurns.beginBaseTurn(sessionState.state,p,{
  begin38,collect36,repair35,
  grantPhysical,echoRank,evStrikeRank,
  earnIra,syncPartyAura,alive,
  expireRejuv,log,getStats,
  maintainConjurations,photosynthesisStart,
  maintainHerbal,masteryStart
 })
 if(alive(p)&&talRank(p,'deer'))p.radDeerMove=true;
 radianceTechniques.expansion.beginTurn(p);
 return result
}
function endTurn(...args){
 return turnCycle.endTurn(...args)
}

function endBaseTurn(){
 return combatTurns.endBaseTurn(sessionState.state,{
  current,endHero62,clearPhysical,releaseResonance:masteryEther.releaseTurn,
  alive,damage,log,fire35,check,save,render,
  herbalEnd,renewEnd,advance51,
  beginTurn,enemyRound,
  setSelected:value=>{sessionState.selected=value}
 })
}
function allies51(){return combatTurns.automaticAllies({state:sessionState.state,syncPartyAura,fireTurrets32,alive,onActor:(unit,label)=>sessionState.desktop?.combat.actor(sessionState.state,unit,label),distance,reachable,damage,log})}
function enemies51(enemies){
 return enemyAISystem.runEnemyTurns(enemies)
}

function finish51(){radianceTechniques.expansion.finishRound();return combatTurns.finish51(sessionState.state,{alive,getStats})}
function enemyRound(){
 return turnCycle.enemyRound()
}

function enemyBaseRound(){
 return combatTurns.enemyRound(sessionState.state,{
  allies51,check,save,render,enemies51,alive,
  finish51,beginTurn,current,log,
  onActor:(unit,label)=>sessionState.desktop?.combat.actor(sessionState.state,unit,label),
  setSelected:value=>{sessionState.selected=value}
 })
}
function selectBattleAction(key){
 if(key==='repair')return sessionState.repairAction();
 if(key==='rest')return sessionState.restAction();
 if(key==='throwKnife')return selectKnife();
 sessionState.selected=key;render();
}

function advancedAct(p,k,t,x,y,st){return combatActions.executeAdvancedBase({get state(){return sessionState.state},alive,distance,restore,presenceHit,weaponPower,skill58,star58,hurt,damage,rank,cast32,echoSource,log},p,k,t,x,y,st)}
function itemUse(k){return personalActions.itemUse(k)}
function itemEffect(p,k,conj){
 if(conj){const a=p.conjured?.[k]||[];return CJ_ITEMS[k].kind==='fv'?'+'+(restValue(p)+a[0]+1)+' FV':'+'+a[0]+' PS'}
 const effect=k==='water'||k==='incense'?'+'+(restValue(p)+2)+' FV':'+4 PS';
 return effect+(k==='potion'||k==='incense'?' · sin gastar acción':'')}
function preferenceHero(){return current()}
function combatPreference(change){if(changeCombatPreference(preferenceHero(),change)){save();render()}}
function bagLevel(p,k){return campOperations.bagLevel(p,k)}

function canUseSkill(p,k){return combatActions.canUseBaseSkill({isUlt,BA25,EN37,rank,activeHerbal,state:sessionState.state,alive},p,k)}

function healMost(p,n,onHeal){return combatHealingSystem.healMost(p,n,onHeal)}

function calmValue(e){return combatStatusSystem.calmValue(e)}

const ruleDefinitions=characterTalents.createCharacterRuleDefinitions(TAL,TALENT_GROUPS);
const {
 ECHO_PASSIVES,RT,CJ_SPEC,CJ_COMMON,CJ_LEGACY,FIRE_SKILLS,FIRE_TAL,
 AIR_SKILLS,AIR_TAL,WATER_SKILLS,WATER_TAL,EARTH_SKILLS,EARTH_TAL,WILD_SKILLS,
 WILD_TAL,FROST_SKILLS,ELECTRIC_SKILLS,NORMAL_SKILLS,NORMAL_TAL,DIST_SKILLS,DIST_TAL,TEMPEST_TAL,EV_MELEE,
 EV_TAL,AC_TAL,ecoTree,ecoKeys,partyAuraKeys,BA25,new26,
 barbarianSkills,EN37,areas58,AC_MELEE
}=ruleDefinitions;
function markCount(p){return combatStatus.markCount(p)}

function vineBound(t){return combatStatus.vineBound(t)}
function woundTick(t,n,label){return combatPeriodic.resolveWoundTick(combatClassContext,t,n,label)}
function enemyTravel(t,q,steps){return combatActions.travelEnemy(combatClassContext,t,q,steps)}

function radEnd(t){return combatPeriodicSystem.radEnd(t)}

function restore(t,n){return combatHealingSystem.restore(t,n)}
function addRejuv(p,t,n=1){return combatStatusSystem.addRejuv(p,t,n)}
function expireRejuv(p){return combatStatusSystem.expireRejuv(p)}
function addRenew(p,t){return combatStatusSystem.addRenew(p,t)}
function renewEnd(t){return combatStatusSystem.renewEnd(t)}
function directHeal(p,t,n,k){return combatHealingSystem.directHeal(p,t,n,k)}

function clawCount(t){return combatStatus.clawCount(t)}
function addClaw(p,t){return combatStatusSystem.addClaw(p,t)}
function greatClawCount(t){return combatStatus.greatClawCount(t)}
function addGreatClaw(p,t){return combatStatusSystem.addGreatClaw(p,t)}
function clawEnd(t){return combatStatusSystem.clawEnd(t)}

const CJ_FAMILIAR_PASSIVE={fire:'Ataques de fuego a 2 casillas: quemadura de 1 daño al final del turno enemigo, independiente de Inmolación.',water:'Al atacar y hacer daño, golpea también a otro enemigo adyacente a la hidra por 1 daño.',air:'Vuelo: puede atravesar obstáculos y criaturas al moverse; debe aterrizar en una casilla libre.',earth:'1 de armadura; los enemigos lo priorizan si pueden alcanzarlo.',normality:'Al acertar, disipa mejoras mágicas del enemigo y bloquea sus efectos mágicos especiales del próximo turno.',distortion:'Al acertar, reduce en 1 el daño de su próximo ataque (no se acumula consigo misma ni con una maldición superior).'};

const CJ_ITEMS={conjbread:{name:'Pan conjurado',kind:'hp',value:3},conjwater:{name:'Agua conjurada',kind:'fv',value:1},conjpotion:{name:'Poción conjurada',kind:'hp',value:5},conjwill:{name:'Calmante conjurado',kind:'fv',value:2},conjknives:{name:'Cuchillo conjurado',kind:'attack',value:2}};

function conjurerBurnEnd(t){return combatPeriodicSystem.conjurerBurnEnd(t)}
function conjPurge(t){return combatDispelSystem.conjPurge(t)}

function quickFree(p,k){if(isShot(k)&&loadedShot(p,k))return true;if(comboFree(p,k))return true;if(freePath(p,k))return true;if(k==='bloodPrice'||k==='blowdart')return true;return k==='arrival'&&fireRank(p,'quickFire')>0&&!p.talTurn?.quickFire}

const FIRE_BURNS=combatPeriodic.FIRE_BURNS;
function pendingBurn(t){return combatPeriodic.pendingBurn(t)}
function putFireBurn(t,key,id,damage,turns){return combatPeriodic.putFireBurn(t,key,id,damage,turns)}

CJ_FAMILIAR_PASSIVE.air='Vuelo: atraviesa obstáculos y criaturas; ataque principal y hasta 2 enemigos vecinos del objetivo por 1 daño cada uno.';

enforceHerbalLinks=airBaryon.airHerbalLayer(enforceHerbalLinks);

enforceHerbalLinks=waterBaryon.waterLinksLayer(enforceHerbalLinks);
familiarOnHit=waterBaryon.waterFamOnHitLayer(familiarOnHit);

CJ_FAMILIAR_PASSIVE.earth='Prioridad de los enemigos si pueden alcanzarlo, incluso cuando su invocador los provoca. 1 armadura.';

function earthControl(t,k,n){return combatStatusSystem.earthControl(t,k,n)}

const restValue=p=>Math.max(1,Math.ceil((p.level||1)/3));
const restRank=p=>talRank(p,'innerlight');
RT.innerlight=['Luz interior I',TAL.innerlight[1],TAL.innerlight2[1]];

const personalActions=createCombatPersonalActions({
 get state(){return sessionState.state},
 get selected(){return sessionState.selected},set selected(value){sessionState.selected=value},
 get current(){return current},get alive(){return alive},get getStats(){return getStats},
 get freeEchoRest(){return freeEchoRest},get restRank(){return restRank},get restValue(){return restValue},
 get devotionRest(){return devotionRest},get echoRank(){return echoRank},get grantPhysical(){return grantPhysical},
 get acFade(){return acFade},get acFadeRest(){return acFadeRest},get restore(){return restore},
 get hasTalent(){return hasTalent},get canUseSkill(){return canUseSkill},
 get evPay(){return evPay},get log(){return log},get save(){return (...args)=>save(...args)},get render(){return render},
 get personalUsable(){return personalUsable},get evBonus(){return evBonus},THROW_ITEMS,AMMO_BAGS,THROW_SKILLS,ITEMS,WEAP,
 get bagLevel(){return bagLevel},get weapon32(){return weapon32},get combatRank(){return combatRank},get general58(){return general58},
 get dexBonus(){return dexBonus},get battlePresence(){return battlePresence},get scaleArm(){return scaleArm},get weaponDamageBonus(){return weaponDamageBonus},
 get aim44(){return sessionState.aim44},get tier40(){return tier40},get canThrow(){return canThrow},get weaponFamily(){return weaponFamily}
});
sessionState.repairAllowed=personalActions.repairAllowed;
sessionState.repairAction=personalActions.repairAction;
sessionState.restAction=personalActions.restAction;

CJ_ITEMS.conjbread.value=4;CJ_ITEMS.conjpotion.value=4;
CJ_ITEMS.conjwater.value=1;CJ_ITEMS.conjwill.value=1;
function personalUsable(p){return sessionState.state?.phase==='battle'&&alive(p)&&!p.windPending&&!p.tiger&&!p.bear&&!p.wolf}
function itemAllowed(...args){return personalActions.itemAllowed(...args)}
function selectKnife(...args){return personalActions.selectKnife(...args)}

function startingAmmo(...args){return personalActions.startingAmmo(...args)}
function refillAmmo(...args){return personalActions.refillAmmo(...args)}
function ammoDamage(...args){return personalActions.ammoDamage(...args)}
function ammoRange(...args){return personalActions.ammoRange(...args)}
function canThrow(...args){return personalActions.canThrow(...args)}

const WILD_BLADES=['poisonblade','corrosive','neurotoxin'];
const WILD_AMMO=['throwKnife','throwConj','throwShuriken','throwDisc','throwTomahawk'];
CJ_FAMILIAR_PASSIVE.wild='Espinas: devuelve 1 daño a quien le inflija daño, incluso si muere.';
CJ_FAMILIAR_PASSIVE.frost='Mordedura helada: aplica Enfriamiento (−1 movimiento durante su siguiente turno).';
CJ_FAMILIAR_PASSIVE.electric='Descarga encadenada: sus ataques golpean a otro enemigo cercano por daño reducido.';

hurt=wildBaryon.wildHurtLayer(hurt);
airDamage=wildBaryon.wildAreaDamageLayer(airDamage);
earthBearReduction=wildBaryon.wildBearReductionLayer(earthBearReduction);
function wildEndEffects(t){return combatPeriodicSystem.wildEndEffects(t)}

const NORMAL_ALL=['protoray',...NORMAL_SKILLS];
CJ_FAMILIAR_PASSIVE.normality='Mordedura neutralizadora: reduce 1 daño mágico hasta el siguiente turno del Zahorí. Talentos permiten purgar y anular magia.';

function normMax(t,key){return combatStatus.normMax(t,key)}
function normSet(t,key,p,n){return combatStatus.normSet(t,key,p,n)}
function normEffectOptions(t,ally){return combatDispelSystem.normEffectOptions(t,ally)}
function normPurge(p,t,keys){return combatDispelSystem.normPurge(p,t,keys)}

familiarOnHit=normalityBaryon.normHitLayer(familiarOnHit);

applyChaos=normalityBaryon.normChaosLayer(applyChaos);
const DIST_ALL=['curse',...DIST_SKILLS];

CJ_FAMILIAR_PASSIVE.distortion='Aplica una marca de Disformidad al acertar; es la única criatura que aplica marcas al atacar.';

function distRemove(t){return combatDispelSystem.distRemove(t)}

normEnemyDamage=distortionBaryon.distEnemyDmgLayer(normEnemyDamage);
normEnemyCast=distortionBaryon.distEnemyCastLayer(normEnemyCast);

familiarOnHit=distortionBaryon.distHitLayer(familiarOnHit);
failedSummon=distortionBaryon.distFailLayer(failedSummon);

// Se mantiene la Hydra como criatura de dos ataques, no de daño colateral.
CJ_FAMILIAR_PASSIVE.water='Dos acciones ofensivas por turno; un movimiento antes del primer ataque. No golpea a objetivos secundarios automáticamente.';

familiarDestination=familiarsBaryon.stormDestinationLayer(familiarDestination);
earthBearReduction=familiarsBaryon.stormBearReductionLayer(earthBearReduction);
earthBear=familiarsBaryon.earthBearLayer;
earthLastStand=familiarsBaryon.stormLastStandLayer(earthLastStand);
earthRetaliate=familiarsBaryon.stormRetaliateLayer(earthRetaliate);
wildSpinesAttack=familiarsBaryon.stormSpinesLayer(wildSpinesAttack);
familiarOnHit=familiarsBaryon.stormOldHitLayer(familiarOnHit);
autoFamiliar=familiarsBaryon.autoFamiliarLayer;

maintainConjurations=familiarsBaryon.stormMaintainLayer(maintainConjurations);

const EV_ULT=['evrain','evrevive','evpossess'], EV_ONCE=['evAegis','evWither','evGrowth','evSleep','evDivine','evFinal','evpreserve','evlance','evtear','evprison',...EV_ULT], EV_TURN=['evwall','evanchor','evpath','evmortify','evimpact','evguard','evwave','evrupture','evbind','evraise'];
const EV_DIRECT=['evcrystal','evlance','evchill','evmist','evshock','evimpact','evguard','evrupture','evtear'];

function evCrystals(p,t,count){return combatStatusSystem.evCrystals(p,t,count)}
function evMist(p,t,count){return combatStatusSystem.evMist(p,t,count)}
function evEndEffects(t){return combatPeriodicSystem.evEndEffects(t)}
function evImmobile(e){return combatStatus.evImmobile(e)}
function evAnchor(t){return combatStatus.evAnchor(t)}

autoFamiliar=necromancyEther.evAutoLayer(autoFamiliar);
stormMain=necromancyEther.evMainLayer(stormMain);
normShield=protectionEther.evNormShieldLayer(normShield);
const EV_FIELDS=['bone31','haven31','sleep31','divine31','final31','fallen31','ossUsed31','evShield','evArmor','evInnate','evPreserve','evAnchor','evPath','evCrystal','evMist','evRes','evPrison','evBind','evLance','evMortify','evTear','evChill','evPossess','evCorpseUsed','evCombatUsed'];

normEnemyDamage=masteryEther.ev107EnemyDamageLayer(normEnemyDamage);
personalUsable=masteryEther.ev107PersonalLayer(personalUsable);

const EV_TWIN_AMMO=['throwConj','throwKnife','throwStone','throwShuriken','throwDisc'];

const AC_ULT=['acChrono','acHyper','acWish','acHole','acOmni','acUbi'],AC_ONCE=['acSing','acHaste','acZone','acSheep','acCollapse','acVamp','acDrainWill','acPetrify','acTimeRewind',...AC_ULT],AC_TURN=['acVoid','acGather','acVolley','acPush','acPull','acCollision','acTeleport','acClone','acGravity','acHug','acTouch','acSleep','acDrainForce','acAbyssDevour'];

const AC_AMMO=['throwStone',...WILD_AMMO];

hurt=offenseArcane.basicAttackLayer(hurt);

ammoRange=masteryArcane.ammoRangeLayer(ammoRange);

itemAllowed=starsArcane.itemLayer(itemAllowed);
canThrow=starsArcane.throwLayer(canThrow);
sessionState.repairAllowed=starsArcane.repairLayer(sessionState.repairAllowed);
sessionState.restAction=starsArcane.restLayer(sessionState.restAction);


function evBonus(p,k){return combatActions.extraActionBonus({free44,free37,physicalFor,ossFree31,freeShout,freeEchoRest,evRank},p,k)}
function evPay(p,k){return combatActions.payExtraAction({free44,free37,spendPhysical,ossFree31,freeShout,evBonus},p,k)}

sessionState.restAction=echoActions.restLayer(sessionState.restAction);

const limitedBarb=['baExecute','baShock','baClamor','baRage','baFrenzyCombat','baFrenzyWar','baFrenzyChallenge','maneuver','prepare','shout'];

const combatKeys=TALENT_GROUPS.barbaro.combat;
function rendTick(t){return combatPeriodicSystem.rendTick(t)}
function normalThrow(k){return k==='throwConj'||Object.hasOwn(THROW_SKILLS,k)}

const aegis31=n=>[0,1,1,2,2,3][n],dur31=n=>[0,2,3,3,4,4][n];
function immune31(p){return combatStatus.immune31(p)}

const enemy38=normEnemyDamage;
normEnemyDamage=enchanterGear.applyHarpoonDamage;

function tick40(t){return combatPeriodicSystem.tick40(t)}

function burn44(t){return combatPeriodicSystem.burn44(t)}

const enemyRules = { weaponClassOK, weaponFamily, offhandItem, scaleArm, strengthUsed };
const pick52=items=>enemyStats.pick52(items,sessionState.random);
const {assignEnemies50, learnEnemySkills, init57, roll51, order51, summon53}=combatEncounter.createEncounterEnemies(
 combatClassContext,{C,enemyRules,isUlt,specs57,labels57,random:sessionState.random}
);
const {newEncounter}=combatEncounter.createEncounterSystem(combatClassContext,{
 MAPS,resetRelicEffects:effectSystem.resetPartyRelicCombatEffects,emitRelicEvent,
 resetEcho:echoTurns.resetEchoEncounter,resetArcane:turnsArcane.resetArcaneEncounter,
 resetEtherMastery:masteryEther.resetEtherMasteryEncounter,resetEther:techniquesEther.resetEtherEncounter,
 resetTempest:tempestBaryon.resetTempestEncounter,resetDistortion:distortionBaryon.resetDistortionEncounter,
 resetNormality:normalityBaryon.resetNormalityEncounter,resetWild:()=>{wildBaryon.resetWildEncounter();frostBaryon.resetFrostEncounter();electricBaryon.resetElectricEncounter()},
 refillAmmo,resetEarth,reset45,assignEnemies50,init57,order51,spectralStart,advance51
});
function profile50(role,magic){return enemyGeneration.profile50(role,magic,C)}
function generate52(e,level){return enemyGeneration.generate52(e,level,enemyRules,sessionState.random)}
function valid52(e){return enemyGeneration.valid52(e,strengthUsed)}
function advance51(index){
 return combatTurns.advance51(sessionState.state,index,{
  setSelected:value=>{sessionState.selected=value},
  check,allies51,finish51,order51,log,alive,
  beginTurn,beginHero62,syncPartyAura,prepare51,
  setWildEnemyPhase:value=>{sessionState.wildEnemyPhase=value},
  enemies51,save,render,
  onActor:(unit,label)=>sessionState.desktop?.combat.actor(sessionState.state,unit,label)
 })
}

const {
 foes62,party62,near62,wounded61,herbalCell61,child63,
 spawn63,owner63,guard63,zone62
}=enemyUnits.createEnemyUnits(combatClassContext);
const {
 critical52,spent57,aura57,attack57,flesh61,bonus61,
 bonus62,impact61,hit62,crystal62,after62,wear62
}=enemyStrikes.createEnemyStrikes(combatClassContext);
const {
 stars57,enchant57,start57,start61,hazard62,device62,
 start62,mine62,step62,start63
}=enemyTurnEffects.createEnemyTurnEffects(combatClassContext);
// Clasificación por técnica, incluso si hay un solo objetivo válido.
const isArea58=(p,k)=>playerStats.isAreaSkill(areas58,p,k,{specs,acR});
function round58(p,k){return k==='throwConj'?(p.conjured?.conjknives?.[0]||2):THROW_ITEMS[THROW_SKILLS[k]].bonus}
function turret58(p,e,n){
 sessionState.turretActive58=true;
 try{return battleHit(p,e,n)}finally{sessionState.turretActive58=false}
}
const {grantPhysical,physicalFor,spendPhysical,clearPhysical}=combatActions.createPhysicalReserve(combatClassContext);
// Radiancia enemiga. La selección se guarda junto al combatiente.
const name61=k=>({deer:'Forma de ciervo',knives61:'Cuchillos de sacrificio'}[k]||S[k]?.[0]||k);
function recover61(t,n){return combatHealingSystem.recover61(t,n)}
function cast61(e,k,t){
 return enemyAISystem.cast61(e,k,t)
}

function bleed61(p,steps){return combatPeriodicSystem.bleed61(p,steps)}
function damageEnemyProtection(t,n,...args){return combatDamageSystem.damageEnemyProtection(t,n,...args)}
const trait62=enemyAI.enemyTraitRank;
function cast62(e,t,k,b){
 return enemyAISystem.cast62(e,t,k,b)
}

function end62(e){
 return enemyAISystem.end62(e)
}
function beginHero62(p){return combatStatusSystem.beginHero62(p)}
function endHero62(p){return combatStatus.endHero62(p)}

function burn63(t,n=1){return combatStatusSystem.burn63(t,n)}
function venom63(t,e){return combatStatusSystem.venom63(t,e)}
function tick63(p){return combatPeriodicSystem.tick63(p)}
function cast63(e,t,k,b){
 return enemyAISystem.cast63(e,t,k,b)
}

ammoRange=relicCombat.ammoRangeLayer(ammoRange);
startingAmmo=relicCombat.startingAmmoLayer(startingAmmo);
normEnemyDamage=relicCombat.enemyDamageLayer(normEnemyDamage);
furyTurn=relicCombat.furyLayer(furyTurn);
strike38=relicCombat.strikeLayer(strike38);
hurt=relicCombat.hurtLayer(hurt);
acHit=relicCombat.arcHitLayer(acHit);
sessionState.restAction=relicCombat.restLayer(sessionState.restAction);
const {check,releaseOrphanedUnits:release57}=combatOutcome.createCombatOutcome(combatClassContext,{
 MAPS,alive,log,spawn63,enforceHerbalLinks,radiationDeaths:radianceTechniques.expansion.scanDeaths,advancePartyLevel:playerProgression.advancePartyLevel,
 syncPartyAura,reconcileEcho:echoTurns.reconcileEcho,clearEchoAfterResult:echoTurns.clearEchoAfterResult,
 cleanupEther:techniquesEther.cleanupEther,cleanupTempest:tempestBaryon.cleanupTempest,
 cleanupDistortion:distortionBaryon.cleanupDistortion,restoreDistortionAfterResult:distortionBaryon.restoreDistortionAfterResult,
 cleanupWild:wildBaryon.cleanupWild,awardCombatReward,equippedRelicDefs,
 relicGoldBonusCount:relicSystem.relicGoldBonusCount,emitRelicEvent,updateTraitChoices,save:()=>save(),
 // En la campaña explorada, vencer levanta a todo el grupo con la salud completa.
 recoverParty:state=>{
  if(!state.exploration)return;
  combatEncounter.clearCombatStates(state.party);
  for(const p of state.party)p.hp=getStats(p).hp;
 }
});

// Consultar siempre la partida vigente, incluso durante importaciones y préstamos de Eco.
const playerContext = sessionContexts.player;
const { effectiveAttr, equipmentBonus, strengthTotal, wisdom, synergy, auraValue,
 partyAura, channel40, scale41 } = playerAttributes.createPlayerAttributes(playerContext, {
 ARM, WEAPON_ATTRS, partyAuraKeys, offhandItem, equippedRelicDefs, traitAttribute,
 hasTalent, alive, echoRank, weapon32, power45, cap45, acR, talRank,
 cjAdaptBonus, evRank, evStrikeRank, wisdomFree
});
const { getStats, conjMastery, basicWeaponPower, weaponDamageBonus, armContribution,
 dexBonus, general58, area58, skill58, sacrificeAbilityPower, battlePresence, symbiosis } = playerStats.createPlayerStats(playerContext, {
 ATTR, WEAP, ARM, effectiveAttr, hasTalent, adapted, combatRank, weapon32, relicCap,
 offhandItem, equipLv, echoRank, hasRelic, talRank, rank, earthGuard, distCount,
 distMoveCut, acR, acFade, alive, distance, contactBasic, power45, zone31,
 scaleArm, spellAdjustment, equippedRelicDefs, isArea58
});

const classMigrations = saveClassMigrations.createClassMigrations({
    hasTalent, DIST_ALL, NORMAL_ALL, DIST_TAL, NORMAL_TAL, CJ_SPEC, specs, EV_SKILLS, EV_TAL,
    trimWisdom, evNumb, evDebt, ARC, AC_TAL, ECHO_PASSIVES, WEAP, getStats, wisdomFree,
});
const equipmentMigrations = saveEquipmentMigrations.createEquipmentMigrations({
    oldCost55, COSTS_55, hasLearned, ARM, THROW_SKILLS, wildAmmoName, round58,
});
const { migrateLegacyAruspiceWildTalents, distMigrate, migrateFireStandard0103, migrateWildStandard0110, stormMigrate, evMigrate, ev107Normalize, acMigrate, ecoMigrate } = classMigrations;
const { migrate55, migrate40, migrate58 } = equipmentMigrations;
const { initDisplayNames, initializeProgression, refreshNames64, migrateDex } = saveInitialization.createSaveInitialization({
    WEAP, PLAYER_PROGRESSION_RULES, chaosCount, markCount, getStats, effectiveAttr, hasTalent,
    combatRank, enforceHerbalLinks, CJ_SPEC, ITEMS, CJ_ITEMS, conjMastery, alive, OFFHAND, ARM,
    maxDur35, normalizeEquipment, rank, earthRank, AMMO_BAGS, bagLevel, wildArmorInit,
    normInitEnemy, distBoss, waterRank, auraContext, bonus47, roll51, clearPhysical,
    grantPhysical, evStrikeRank, convert46, learnEnemySkills, types50, colors50, C, profile50,
    relicSystem, bookSystem, traitSystem, rewardSystem, ATTR, classMigrations,
    equipmentMigrations,
});

const { validImport, validLearned, validTalentId } = saveValidation.createSaveValidation(
 sessionContexts.persistence,{
    C, MAPS, ATTR, weaponClassOK, strengthUsed, strengthTotal, effectiveAttr, combatRank,
    hasTalent, ARM, relicCap, REL, WEAP, equipCap, S, ITEMS, CJ_ITEMS, valid52, OFFHAND,
    AMMO_BAGS, TAL, skillPool, maxSkill26, rank, ULT, BA25, EN37, wisdomFree, hasLearned,
    validSpecs, distMigrate, migrateFireStandard0103, migrateWildStandard0110, stormMigrate, evMigrate, acMigrate,
    ecoMigrate, migrateDex, auraContext, migrate40, migrate55, relicSystem, bookSystem,
    traitSystem,
});
let {save,load,openCampaign,importCampaign}=saveSession.createSaveSession({
 getSession:()=>({state:sessionContexts.persistence.state,slot:sessionContexts.persistence.slot,
  expedition:sessionContexts.persistence.expedition,desktopActive:!!sessionContexts.presentation.desktop,
  creating:sessionContexts.persistence.creating}),
 getRepository:()=>sessionState.desktop.repo,getStorage:platform.getStorage,makeId:platform.makeId,
 maps:MAPS,initState,validImport,syncPartyAura,ecoRestore,resolveResonance,checkLinks,report:message=>sessionState.desktop?.shell.report(message)
});
const {combatHealingSystem,combatDamageSystem,combatPeriodicSystem,combatStatusSystem,
 combatDispelSystem,enemyAISystem}=createCombatSupportSystems(sessionContexts,{
 alive, getStats, normMax, talRank, activeHerbal, log, echoRank, addRenew, addRejuv, distance,
 presenceHit, ARM, adapted, protect26, earthBearReduction, guard44, current, hasOffShield,
 offhandItem, evShieldAbsorb, shareDamage, reprisal, evPreserve, earthLastStand, releaseBrokenResonance:masteryEther.releaseBroken,
 restore, lastFlower, enforceHerbalLinks,radiationDeath:radianceTechniques.expansion.onDeath, wildArmorInit, wildDeath, normRank, distDeath, evOwner,
 evRank, evMap, acR, acRecover, earnIra, reactiveIra, combatRank, secondWind, syncPartyAura, immune31, explode38,
 rank, normEnemy, channel40, normalThrow, near62, venom63, owner63, guard63, foes62, trait62,
 normEnemyDamage, attack57, enemyMove, recover61, damage, woundTick, evTick, evMastery, fireRank, fireSplash,
 wildRank, battleReward, earthRank, airEnemyTick, burn44, tick40, rendTick, radEnd, conjurerBurnEnd,
 wildEndEffects, distProgress, evEndEffects, tick63, wear62, mine62, distCount, distOwner, distRank,
 distClamp, S, isUlt, close62, once62, THROW_ITEMS, THROW_SKILLS, free, reachable, enemyRange,
 enemyBudget33, enemyTravel, herbalCell61, wounded61, party62, child63, chooseEnemyTarget,
 challenged, evImmobile, evAnchor, anchored38, distBoss, remove38, spent57, calmValue, enemyAirWeak,
 fearCut, normEnemyCast, normInitEnemy, normTrigger, hit62, impact61, pullVines, name61, step62,
 crystal62, burn63, spawn63, bonus35, aura57, interceptAttack, territoryIntercept, preparedCounter,
 earthRetaliate, wildSpinesAttack, evOffense, start57, clawEnd, evPossessedTurn, furyTurn, device62,
 setAttackShieldOwner:owner=>{sessionState.evAttackShieldOwner=owner},
 onCombatActor:(game,actor,label)=>sessionState.desktop?.combat.actor(game,actor,label),
 onCombatLabel:(game,actor,label)=>sessionState.desktop?.combat.label(game,actor,label)
});

const characterOperations = characterActions.createCharacterActions({
  WEAP, FIRE_SKILLS, AIR_SKILLS, WATER_SKILLS, EARTH_SKILLS,
  WILD_SKILLS, FROST_SKILLS, ELECTRIC_SKILLS, NORMAL_SKILLS, DIST_SKILLS, CJ_SPEC,
  rank:(...a)=>rank(...a), canRank:(...a)=>canRank(...a),
  wisdomFree:(...a)=>wisdomFree(...a), skillCost:(...a)=>skillCost(...a),
  talentLevelMet:(p,k)=>progressionRules.levelMet(p,'talent',k),
  hasCatalogKey:(kind,key)=>Object.hasOwn(kind==='skill'?S:TAL,key),
  freeElement:(...a)=>freeElement(...a), trimWisdom, talentOptions:(...a)=>talentOptions(...a),
  canOffhand, gearLegal, gearValue, normalizeEquipment,
  spendTalentPoint:(p,k)=>{
    const learned=playerProgression.spendTalentPoint(p,k,canTalent);
    if(learned&&k==='wild'&&p.cls==='conjurador'&&sessionState.state)sessionState.state.wildStandard0110=true;
    return learned;
  }
});
const campOperations=campActions.createCampActions({
 ITEMS,ARM,REL,WEAP,AMMO_BAGS,canWeapon,canArmor,relicCap,
 addRelic:(game,key)=>relicSystem.addRelic(game,key),talentOptions:p=>talentOptions(p),canTalent:(...a)=>canTalent(...a)
});

const presentation=createPresentation({
 platform,sessionState,sessionContexts,combatClassContext,
 domain:{
    partyAuraKeys, getStats, alive, masteryHeal, burnText, chaosCount, chaosChance, rank,
    talRank, evMastery, evNumb, evDebt, acVisionRange, acRawMove, acStarCount, acFade, rawFlesh,
    sacrificeBonus, sacrificeAbilityPower, symbiosis, swap29, echoRank, adapted, freePath, battlePresence, partyAura,
    iraRank, radius26, protect26, acR, rate35, scale41, cap45, boost44, hook38, combatRank,
    focusLimit, comboReady, markCount, conjMaintenanceUnits, activeHerbal, distance, herbalLimit,
    enemyMove, attack57, enemyRange, enemyBudget33, offhandItem, strengthUsed, owner63, aura57,
    name61, current, evBonus, hasTalent, freeEchoRest, normalizeEquipment, trimWisdom,
    acStarReady, adaptationFree, airLimit, allocate, allUnits, canWeapon, challenged, chaosRisk,
    chosenHead, clawCount, defaultWeapon, distCount, distExtra, earthBearReduction, earthGuard,
    echoStarReady, ecoRanks, endTurn, face29, greatClawCount, hasLearned, hasOffShield,
    headLimit, headRange, headsOf, herbalBreaksAt, initialTalent, initState, isUlt, itemUse, itemEffect, preferenceHero, combatPreference, basicAttack, CJ_ITEMS, itemAllowed,
    load, normFV, painCount, pendingReserved, petActions, petElements, petRemaining, reload35,
    remaining, selectBattleAction, start, stormAmmo, stormAmmoNeeded, stormDragon, useConjItem,
    validImport, vineBound, wildBladePreview, wildNeuroTotal, wildPoisonTotal,
    zeroAttrs, zone31, canUseBeggarCore, skillDef, at, valid, openCampaign, importCampaign,
    buildProgression, wisdomFree, equipmentBonus, traitAttribute, conjMastery, devotionRest, cjAdaptBonus, synergy,
    BA25, EN37, skillPool, wisdom, skillCost, canRank, rankedFVCost, skillDescription,
    rangePreview, freeElement, specs, RT, EV_TAL, talentOptions, canTalent, specLimit, stormRank,
    strengthTotal, strengthFree, gearValue, pieceCost55, weaponPower, scaleArm, weaponClassOK,
    gearLegal, equippedRelicDefs, canOffhand, equipCap, equipLv, canUpgrade, gearPrice, relicCap,
    characterOperations, campOperations, upgradeGear, allocateUpgradePoint, startingAmmo, log,
    relicDefinition, relicRecord, equipRelic, unequipRelic, bookResult, addBook,
    progressionClamp, traitCounts, newEncounter,
    get render(){return render},
    get save(){return save},
    get act(){return act}
 }
});
const startApp=services=>presentation.mount(services);

const context={
  get state(){return sessionState.state}, get mode(){return sessionState.mode},
  get selected(){return sessionState.selected}, get creating(){return sessionState.creating},
  startApp, current, alive, skillDef, selectBattleAction,
  get basicAttack(){return basicAttack},
  valid:(...args)=>valid(...args), canUseSkill:(...args)=>canUseSkill(...args),
  render:()=>render(), save:()=>save(), act:(x,y)=>act(x,y), endTurn:()=>endTurn()
};
const getInternal=()=>({
  combatClassContext,viewContext:presentation.viewContext,
  get draft(){return sessionState.draft},set draft(value){sessionState.draft=value},
  get render(){return render},set render(value){render=value},
  get save(){return save},set save(value){save=value},
  buildProgression,campOperations,characterOperations,
  addRelic,advancedAct,basicWeaponPower,canUseBeggarCore,emitRelicEvent,equipRelic,spend,
  addBook,awardCombatReward,hasRelic,relicRemovalBlock,unequipRelic,updateTraitChoices,
  bagLevel,refillAmmo,spellAdjustment,startingAmmo,pieceCost55,attrLabel:presentation.attrLabel,traitAttribute,allocateUpgradePoint,
  beginTurn,beginHero62,endHero62,end62,clawEnd,expireRejuv,renewEnd,wildEndEffects,
  assignEnemies50,learnEnemySkills,newEncounter,generate52,profile50,valid52,enemyRules,
  aura57,init57,order51,start57,start61,start62,start63,release57,enemies51,
  cast61,cast62,cast63,guard63,bonus61,device62,mine62,spawn63,step62,impact61,
  chooseEnemyTarget,shoot33,offhandItem,scaleArm,strengthUsed,weaponClassOK,validTalentId,validLearned,migrateLegacyAruspiceWildTalents
});
return {context,getInternal};
}
