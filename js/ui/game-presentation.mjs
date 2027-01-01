// Montaje y composición de todas las vistas de una sesión.
// El motor inyecta los puertos de dominio; este módulo no importa su raíz de composición.
import { createCampPresentation } from './camp-view-composition.mjs';
import { createCharacterPresentation } from './character-view-composition.mjs';
import { createViewContext } from './view-context.mjs';
import { heroPortrait } from './hero-portraits.mjs';
import { composeBattleRenderer } from './battle-render-pipeline.mjs';
import { renderBattleScene } from './battle-scene.mjs';
import { renderLegacyCreatorView, addLegacyImportView } from './legacy-creator-view.mjs';
import { renderEnemyStatusPanel, renderEchoStatus, renderEarthStatus, renderDistortionStatus, renderArcaneStatus } from './combat-panels.mjs';
import { renderEnemyDetail, renderEnemyRoster, renderInitiative } from './combat-info.mjs';
import { renderUnitCard } from './unit-card.mjs';
import { renderManual } from './manual.mjs';
import { gameOverExits, gameOverSummary, showGameOver } from './game-over.mjs';
import { campRedirect } from './campaign-entry.mjs';
import { combatMarkers } from './combat-markers.mjs';
import { renderCombatTiles, bindCombatTiles } from './combat-tiles.mjs';
import { combatOverlays } from './combat-overlays.mjs';
import { relabelSkillPointText, createViewRenderer } from './navigation.mjs';
import { createSessionPresentation } from './session-presentation.mjs';
import { PORTRAITS, C, ATTR, S, WEAP, MAPS } from '../data/catalogs.mjs';
import { ADESC } from '../data/attributes.mjs';
import { PLAYER_PROGRESSION_RULES } from '../data/player-progression.mjs';
import { SIGN, ULT } from '../data/class-catalog.mjs';
import { TAL } from '../data/talents.mjs';
import { REL, STORE_RELIC_KEYS } from '../data/relics.mjs';
import { BOOKS, TRAITS } from '../data/progression.mjs';
import { ITEMS } from '../data/items.mjs';
import { THROW_ITEMS, AMMO_BAGS } from '../data/throwables.mjs';
import { WREQ, WEAPON_ATTRS } from '../data/weapons.mjs';
import { OFFHAND } from '../data/offhands.mjs';
import { ARM } from '../data/armor.mjs';
import { COSTS_55 } from '../data/equipment-progression.mjs';
import { enchants32 } from '../data/classes/encantador/abilities.mjs';
import { ENEMY_COLORS as colors50, ENEMY_ARCHETYPES as types50 } from '../data/enemies.mjs';
import { FAMILIARS as specs57, MASTERY_LABELS as labels57 } from '../data/enemy-repertoires.mjs';
import * as traitSystem from '../systems/traits.mjs';
import * as relicSystem from '../systems/relics.mjs';
import * as playerProgression from '../systems/player-progression.mjs';
import {serializeCampaign} from '../systems/save-session.mjs';

