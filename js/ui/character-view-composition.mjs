// Construye las vistas y eventos de personajes. Las mutaciones llegan como operaciones inyectadas.
import {createAttributeViews} from './attributes.mjs';
import {createBuildAdvice,NO_BUILD_ADVICE} from './build-advice.mjs';
import {createSkillViews} from './skills.mjs';
import {createTalentViews} from './talents.mjs';
import {createEquipmentViews} from './equipment.mjs';
import {createLegacyNavigation} from './legacy-navigation.mjs';
import {createCharacterEvents} from './character-events.mjs';

export function createCharacterPresentation({
  ATTR, ADESC, equipmentBonus, traitAttribute, getStats, masteryHeal, conjMastery, remaining,
  evMastery, acStarCount, talRank, devotionRest, cjAdaptBonus, partyAura, synergy, S, BA25, EN37,
  ULT, skillPool, wisdomFree, wisdom, rank, skillCost, canRank, isUlt, rankedFVCost,
  skillDescription, rangePreview, freeElement, specs, TAL, RT, SIGN, EV_TAL, talentOptions,
  initialTalent, hasTalent, canTalent, specLimit, stormRank, WEAP, ARM, OFFHAND, WREQ, WEAPON_ATTRS,
  getPickerState, getState, strengthUsed, strengthTotal, strengthFree, gearValue, pieceCost55,
  weaponPower, scaleArm, esc, weaponClassOK, gearLegal, offhandItem, canOffhand, equippedRelicDefs,
  equipCap, equipLv, canUpgrade, gearPrice, relicCap, C, playerProgression, getDocument, getDraft,
  portrait, hasLearned, getWindow, characterOperations, setup, save, camp, observe, buildProgression
}) {
  const advice=buildProgression?createBuildAdvice({progression:buildProgression,escape:esc,
   owns:(p,kind,key)=>kind==='skill'?rank(p,key)>0:hasTalent(p,key)}):NO_BUILD_ADVICE;
  const {attrLabel,masteryDesc,previewStats,allocationUI}=createAttributeViews({
   ATTR,ADESC,equipmentBonus:(...a)=>equipmentBonus(...a),traitAttribute:(...a)=>traitAttribute(...a),
   getStats:p=>getStats(p),masteryHeal:p=>masteryHeal(p),conjMastery:p=>conjMastery(p),remaining:p=>remaining(p),
   evMastery:p=>evMastery(p),acStarCount:p=>acStarCount(p),talRank:(...a)=>talRank(...a),devotionRest:p=>devotionRest(p),
   cjAdaptBonus:(...a)=>cjAdaptBonus(...a),partyAura:(...a)=>partyAura(...a),synergy:(...a)=>synergy(...a)
  });

  const {wisdomUI}=createSkillViews({
   advice,
   S,BA25,EN37,ULT,
   skillPool:p=>skillPool(p),wisdomFree:p=>wisdomFree(p),wisdom:p=>wisdom(p),
   rank:(...a)=>rank(...a),maxRank:k=>buildProgression?.maxRank?.(k)??5,skillCost:(...a)=>skillCost(...a),canRank:(...a)=>canRank(...a),isUlt:k=>isUlt(k),
   rankedFVCost:(...a)=>rankedFVCost(...a),skillDescription:(...a)=>skillDescription(...a),
   rangePreview:(...a)=>rangePreview(...a),freeElement:(...a)=>freeElement(...a),specs:p=>specs(p)
  });

  const {talentUI}=createTalentViews({advice,levelMet:(p,k)=>buildProgression?.levelMet(p,'talent',k)??true,TAL,RT,SIGN,EV_TAL,talentOptions:(...a)=>talentOptions(...a),initialTalent:(...a)=>initialTalent(...a),hasTalent:(...a)=>hasTalent(...a),canTalent:(...a)=>canTalent(...a),specs:(...a)=>specs(...a),specLimit:(...a)=>specLimit(...a),stormRank:(...a)=>stormRank(...a)});
  const {equipmentText,gearSlotInfo,equipmentPicker,gearControls}=createEquipmentViews({
   ATTR,WEAP,ARM,OFFHAND,WREQ,WEAPON_ATTRS,getPickerState:()=>getPickerState(),getState,
   strengthUsed:(...a)=>strengthUsed(...a),strengthTotal:(...a)=>strengthTotal(...a),strengthFree:(...a)=>strengthFree(...a),
   gearValue,pieceCost55,weaponPower:(...a)=>weaponPower(...a),scaleArm,esc,weaponClassOK,gearLegal,getStats:p=>getStats(p),
   offhandItem:(...a)=>offhandItem(...a),canOffhand,equippedRelicDefs:(...a)=>equippedRelicDefs(...a),
   equipCap:(...a)=>equipCap(...a),equipLv:(...a)=>equipLv(...a),canUpgrade:(...a)=>canUpgrade(...a),gearPrice:(...a)=>gearPrice(...a),relicCap:(...a)=>relicCap(...a)
  });
  const {renderCharacterNavigation}=createLegacyNavigation({
   C,playerProgression,getDocument,getDraft,getState,
   remaining:(...a)=>remaining(...a),wisdomFree:(...a)=>wisdomFree(...a),
   initialTalent:(...a)=>initialTalent(...a),portrait:(...a)=>portrait(...a),
   esc,hasLearned:(...a)=>hasLearned(...a),getWindow
  });
  const {bindWisdom,bindTalents,bindEquipmentExtra}=createCharacterEvents({
    picker:getPickerState(), actions:characterOperations,
    getDocument, getDraft, getState,
    setup:(...a)=>setup(...a), save:(...a)=>save(...a), camp:(...a)=>camp(...a), observe,
    gearSlotInfo, gearValue, weaponHands:p=>WEAP[p.weapon][3]
  });
  return {
    attrLabel, masteryDesc, previewStats, allocationUI, wisdomUI, talentUI, equipmentText,
    equipmentPicker, gearControls,
    renderCharacterNavigation, bindWisdom, bindTalents, bindEquipmentExtra
  };
}
