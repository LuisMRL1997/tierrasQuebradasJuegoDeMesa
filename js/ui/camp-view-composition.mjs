// Composición del refugio; las reglas de campaña se reciben como operaciones.
import {createCampView} from './camp.mjs';
import {createCampPartyView} from './camp-party.mjs';
import {createCampShopView} from './camp-shop.mjs';
import {createCampInventoryView} from './camp-inventory.mjs';

export function createCampPresentation({
  $, getState, getDocument, camp, save, campOperations, esc, setTab, setRelicMessage, C, ATTR,
  getStats, portrait, masteryHeal, conjMastery, masteryDesc, attrLabel, wisdomUI, talentUI,
  equipmentPicker, gearControls, upgradeGear, allocateUpgradePoint, bindTalents, bindWisdom,
  bindEquipmentExtra, renderCharacterNavigation, ITEMS, THROW_ITEMS, AMMO_BAGS, ARM, COSTS_55, REL,
  STORE_RELIC_KEYS, equipmentText, startingAmmo, log, BOOKS, TRAITS, PLAYER_PROGRESSION_RULES,
  traitSystem, relicCap, relicDefinition, equippedRelicKeys, relicRecord, equipRelic, unequipRelic,
  bookResult, addBook, progressionClamp, traitCounts, getRelicMessage, confirm, MAPS, getTab,
  setMode, newEncounter, setup, exportSave, relabel, campContext, leaveCamp
}) {
  const campServices={
   $,getState,getDocument,refresh:camp,save:(...a)=>save(...a),
   actions:campOperations,esc,setTab,setRelicMessage
  };
  const renderParty=createCampPartyView({
   ...campServices,C,ATTR,getStats,portrait,masteryHeal,conjMastery,masteryDesc,attrLabel,wisdomUI,talentUI,equipmentPicker,gearControls,
   upgradeGear,allocateUpgradePoint,bindTalents,bindWisdom,bindEquipmentExtra,renderCharacterNavigation
  });
  const renderShop=createCampShopView({
   ...campServices,ITEMS,THROW_ITEMS,AMMO_BAGS,ARM,COSTS_55,REL,STORE_RELIC_KEYS,equipmentText,startingAmmo:(...a)=>startingAmmo(...a),log
  });
  const renderProgression=createCampInventoryView({
   ...campServices,REL,BOOKS,ATTR,TRAITS,PLAYER_PROGRESSION_RULES,traitSystem,relicCap,relicDefinition,equippedRelicKeys,relicRecord,
   equipRelic,unequipRelic,bookResult,addBook,progressionClamp,traitCounts,getRelicMessage,confirm
  });
  const renderCamp=createCampView({
   ...campServices,MAPS,getTab,setMode,newEncounter:()=>newEncounter(),setup:()=>setup(),
   exportSave,renderParty,renderShop,renderProgression,relabel,campContext,leaveCamp
  });
  return {renderCamp,renderParty,renderShop,renderProgression};
}