export function createGamePresentation({platform, sessionState, sessionContexts, combatClassContext, domain}) {
  const {
    partyAuraKeys, getStats, alive, masteryHeal, burnText, chaosCount, chaosChance, rank,
    talRank, evMastery, evNumb, evDebt, acVisionRange, acRawMove, acStarCount, acFade, rawFlesh,
    sacrificeBonus, sacrificeAbilityPower, symbiosis, swap29, echoRank, adapted, freePath, battlePresence, partyAura,
    iraRank, radius26, protect26, acR, rate35, scale41, cap45, boost44, hook38, combatRank,
    focusLimit, comboReady, markCount, conjMaintenanceUnits, activeHerbal, distance, herbalLimit,
    enemyMove, attack57, enemyRange, enemyBudget33, offhandItem, strengthUsed, owner63, aura57,
    name61, current, evBonus, hasTalent, freeEchoRest, normalizeEquipment, trimWisdom,
    acStarReady, adaptationFree, airLimit, allocate, allUnits, canWeapon, challenged, chaosRisk,
    chosenHead, clawCount, defaultWeapon, distCount, distExtra, earthBearReduction, earthGuard,
    buildProgression, echoStarReady, ecoRanks, endTurn, face29, greatClawCount, hasLearned, hasOffShield,
    headLimit, headRange, headsOf, herbalBreaksAt, initialTalent, initState, isUlt, itemUse, itemEffect, preferenceHero, combatPreference,
    load, normFV, painCount, pendingReserved, petActions, petElements, petRemaining, reload35,
    remaining, selectBattleAction, start, stormAmmo, stormAmmoNeeded, stormDragon, useConjItem,
    validImport, vineBound, wildBladePreview, wildNeuroTotal, wildPoisonTotal,
    zeroAttrs, zone31, canUseBeggarCore, skillDef, basicAttack, at, valid, openCampaign, importCampaign,
    wisdomFree, equipmentBonus, traitAttribute, conjMastery, devotionRest, cjAdaptBonus, synergy,
    BA25, EN37, skillPool, wisdom, skillCost, canRank, rankedFVCost, skillDescription,
    rangePreview, freeElement, specs, RT, EV_TAL, talentOptions, canTalent, specLimit, stormRank,
    strengthTotal, strengthFree, gearValue, pieceCost55, weaponPower, scaleArm, weaponClassOK,
    gearLegal, equippedRelicDefs, canOffhand, equipCap, equipLv, canUpgrade, gearPrice, relicCap,
    characterOperations, campOperations, upgradeGear, allocateUpgradePoint, startingAmmo, log,
    relicDefinition, relicRecord, equipRelic, unequipRelic, bookResult, addBook,
    progressionClamp, traitCounts, newEncounter,
  }=domain;
  const $=selector=>platform.document.querySelector(selector);
  const esc=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const render=(...args)=>domain.render(...args);
  const save=(...args)=>domain.save(...args);

  function portrait(p){if(p.wolf)return '🐺';if(p.tiger)return '🐅';if(p.bear)return '🐻';return C[p.cls]?heroPortrait(p,esc):'✦'}
  function renderLegacyCreator(){return renderLegacyCreatorView(viewContext)}
  function showUnit(p,active){
   return renderUnitCard(p,active,{state:sessionState.state,C,ATTR,S,enchants32,partyAuraKeys,getStats,alive,portrait,esc,
    herbalMaintenanceBadge,conjMaintenanceBadge,masteryHeal,effectBadges,burnText,chaosCount,chaosChance,rank,talRank,
    evMastery,evNumb,evDebt,acVisionRange,acRawMove,acStarCount,acFade,rawFlesh,sacrificeBonus,sacrificeAbilityPower,symbiosis,swap29,echoRank,adapted,
    freePath,battlePresence,partyAura,iraRank,radius26,protect26,acR,rate35,scale41,cap45,boost44,hook38,combatRank,focusLimit,comboReady});
  }
  let progress;
  // Creador, refugio, menú y progreso de la campaña local, según lo que se acaba de pintar.
  function announce(){
   const view=platform.document.defaultView;
   const audio=view?.tqAudio;
   if(!audio||platform.document.documentElement.dataset.audioRemote)return;
   const creating=platform.document.querySelector('.creator-step-body');
   const phase=sessionState.state?.phase;
   const inRefuge=sessionState.mode==='camp'&&(phase==='camp'||phase==='victory');
   const screen=inRefuge?'safe':'menu';
   const heroIndex=sessionState.desktop?.creator?.hero??0;
   audio.music.showScreen(creating?{name:'creator',cls:sessionState.draft?.[heroIndex]?.cls}:{name:screen});
   if(creating)progress?.reset();
   else observeProgress();
  }
  // También lo piden los cambios de ficha que repintan el panel sin pasar por «render».
  function observeProgress(){
   const audio=platform.document.defaultView?.tqAudio;
   if(!audio||platform.document.documentElement.dataset.audioRemote)return;
   progress??=audio.observer();
   if(sessionState.state)progress.observe(sessionState.state,{id:sessionState.slot});
   else progress.reset();
  }
  function renderBase(){
   if(!sessionState.state){setup();return}
   if(sessionState.state.phase==='camp'){camp();return}
   sessionState.mode=sessionState.state.phase==='battle'?'battle':'result';
   if(sessionState.mode==='result'){result();return}
   return renderBattleScene(viewContext);
  }
  function rules(){
   sessionState.lastMode=sessionState.mode;sessionState.mode='rules';
   renderManual({$,document:platform.document,S,ATTR,ADESC,close:()=>{if(sessionState.lastMode==='setup')setup();else render()}});
   relabelSkillPointText($('#app'));
  }
  // Un panel ajeno al refugio puede recibir los refrescos de las vistas que reutiliza.
  let panel=null;
  function camp(){return panel?panel():renderCamp()}
  const result=camp;
  function exportSave(){platform.download(serializeCampaign(sessionState.state),'tierras-quebradas-partida.json')}
  function addLegacyImportControl(){return addLegacyImportView(viewContext)};
  function effectBadges(p){return `${markCount(p)?` <span class="badge chaos-mark" title="Marca de Disformidad: sin efecto adicional por ahora; se disipa con Purga o al terminar el encuentro">Disformidad ×${markCount(p)}</span>`:''}`+`${p.wolf?' <span class="badge">Licantropía</span>':''}${p.seed?' <span class="badge">Semilla vital</span>':''}${Object.keys(p.thorns||{}).length?' <span class="badge">Espinas</span>':''}${p.subtle?' <span class="badge">Sutileza</span>':''}${p.renew?.length?` <span class="badge">Renovar ×${p.renew.length}</span>`:''}${p.rejuv?.length?` <span class="badge">Rejuvenecimiento +${p.rejuv.length}</span>`:''}`}
  function conjMaintenanceBadge(p){
   if(!alive(p)||p.cls!=='conjurador'||sessionState.state?.phase!=='battle')return '';
   const count=conjMaintenanceUnits(p).length;if(!count)return '';
   const st=getStats(p),next=Math.min(st.fv,p.fv+st.regen),risk=Math.max(0,count-next);
   return `<span class="badge ${risk?'chaos-mark':''}" title="Cada criatura exige 1 FV disponible al inicio de tu próximo turno, después de la regeneración. No consume FV. Se conserva primero el familiar principal.">Invocaciones: ${count} · FV al inicio: ${next}${risk?' · En riesgo: '+risk:''}</span>`;
  }
  function herbalMaintenanceBadge(p){
   const f=activeHerbal(p);if(!f)return '';
   const st=getStats(p),photo=talRank(p,'photosynthesis')&&distance(p,f)===1?1:0,next=Math.min(st.fv,p.fv+st.regen+photo),risk=next<1;
   return ` <span class="badge ${risk?'chaos-mark':'herb-info'}" title="Herbal necesita 1 FV disponible al inicio del turno tras Espíritu y Fotosíntesis. No consume FV.">✿ Herbal: ${distance(p,f)}/${herbalLimit(p)} cas. · FV al inicio: ${next}${risk?' · En riesgo':''}</span>`;
  }
  function border50(e){if(e.pet57)return ';border:3px dashed '+colors50.conjurador;
   return types50[e.archetype]&&colors50[e.enemyClass]?';border:3px solid '+colors50[e.enemyClass]+';box-shadow:0 0 0 1px #98a2ad':''
  }
  function icon50(e){if(e.kind63)return e.kind63==='head'?'🐉':e.kind63==='bug'?'🪲':'👹';if(e.stationary62)return "⚙";if(e.skeleton62)return "☠";if(e.plant61)return "✿";if(e.pet57)return specs57[e.pet57][2];
   const t=types50[e.archetype];
   return t?`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${t[3]}"/></svg>`:(e.range>1?'➶':'✕')
  }
  function detail50(e){return renderEnemyDetail(e,{types50,enemyMove})}
  function roster50(){return renderEnemyRoster({state:sessionState.state,alive,types50,colors50,icon50,esc,attack57,enemyRange,enemyMove,enemyBudget33,offhandItem,strengthUsed,WEAP,ARM,THROW_ITEMS,owner63,describe61,labels57,aura57,S})}
  function strip51(){return renderInitiative({state:sessionState.state,current,alive,esc})}
  function evLabel(p){
   let text=' · Físicas '+(p.physical59||0);
   if(p.auxAmmoActions)text+=' · Arrojadizas '+p.auxAmmoActions;
   if(evBonus(p,'move'))text+=' · Mover +1';
   if(hasTalent(p,'baPower3'))text+=' · Potencia física '+(p.talTurn?.powerCount||0)+'/3';
   if(freeEchoRest(p))text+=' · Descanso gratis';
   if(p.ecoSelfActive)text+=' · Alter ego';
   return text
  }
  function describe61(e){
   const r=e.rad61;
   if(e.plant61)return 'Herbal · cura 1 PS a un aliado cercano';
   if(!r)return '';
   return r.skills.map(k=>name61(k)+(r.spent.includes(k)?' (usada)':'')).concat(e.archetype==='devastador'?['Carne viva']:[],r.form?[name61(r.form)]:[]).join(' · ')
  }
  function setup(view='root'){
   if(sessionState.desktop){
    if(sessionState.creating)showCreator();
    else showLibrary(view);
    return;
   }
   sessionState.draft.forEach(p=>{normalizeEquipment(p);trimWisdom(p)});
   renderLegacyCreator();
   addLegacyImportControl();
   renderCharacterNavigation(true);
   relabelSkillPointText($('#app'));
  }
  const viewContext=createViewContext(combatClassContext,{
   get $(){return $},
   get acAmmo(){return sessionState.acAmmo}, set acAmmo(value){sessionState.acAmmo=value},
   get acDirection(){return sessionState.acDirection}, set acDirection(value){sessionState.acDirection=value},
   get acFade(){return acFade},
   get acStarReady(){return acStarReady},
   get act(){return domain.act},
   get adaptationFree(){return adaptationFree},
   get airLimit(){return airLimit},
   get alert(){return platform.alert},
   get allocate(){return allocate},
   get allocationUI(){return allocationUI},
   get allUnits(){return allUnits},
   get bindCombatTiles(){return bindCombatTiles},
   get bindEquipmentExtra(){return bindEquipmentExtra},
   get bindTalents(){return bindTalents},
   get bindWisdom(){return bindWisdom},
   get border50(){return border50},
   get burnText(){return burnText},
   get C(){return C},
   get camp(){return camp},
   get canWeapon(){return canWeapon},
   get challenged(){return challenged},
   get chaosRisk(){return chaosRisk},
   get chosenHead(){return chosenHead},
   get clawCount(){return clawCount},
   get clearTimeout(){return platform.cancelSchedule},
   get combatMarkers(){return combatMarkers},
   get combatOverlays(){return combatOverlays},
   get defaultWeapon(){return defaultWeapon},
   get desktop(){return sessionState.desktop},
   get detail50(){return detail50},
   get distCount(){return distCount},
   get distExtra(){return distExtra},
   get document(){return platform.document},
   get draft(){return sessionState.draft},
   get earthBearReduction(){return earthBearReduction},
   get earthGuard(){return earthGuard},
   get echoStarReady(){return echoStarReady},
   get ecoRanks(){return ecoRanks},
   get endTurn(){return endTurn},
   get equipmentPicker(){return equipmentPicker},
   get esc(){return esc},
   get evBonus(){return evBonus},
   get evLabel(){return evLabel},
   get evWallAxis(){return sessionState.evWallAxis}, set evWallAxis(value){sessionState.evWallAxis=value},
   get face29(){return face29},
   get greatClawCount(){return greatClawCount},
   get hasLearned(){return hasLearned},
   get hasOffShield(){return hasOffShield},
   get headLimit(){return headLimit},
   get headRange(){return headRange},
   get headsOf(){return headsOf},
   get herbalBreaksAt(){return herbalBreaksAt},
   get icon50(){return icon50},
   get initialTalent(){return initialTalent},
   get initState(){return initState},
   get isUlt(){return isUlt},
   get ITEMS(){return ITEMS},
   get itemUse(){return itemUse},
   get itemEffect(){return itemEffect},
   get preferenceHero(){return preferenceHero},
   get combatPreference(){return combatPreference},
   get load(){return load},
   get MAPS(){return MAPS},
   get mode(){return sessionState.mode}, set mode(value){sessionState.mode=value},
   get normalizeEquipment(){return normalizeEquipment},
   get normFV(){return normFV},
   get painCount(){return painCount},
   get pendingReserved(){return pendingReserved},
   get petActions(){return petActions},
   get petElements(){return petElements},
   get petRemaining(){return petRemaining},
   get portrait(){return portrait},
   get PORTRAITS(){return PORTRAITS},
   get reload35(){return reload35},
   get remaining(){return remaining},
   get renderArcaneStatus(){return renderArcaneStatus},
   get renderCombatTiles(){return renderCombatTiles},
   get basicAttack(){return basicAttack},
   get renderDistortionStatus(){return renderDistortionStatus},
   get renderEarthStatus(){return renderEarthStatus},
   get renderEchoStatus(){return renderEchoStatus},
   get renderEnemyStatusPanel(){return renderEnemyStatusPanel},
   get restAction(){return sessionState.restAction},
   get roster50(){return roster50},
   get selectBattleAction(){return selectBattleAction},
   get setTimeout(){return platform.schedule},
   get setup(){return setup},
   get showUnit(){return showUnit},
   get start(){return start},
   get state(){return sessionState.state}, set state(value){sessionState.state=value},
   get stormAmmo(){return stormAmmo},
   get stormAmmoNeeded(){return stormAmmoNeeded},
   get stormDragon(){return stormDragon},
   get strip51(){return strip51},
   get talentUI(){return talentUI},
   get trimWisdom(){return trimWisdom},
   get useConjItem(){return useConjItem},
   get validImport(){return validImport},
   get vineBound(){return vineBound},
   get wildBladePreview(){return wildBladePreview},
   get wildNeuroTotal(){return wildNeuroTotal},
   get wildPoisonTotal(){return wildPoisonTotal},
   get wisdomUI(){return wisdomUI},
   get zeroAttrs(){return zeroAttrs},
   get zone31(){return zone31},
  });
  const battleRenderer=composeBattleRenderer(renderBase,viewContext);
  const paintView=createViewRenderer(battleRenderer,()=>({
   $,mode:sessionState.mode,desktop:sessionState.desktop,state:sessionState.state,
   selected:sessionState.selected,current,canUseBeggarCore,
   getStats,skillDef,skillDescription,render:domain.render,at,valid,exportSave,
   showUnit, objective: MAPS[sessionState.state?.stage]?.title, isUlt, evBonus, evNumb, ecoRanks, specs,
   queries: viewContext, towPath38: domain.towPath38,
   ITEMS,CJ_ITEMS:viewContext.CJ_ITEMS,itemAllowed:viewContext.itemAllowed,
   itemEffect,itemUse,useConjItem,selectBattleAction,preferenceHero,combatPreference,
   skillCategories:key=>buildProgression.categories('skill',key)
  }));
  const makeApprentice=()=>({name:'Aprendiz',cls:'barbaro',portrait:1,level:1,weapon:0,attrs:zeroAttrs(),learned:{},talents:[]});
  const sessionPresentation=createSessionPresentation({
   $,document:platform.document,platform,session:sessionContexts.presentation,
   makeId:()=>platform.makeId(),maps:MAPS,portraits:PORTRAITS,escape:esc,
   openCampaign,importCampaign,resetBattle:()=>sessionState.desktop.battle.reset(),resetCreator:()=>sessionState.desktop.creator.reset(),
   clearReport:()=>sessionState.desktop.shell.report(''),report:message=>sessionState.desktop.shell.report(message),
   render,setup,camp,makeApprentice,onSetupShown:announce,
   normalizePlayer:player=>{normalizeEquipment(player);trimWisdom(player)},
   getCreatorOptions:()=>({party:sessionState.draft,classes:C,portraits:PORTRAITS,escape:esc,title:sessionState.expedition,
    refresh:()=>setup(),rename:value=>{sessionState.expedition=value},stats:getStats,points:wisdomFree,attributes:allocationUI,skills:wisdomUI,talents:talentUI,gear:equipmentPicker,
    allocate,resetAttrs:player=>{player.attrs=zeroAttrs()},changeClass:(player,cls)=>{player.cls=cls;player.portrait=1;player.learned={};player.talents=[];player.weapon=defaultWeapon(player)},
    missing:player=>buildProgression.creationIssues(player).map(issue=>[issue.step,issue.message]),
    warnings:player=>buildProgression.creationWarnings(player),
    bind:()=>{bindWisdom(true);bindTalents(true);bindEquipmentExtra(true)},add:()=>sessionState.draft.push(makeApprentice()),
    start:()=>{sessionState.expedition=sessionState.expedition.trim()||'Expedición de Cazal';sessionState.desktop.battle.reset();start();if(sessionState.state)sessionState.creating=false}}),
   save:()=>save(),rules
  });
  const {campContext,showLibrary,showCreator}=sessionPresentation;
  const {
   attrLabel, masteryDesc, previewStats, allocationUI, wisdomUI, talentUI, equipmentText,
   equipmentPicker, gearControls,
   renderCharacterNavigation, bindWisdom, bindTalents, bindEquipmentExtra
  }=createCharacterPresentation({
   ATTR, ADESC, equipmentBonus, traitAttribute, getStats, masteryHeal, conjMastery, remaining,
   evMastery, acStarCount, talRank, devotionRest, cjAdaptBonus, partyAura, synergy, S, BA25, EN37,
   ULT, skillPool, wisdomFree, wisdom, rank, skillCost, canRank, isUlt, rankedFVCost,
   skillDescription, rangePreview, freeElement, specs, TAL, RT, SIGN, EV_TAL, talentOptions,
   initialTalent, hasTalent, canTalent, specLimit, stormRank, WEAP, ARM, OFFHAND, WREQ, WEAPON_ATTRS,
   strengthUsed, strengthTotal, strengthFree, gearValue, pieceCost55, weaponPower, scaleArm, esc,
   weaponClassOK, gearLegal, offhandItem, canOffhand, equippedRelicDefs, equipCap, equipLv,
   canUpgrade, gearPrice, relicCap, C, playerProgression, portrait, hasLearned, characterOperations,
   buildProgression,
   setup, camp, observe:()=>observeProgress(),
   getPickerState:()=>sessionState.gearPickerState,
   getState:()=>sessionState.state,
   getDraft:()=>sessionState.draft,
   getDocument:()=>platform.document,
   getWindow:()=>platform.window,
   save:(...a)=>save(...a)
  });
  const {renderCamp,renderShop,renderProgression}=createCampPresentation({
   $, camp, campOperations, esc, C, ATTR, getStats, portrait, masteryHeal, conjMastery, masteryDesc,
   attrLabel, wisdomUI, talentUI, equipmentPicker, gearControls, upgradeGear, allocateUpgradePoint,
   bindTalents, bindWisdom, bindEquipmentExtra, renderCharacterNavigation, ITEMS, THROW_ITEMS,
   AMMO_BAGS, ARM, COSTS_55, REL, STORE_RELIC_KEYS, equipmentText, log, BOOKS, TRAITS,
   PLAYER_PROGRESSION_RULES, traitSystem, relicCap, relicDefinition, relicRecord, equipRelic,
   unequipRelic, bookResult, addBook, progressionClamp, traitCounts, MAPS, setup, exportSave,
   campContext,
   leaveCamp:state=>{
    const adventure=sessionState.desktop?.adventure;
    const redirect=campRedirect(adventure,state);
    if(redirect==='over'){
     $('#app').innerHTML='';
     showGameOver(platform.document,gameOverSummary(state,sessionState.expedition),gameOverExits(platform.document.defaultView));
     return true;
    }
    if(!redirect||save()===false)return false;
    adventure.enter(sessionState.slot);
    return true;
   },
   getState:()=>sessionState.state,
   getDocument:()=>platform.document,
   setTab:value=>{sessionState.campTab=value},
   setRelicMessage:value=>{sessionState.relicMessage=value},
   equippedRelicKeys:p=>relicSystem.equippedRelicKeys(p,sessionState.state?.relicInventory),
   getRelicMessage:()=>sessionState.relicMessage,
   confirm:platform.confirm,
   getTab:()=>sessionState.campTab,
   setMode:value=>{sessionState.mode=value},
   relabel:relabelSkillPointText,
   save:(...a)=>save(...a),
   startingAmmo:(...a)=>startingAmmo(...a),
   newEncounter:()=>newEncounter()
  });


  const panels={
   use:renderer=>{panel=renderer},
   portrait,esc,previewStats,attrLabel,wisdomUI,talentUI,equipmentPicker,gearControls,
   bindWisdom,bindTalents,bindEquipmentExtra,renderShop,renderProgression
  };
  const renderView=(...args)=>{paintView(...args);announce()};
  return {mount:sessionPresentation.mount, render:renderView, viewContext, attrLabel, panels};
}
