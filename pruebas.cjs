// Ejecutar con node pruebas.cjs en la carpeta del juego.
const fs=require('node:fs'),path=require('node:path');
const app=require('./tests/helpers/engine-source.cjs').readEngineSource(__dirname);
const assert=require('node:assert').strict;
const crypto=require('node:crypto');
async function run(){
 const ui=await require('./tests/helpers/interface-views.cjs')();
 const {initializeNavigation,renderCampContext,renderLibrary,renderCreator,relabelSkillPointText,createViewRenderer}=await import('./js/ui/navigation.mjs'); const {createSessionPresentation}=await import('./js/ui/session-presentation.mjs');
 const combatContextComposition=await import('./js/systems/combat-context.mjs'); const combatQueryComposition=await import('./js/systems/combat-query-pipeline.mjs'); const characterLearning=await import('./js/systems/character-learning.mjs'); const characterTalents=await import('./js/systems/character-talents.mjs'); const characterEquipment=await import('./js/systems/character-equipment.mjs'); const skillTextComposition=await import('./js/systems/skill-text-pipeline.mjs'); const combatActionPipeline=await import('./js/systems/combat-action-pipeline.mjs'); const relicCombatSystem=await import('./js/systems/relic-combat.mjs'); const combatClassComposition=await import('./js/systems/combat-class-composition.mjs'); const enemyUnits=await import('./js/systems/enemy-units.mjs'); const enemyStrikes=await import('./js/systems/enemy-strikes.mjs'); const enemyTurnEffects=await import('./js/systems/enemy-turn-effects.mjs'); const combatOutcome=await import('./js/systems/combat-outcome.mjs'); const combatEncounter=await import('./js/systems/combat-encounter.mjs'); const combatActions=await import('./js/systems/combat-actions.mjs'); const combatTurns=await import('./js/systems/combat-turns.mjs'); const combatDamage=await import('./js/systems/combat-damage.mjs'); const combatHealing=await import('./js/systems/combat-healing.mjs'); const {createCombatPersonalActions}=await import('./js/systems/combat-personal-actions.mjs');
 const combatPeriodic=await import('./js/systems/combat-periodic.mjs');
 const combatStatus=await import('./js/systems/combat-status.mjs');
 const [combatDispel,saveClassMigrations,saveEquipmentMigrations,saveInitialization,saveValidation,saveSession]=await Promise.all(['combat-dispel','save-class-migrations','save-equipment-migrations','save-initialization','save-validation','save-session'].map(name=>import('./js/systems/'+name+'.mjs')));
const enemyAI=await import('./js/systems/enemy-ai.mjs');
 const [playerProgression,playerProgressionData,playerAttributes,playerStats]=await Promise.all([
  import('./js/systems/player-progression.mjs'),
  import('./js/data/player-progression.mjs'),
  import('./js/systems/player-attributes.mjs'),
  import('./js/systems/player-stats.mjs')
 ]);
 const {PLAYER_PROGRESSION_RULES}=playerProgressionData;
 const [enemyRepertoires,enemyCatalog]=await Promise.all([
  import('./js/systems/enemy-repertoires.mjs'),
  import('./js/data/enemy-repertoires.mjs')
 ]);
 const {FAMILIARS:specs57,MASTERY_LABELS:labels57,ONCE_PER_COMBAT:once62,MELEE_ONLY:close62,
  SUMMONER_PROFILES:schools63,ENEMY_PROFILES:decks62,RADIANCE_POOLS:pools61}=enemyCatalog;
  const never=()=>assert.fail('Un guardado existente no debe volver a sortear habilidades');
  const legacy={master57:true,enemyClass:'aruspice',archetype:'centinela',
   rad61:{skills:['wolf','bear'],spent:['wolf'],used:['bear','wolf'],form:'wolf',wolfTurns:2}};
  enemyRepertoires.learn(legacy,{},id=>id==='wolf',never);
  assert.deepEqual(legacy.rad61,{skills:['bear'],spent:[],used:['bear']});
  const old={master57:true,enemyClass:'arcanista',archetype:'hostigador',maxFV:9,fv:2,
   ai62:{skills:['acPush','invalid'],talent:'Firmamento',rank:2,turn:4,spent:[],used:['acPush']}};
  enemyRepertoires.learn(old,{acPush:true},()=>false,never);
  assert.deepEqual(old.ai62,{skills:['acPush'],talent:'Firmamento',rank:2,turn:4,spent:[],used:['acPush']});
  assert.deepEqual([old.maxFV,old.fv],[9,2]);
  const duplicate={master57:true,enemyClass:'conjurador',archetype:'centinela',level:13};
  const a={...duplicate},b={...duplicate};
  for(const e of [a,b])enemyRepertoires.learn(e,{},()=>false,()=>0);
  assert.deepEqual(a.ai62,b.ai62);
  for(const key of ['skills','spent','used'])assert.notEqual(a.ai62[key],b.ai62[key]);
  console.log('Fase 2.6: catálogos, migración y aislamiento de repertorios OK');
 const [enemyGeneration,enemyStats,{hp52}]=await Promise.all([
  import('./js/systems/enemy-generation.mjs'),
  import('./js/systems/enemy-stats.mjs'),
  import('./js/data/enemy-stats.mjs')
 ]);
 const [relicSystem,bookSystem,effectSystem,traitSystem,rewardSystem]=await Promise.all([
  import('./js/systems/relics.mjs'),
  import('./js/systems/books.mjs'),
  import('./js/systems/relic-effects.mjs'),
  import('./js/systems/traits.mjs'),
  import('./js/systems/rewards.mjs')
 ]);
 // Fase 2.4. Pruebas directas con los módulos que carga el navegador.
 {
  for(const [roll,type] of [[0,'relic'],[.49999,'relic'],[.5,'attribute'],[.89999,'attribute'],[.9,'talent'],[.99999,'talent']]){
   const item=rewardSystem.selectCombatReward({random:()=>roll});
   assert.equal(item.category==='relic'?'relic':item.key==='talent'?'talent':'attribute',type);
  }
  for(const flag of ['practice','training','isPractice']){
   const s={[flag]:true};
   assert.equal(rewardSystem.awardCombatReward(s,1),null);
   assert.deepEqual(s,{[flag]:true});
  }
  const a={level:3,gear:{relics:[]}},b={level:3,gear:{relics:[]}};
  const s={party:[a,b],traitChoicesGranted:0,traits:[],traitChoices:[],books:{},relicInventory:[]};
  const item=rewardSystem.awardCombatReward(s,1,{random:()=>0});
  a.gear.relics.push(item.unitId);
  assert(relicSystem.validateRelicInventory(s));
  b.gear.relics.push(item.unitId);
  assert(!relicSystem.validateRelicInventory(s));
  b.gear.relics.pop();
  traitSystem.updateTraitChoices(s,{random:()=>0});
  const copy=JSON.parse(JSON.stringify(s));
  assert.deepEqual(rewardSystem.awardCombatReward(copy,1),item);
  assert.equal(copy.relicInventory.length,1);
  traitSystem.updateTraitChoices(copy);
  assert.deepEqual(copy.traitChoices,s.traitChoices);
  const choice=copy.traitChoices[0];
  assert(!traitSystem.validateTraitChoices([{level:3,options:choice.options.map(()=>choice.options[0])}]));
  assert(!traitSystem.chooseTraitOption(copy,0,'inexistente'));
  assert(traitSystem.chooseTraitOption(copy,0,choice.options[0]));
  assert(!traitSystem.chooseTraitOption(copy,0,choice.options[0]));
  assert.deepEqual(copy.traits,[choice.options[0]]);
  rewardSystem.awardCombatReward(copy,2,{random:()=>.95});
  assert(bookSystem.consumeBook(copy,a,'talent'));
  assert(!bookSystem.consumeBook(copy,b,'talent'));
  assert.equal(a.tp,1);
  assert.equal(b.tp,undefined);
  assert(!bookSystem.validateBookInventory({talent:-1}));
  const enemies=[1,2,3,4,5].map(x=>({x,hp:3}));
  const party=[{hp:8},{hp:1}];
  const effects=effectSystem.createRelicEventHandlers({
   alive:t=>t.hp>0,distance:(_,t)=>t.x,getStats:()=>({hp:10}),log:()=>{},
   rawDamage:(t,n)=>{t.hp-=n;return n},restore:(t,n)=>{t.hp+=n;return n}
  });
  effects.drain({party,enemies},party[0]);
  assert.deepEqual(enemies.map(t=>t.hp),[2,2,2,3,3]);
  assert.deepEqual(party.map(t=>t.hp),[8,4]);
  console.log('Fase 2.4: recompensas, propiedad, rasgos, consumo y drenaje OK');
 }
 const [catalogs,attributes,talents,classCatalog,relics,progression,items,throwables,enemies,
  abilityData,aruspiceAbilities,conjuradorAbilities,evocadorAbilities,arcanistaAbilities,barbaroAbilities,encantadorAbilities,misticoAbilities,
  arcanistaTalents,barbaroTalents,encantadorTalents,evocadorTalents,aruspiceTalents,conjuradorTalents,misticoTalents,
  equipmentProgression]=await Promise.all([
  import('./js/data/catalogs.mjs'),
  import('./js/data/attributes.mjs'),
  import('./js/data/talents.mjs'),
  import('./js/data/class-catalog.mjs'),
  import('./js/data/relics.mjs'),
  import('./js/data/progression.mjs'),
  import('./js/data/items.mjs'),
  import('./js/data/throwables.mjs'),
  import('./js/data/enemies.mjs'),
  import('./js/data/abilities.mjs'),
  import('./js/data/classes/aruspice/abilities.mjs'),
  import('./js/data/classes/conjurador/abilities.mjs'),
  import('./js/data/classes/evocador/abilities.mjs'),
  import('./js/data/classes/arcanista/abilities.mjs'),
  import('./js/data/classes/barbaro/abilities.mjs'),
  import('./js/data/classes/encantador/abilities.mjs'),
  import('./js/data/classes/mistico/abilities.mjs'),
  import('./js/data/classes/arcanista/talents.mjs'),
  import('./js/data/classes/barbaro/talents.mjs'),
  import('./js/data/classes/encantador/talents.mjs'),
  import('./js/data/classes/evocador/talents.mjs'),
  import('./js/data/classes/aruspice/talents.mjs'),
  import('./js/data/classes/conjurador/talents.mjs'),
  import('./js/data/classes/mistico/talents.mjs'),
  import('./js/data/equipment-progression.mjs')
 ]);
 const base={
  PORTRAITS:structuredClone(catalogs.PORTRAITS),
  C:structuredClone(catalogs.C),
  ATTR:structuredClone(attributes.ATTR),
  S:structuredClone(catalogs.S),
  WEAP:structuredClone(catalogs.WEAP),
  WREQ:structuredClone(catalogs.WREQ),
  WEAPON_ATTRS:structuredClone(catalogs.WEAPON_ATTRS),
  WEAPON_FAMILY:structuredClone(catalogs.WEAPON_FAMILY),
  SPELL_ADJUSTMENT_093:structuredClone(catalogs.SPELL_ADJUSTMENT_093),
  COSTS_55:structuredClone(equipmentProgression.COSTS_55),
  LEGACY_WEAPON_REQUIREMENTS_55:structuredClone(catalogs.LEGACY_WEAPON_REQUIREMENTS_55),
  LEGACY_ARMOR_REQUIREMENTS_55:structuredClone(catalogs.LEGACY_ARMOR_REQUIREMENTS_55),
  LEGACY_OFFHAND_REQUIREMENTS_55:structuredClone(catalogs.LEGACY_OFFHAND_REQUIREMENTS_55),
  ARMOR_BUCKETS_55:structuredClone(catalogs.ARMOR_BUCKETS_55),
  OFFHAND:structuredClone(catalogs.OFFHAND),
  ARM:structuredClone(catalogs.ARM),
  MAPS:structuredClone(catalogs.MAPS),
  ADESC:structuredClone(attributes.ADESC),
  POINTS:attributes.POINTS,
  TAL:structuredClone(talents.TAL),
  TALENT_GROUPS:structuredClone(talents.TALENT_GROUPS),
  SIGN:structuredClone(classCatalog.SIGN),
  ADV:structuredClone(classCatalog.ADV),
  ULT:structuredClone(classCatalog.ULT),
  REL:structuredClone(relics.REL),
  RELIC_CATALOG:structuredClone(relics.RELIC_CATALOG),
  REWARD_RELIC_KEYS:structuredClone(relics.REWARD_RELIC_KEYS),
  STORE_RELIC_KEYS:structuredClone(relics.STORE_RELIC_KEYS),
  RELIC_EVENTS:structuredClone(relics.RELIC_EVENTS),
  RELIC_EVENT_EFFECTS:structuredClone(relics.RELIC_EVENT_EFFECTS),
  BOOKS:structuredClone(progression.BOOKS),
  TRAITS:structuredClone(progression.TRAITS),
  REWARD_CHANCES:structuredClone(progression.REWARD_CHANCES),
  ITEMS:structuredClone(items.ITEMS),
  THROW_ITEMS:structuredClone(throwables.THROW_ITEMS),
  THROW_SKILLS:structuredClone(throwables.THROW_SKILLS),
  AMMO_BAGS:structuredClone(throwables.AMMO_BAGS),
  colors50:structuredClone(enemies.ENEMY_COLORS),
  types50:structuredClone(enemies.ENEMY_ARCHETYPES),
  RANGE_RULES:structuredClone(abilityData.RANGE_RULES),
  FIXED_WEAPON_SKILLS:structuredClone(abilityData.FIXED_WEAPON_SKILLS),
  EV_SKILLS:structuredClone(evocadorAbilities.EV_SKILLS),
  ARC:structuredClone(arcanistaAbilities.ARC),
  enchants32:structuredClone(encantadorAbilities.enchants32),
  tech32:structuredClone(encantadorAbilities.tech32)
 };
 const production=await import('./js/game.mjs');
 assert.equal(typeof production.startApp,'function','the production ES module should initialize and expose startApp');
const sim="const nodes={};function stub(){return new Proxy({innerHTML:'',style:{},dataset:{},querySelectorAll:()=>[],querySelector:()=>stub(),classList:{add(){},remove(){},toggle(){}}},{get(o,k){if(k===\"parentNode\"||k===\"parentElement\")return stub();return o[k]??(()=>{})}})}\nconst document={createElement:stub,querySelector:k=>nodes[k]??=stub(),querySelectorAll:()=>[]},window=globalThis,localStorage={getItem:()=>null,setItem(){}};\n";
function probar(fn){
 const test=fn.toString();
 const fresh=Object.fromEntries(Object.entries(base).map(([key,value])=>[key,structuredClone(value)]));
 new Function('require','combatContextComposition','combatQueryComposition','characterLearning','characterTalents','characterEquipment','skillTextComposition','combatActionPipeline','relicCombatSystem','combatClassComposition','createViewContext','enemyUnits','enemyStrikes','enemyTurnEffects','combatOutcome','combatEncounter','combatActions','createCombatPersonalActions','composeBattleRenderer','renderBattleScene','renderLegacyCreatorView','addLegacyImportView','renderManual','renderUnitCard','renderEnemyDetail','renderEnemyRoster','renderInitiative','renderEnemyStatusPanel','renderEchoStatus','renderEarthStatus','renderDistortionStatus','renderArcaneStatus','renderCombatTiles','bindCombatTiles','combatOverlays','combatMarkers','campActions','createCampView','createCampPartyView','createCampShopView','createCampInventoryView','createCharacterEvents','characterActions','createLegacyNavigation','createEquipmentViews','createTalentViews','createSkillViews','createAttributeViews','initializeNavigation','renderCampContext','renderLibrary','renderCreator','relabelSkillPointText','createViewRenderer','createSessionPresentation','saveSession','saveValidation','saveClassMigrations','saveEquipmentMigrations','saveInitialization','combatDispel','combatStatus','combatPeriodic','combatHealing','combatDamage','combatTurns','enemyAI','playerProgression','PLAYER_PROGRESSION_RULES','playerAttributes','playerStats','enemyRepertoires','specs57','labels57','once62','close62','schools63','decks62','pools61','enemyGeneration','enemyStats','hp52','relicSystem','bookSystem','effectSystem','traitSystem','rewardSystem','PORTRAITS','C','ATTR','S','WEAP','WREQ','WEAPON_ATTRS',
  'WEAPON_FAMILY','SPELL_ADJUSTMENT_093','COSTS_55',
  'LEGACY_WEAPON_REQUIREMENTS_55','LEGACY_ARMOR_REQUIREMENTS_55','LEGACY_OFFHAND_REQUIREMENTS_55','ARMOR_BUCKETS_55',
  'OFFHAND','ARM','MAPS','ADESC','POINTS','TAL','TALENT_GROUPS','SIGN',
  'ADV','ULT',
  'REL','RELIC_CATALOG','REWARD_RELIC_KEYS','STORE_RELIC_KEYS','RELIC_EVENTS','RELIC_EVENT_EFFECTS',
  'BOOKS','TRAITS','REWARD_CHANCES','ITEMS','THROW_ITEMS','THROW_SKILLS','AMMO_BAGS','colors50','types50',
  'RANGE_RULES','FIXED_WEAPON_SKILLS','EV_SKILLS','ARC','enchants32','tech32',
  'aruspiceTalents','conjuradorTalents',
  sim+'\nconst platform={document,window,getStorage:()=>localStorage,confirm:m=>confirm(m),alert:m=>alert(m),schedule:(...a)=>setTimeout(...a),cancelSchedule:id=>clearTimeout(id),makeId:()=>crypto.randomUUID(),download:()=>{}};\n'+app+'\n'+test.slice(test.indexOf('{')+1,test.lastIndexOf('}')))(
   require,combatContextComposition,combatQueryComposition,characterLearning,characterTalents,characterEquipment,skillTextComposition,combatActionPipeline,relicCombatSystem,combatClassComposition,ui.createViewContext,enemyUnits,enemyStrikes,enemyTurnEffects,combatOutcome,combatEncounter,combatActions,createCombatPersonalActions,ui.composeBattleRenderer,ui.renderBattleScene,ui.renderLegacyCreatorView,ui.addLegacyImportView,ui.renderManual,ui.renderUnitCard,ui.renderEnemyDetail,ui.renderEnemyRoster,ui.renderInitiative,ui.renderEnemyStatusPanel,ui.renderEchoStatus,ui.renderEarthStatus,ui.renderDistortionStatus,ui.renderArcaneStatus,ui.renderCombatTiles,ui.bindCombatTiles,ui.combatOverlays,ui.combatMarkers,{createCampActions:ui.createCampActions},ui.createCampView,ui.createCampPartyView,ui.createCampShopView,ui.createCampInventoryView,ui.createCharacterEvents,{createCharacterActions:ui.createCharacterActions},ui.createLegacyNavigation,ui.createEquipmentViews,ui.createTalentViews,ui.createSkillViews,ui.createAttributeViews,initializeNavigation,renderCampContext,renderLibrary,renderCreator,relabelSkillPointText,createViewRenderer,createSessionPresentation,saveSession,saveValidation,saveClassMigrations,saveEquipmentMigrations,saveInitialization,combatDispel,combatStatus,combatPeriodic,combatHealing,combatDamage,combatTurns,enemyAI,playerProgression,PLAYER_PROGRESSION_RULES,playerAttributes,playerStats,enemyRepertoires,specs57,labels57,once62,close62,schools63,decks62,pools61,enemyGeneration,enemyStats,hp52,relicSystem,bookSystem,effectSystem,traitSystem,rewardSystem,fresh.PORTRAITS,fresh.C,fresh.ATTR,fresh.S,fresh.WEAP,fresh.WREQ,
   fresh.WEAPON_ATTRS,fresh.WEAPON_FAMILY,fresh.SPELL_ADJUSTMENT_093,fresh.COSTS_55,
   fresh.LEGACY_WEAPON_REQUIREMENTS_55,fresh.LEGACY_ARMOR_REQUIREMENTS_55,fresh.LEGACY_OFFHAND_REQUIREMENTS_55,fresh.ARMOR_BUCKETS_55,
   fresh.OFFHAND,fresh.ARM,fresh.MAPS,
   fresh.ADESC,fresh.POINTS,fresh.TAL,fresh.TALENT_GROUPS,fresh.SIGN,fresh.ADV,fresh.ULT,fresh.REL,fresh.RELIC_CATALOG,
   fresh.REWARD_RELIC_KEYS,fresh.STORE_RELIC_KEYS,fresh.RELIC_EVENTS,fresh.RELIC_EVENT_EFFECTS,
   fresh.BOOKS,fresh.TRAITS,fresh.REWARD_CHANCES,fresh.ITEMS,fresh.THROW_ITEMS,
   fresh.THROW_SKILLS,fresh.AMMO_BAGS,fresh.colors50,fresh.types50,
   fresh.RANGE_RULES,fresh.FIXED_WEAPON_SKILLS,
   fresh.EV_SKILLS,fresh.ARC,fresh.enchants32,fresh.tech32,
   aruspiceTalents,conjuradorTalents
  )
}
probar(function catalogCounts() {
 const assert=require('node:assert').strict;
 const schoolTalents=['fire','air','water','earth','wild','normality','distortion','tempestSpec'];
 const skills={};
 const talents={};
 for(const cls of Object.keys(C)){
  const player={id:'p0',cls,level:20,talents:cls==='conjurador'?schoolTalents:[],learned:{}};
  skills[cls]=skillPool(player).length;
  talents[cls]=talentOptions(player).length;
 }
 assert.deepEqual(skills,{aruspice:26,conjurador:46,evocador:30,arcanista:29,barbaro:28,encantador:34,mistico:2});
 assert.deepEqual(talents,{aruspice:54,conjurador:175,evocador:63,arcanista:56,barbaro:80,encantador:76,mistico:60});
 console.log('Reglas de personaje: cantidades de habilidades y talentos por clase OK');
});
probar(function equipamientoCatalogs23() {
 const assert=require('node:assert').strict;
 assert.equal(weaponFamily(276),30);assert.equal(weaponFamily(5),5);
 for(const [weapon,adjustment] of [[0,0],[1,1],[3,1],[4,1],[9,0],[30,-2],[276,-2]])assert.equal(spellAdjustment({weapon}),adjustment);
 assert.equal(bagLevel({},'knife'),0);
 assert.equal(bagLevel({ammoBags:{knife:99,shuriken:2}},'knife'),4);
 assert.equal(bagLevel({ammoBags:{knife:99,shuriken:2}},'shuriken'),2);
 assert.equal(startingAmmo({},'knife'),5);assert.equal(startingAmmo({},'tomahawk'),0);
 assert.equal(startingAmmo({ammoBags:{knife:2}},'knife'),15);
 const shooter={inventory:{},ammoBags:{knife:2,shuriken:4}};
 refillAmmo(shooter);
 assert.deepEqual(shooter.inventory,{knife:15,stone:0,shuriken:12,disc:0,tomahawk:0});
 console.log('Regresiones 2.3: reglas de arma y munición OK');
});
probar(function compatibilidadEquipamiento23() {
 const assert=require('node:assert/strict');
 const crypto=require('node:crypto');

 const rand=Math.random;Math.random=()=>0.5;
 try{
  draft=[{name:'Ada',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
  start();newEncounter();
  const save=JSON.parse(JSON.stringify(state));
  delete save.scale55;delete save.equip090;
  const p=save.party[0];
  p.attrs=[50,0,0,0,0,0,0,0,0,0];
  p.weapon=13;p.gear.armor=12;p.offhand='shield2';p.armorDur=3;p.armor=ARM[12].armor;
  assert.ok(validImport(JSON.parse(JSON.stringify(save))),'una partida antigua con equipo avanzado debe seguir siendo importable');
  const loaded=initState(save);
  assert.equal(loaded.scale55,true);
  assert.deepEqual(loaded.party[0].legacy55,{weapon:13,armor:12,offhand:'shield2'});
  assert.equal(loaded.party[0].weapon,13);assert.equal(loaded.party[0].gear.armor,12);assert.equal(loaded.party[0].offhand,'shield2');
  assert.equal(pieceCost55(loaded.party[0],'weapon',13),2);
  assert.equal(pieceCost55(loaded.party[0],'armor',12),2);
  assert.equal(pieceCost55(loaded.party[0],'offhand','shield2'),3);
  assert.equal(loaded.party[0].armorDur,3,'la armadura deteriorada debe conservar su durabilidad al cargar');
  assert.ok(getStats(loaded.party[0]).armor>=ARM[12].armor);
  assert.ok(validImport(JSON.parse(JSON.stringify(loaded))),'la partida migrada debe seguir siendo importable');
  const roundTrip=initState(JSON.parse(JSON.stringify(loaded)));
  assert.deepEqual(roundTrip.party[0].legacy55,loaded.party[0].legacy55);
  assert.equal(roundTrip.party[0].weapon,13);assert.equal(roundTrip.party[0].gear.armor,12);assert.equal(roundTrip.party[0].offhand,'shield2');
  assert.equal(roundTrip.party[0].armorDur,3);
 }finally{Math.random=rand;}
 const catalogSnapshot={
  WEAP,WREQ,WEAPON_ATTRS,OFFHAND,ARM,WEAPON_FAMILY,SPELL_ADJUSTMENT_093,COSTS_55,
  LEGACY_WEAPON_REQUIREMENTS_55,LEGACY_ARMOR_REQUIREMENTS_55,LEGACY_OFFHAND_REQUIREMENTS_55,
  ARMOR_BUCKETS_55:[...ARMOR_BUCKETS_55],ITEMS,THROW_ITEMS,THROW_SKILLS,AMMO_BAGS
 };
 const catalogHash=crypto.createHash('sha256').update(JSON.stringify(catalogSnapshot,(key,value)=>value===undefined?{$undefined:true}:value)).digest('hex');
 assert.equal(catalogHash,'ecc1fdc7856038409cf6b4337631679d390285f0a3c3cfe42cf49ee43bef2928',
  'importar, iniciar partidas, combatir y cargar guardados no debe duplicar ni mutar los catálogos de equipo');
 console.log('Regresiones 2.3: costes históricos, guardados antiguos y armadura deteriorada OK');
});
probar(function colisionTalentosWild() {
 const assert=require('node:assert').strict;
 assert.deepEqual(TAL.normality,conjuradorTalents.talents.normality);
 assert.equal((TAL.normality[1].match(/Incompatible con Disformidad\./g)||[]).length,1);
 assert.deepEqual(TAL.wild,conjuradorTalents.talents.wild);
 assert.deepEqual(TAL.wildAruspice,aruspiceTalents.talents.wildAruspice);
 assert.deepEqual(TAL.wildAruspice2,aruspiceTalents.talents.wildAruspice2);
 assert.equal(Object.hasOwn(TAL,'wild2'),false);

 const aruspice={id:'p0',cls:'aruspice',level:20,talents:[],learned:{}};
 const conjurador={id:'p1',cls:'conjurador',level:20,talents:[],learned:{}};
 assert.equal(validTalentId(aruspice,'wild2'),true);
 assert.equal(validTalentId(conjurador,'wild2'),false);

 const oldAruspice={cls:'aruspice',talents:['wild','wild2']};
 migrateLegacyAruspiceWildTalents(oldAruspice);
 assert.deepEqual(oldAruspice.talents,['wildAruspice','wildAruspice2']);
 migrateLegacyAruspiceWildTalents(oldAruspice);
 assert.deepEqual(oldAruspice.talents,['wildAruspice','wildAruspice2'],'legacy migration must be idempotent');
 const oldConjurador={cls:'conjurador',talents:['wild']};
 migrateLegacyAruspiceWildTalents(oldConjurador);
 assert.deepEqual(oldConjurador.talents,['wild'],'conjurador specialization IDs must not be changed');

 draft=[{name:'Ada',cls:'aruspice',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{heal:1},talents:['wildAruspice']}];
 start();
 const legacySave=JSON.parse(JSON.stringify(state));
 legacySave.party[0].talents=['wild','wild2'];
 assert(validImport(legacySave),'old aruspice talent IDs must pass import validation');
 const migratedSave=initState(legacySave);
 assert.deepEqual(migratedSave.party[0].talents,['wildAruspice','wildAruspice2']);
 assert(validImport(migratedSave),'migrated legacy saves must remain importable');

 const player={id:'p0',name:'Teurgo',cls:'aruspice',attrs:Array(10).fill(0),talents:['wildAruspice'],learned:{},weapon:0,level:1,hp:20,actions:2,attacks:0,fv:0,gear:{armor:1,relics:[]},x:1,y:1,armorDur:1,used:{},talTurn:{},pain:{},saves:0,tiger:true,casting:'hit'};
 const target={id:'e0',name:'Objetivo',hp:100,max:100,range:1,x:2,y:1,armor:0};
 const reference={...player,talents:[],talTurn:{}};
 const referenceTarget={...target};
 state={party:[player],enemies:[target],fam:[],walls:[],phase:'battle',order:['p0'],active:0,round:1,log:[],stage:0};
 const without=hurt(reference,referenceTarget,getStats(reference).directBase+1,0,false);
 const first=hurt(player,target,getStats(player).directBase+1,0,false);
 assert.equal(first-without,1,'Instinto salvaje I adds one real damage to the first tiger basic hit');
 target.hp=100;player.attacks=0;
 const second=hurt(player,target,getStats(player).directBase+1,0,false);
 assert.equal(second,without,'the same talent cannot add its bonus twice in one turn');
 console.log('Talentos Wild: descripción, aislamiento por clase, efectos y migración heredada OK');
});



probar(function migracionFisica(){
 const assert=require('node:assert/strict');
 Math.random=()=>0.5;
 draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
 start();state.party[0].attrs[1]=12;newEncounter();
 const copy=x=>JSON.parse(JSON.stringify(x));
 let old=copy(state);delete old.physicalVersion59;
 const p=old.party[0];Object.assign(p,{baThrows:1,baMelee:2,baThrow:true,talTurn:{powerReady:true}});
 state=null;assert(validImport(old));const game=initState(old);assert.equal(game.party[0].physical59,5);
 assert(validImport(game));assert.equal(initState(copy(game)).party[0].physical59,5);
 const g=copy(game);delete g.physicalVersion59;
 Object.assign(g.party[0],{cls:'encantador',talents:['enDrones'],learned:{pulse:1},drive46:4,bots32:1});
 const enc=initState(g).party[0];assert.deepEqual([enc.physical59,enc.drive46],[2,1]);
 console.log('Migración sin duplicar la reserva OK')
});
probar(function guardarRadiancia(){
 const assert=require('node:assert/strict');Math.random=()=>.5;
 draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
 start();newEncounter();const e=state.enemies[0];Object.assign(e,profile50('auxiliar','aruspice'),{master57:true,level:13,fv:8,maxFV:8});delete e.rad61;enemyRepertoires.learnRadiance(e);
 assert.ok(cast61(e,'herbal',e));assert.ok(roster50().includes('Herbal'));order51();
 const x=JSON.parse(JSON.stringify(state));assert.ok(validImport(x));assert.deepEqual(initState(x).enemies[0].rad61,e.rad61);
 delete x.enemies[0].rad61;assert.ok(initState(x).enemies[0].rad61);
 console.log('Herbal, ficha y migración de teurgos OK')
});

for(const name of ['persistence-equivalence'])probar(require('./tests/regression/'+name+'.cjs'));
probar(function progresion65(){
 const assert=require('node:assert/strict'),rand=Math.random;
 const label={nodeType:3,nodeValue:'La Sabiduría no gastada se conserva. La Sabiduría (1 + Intelecto) permite comprar por 3 Sabiduría.'};
 relabelSkillPointText(label);
 assert.equal(label.nodeValue,'Los puntos de habilidad no gastados se conservan. Los puntos de habilidad (1 + Intelecto) permiten comprar por 3 puntos de habilidad.');
 Math.random=()=>0;
 draft=[{name:'Ada',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
 start();
 const p=state.party[0];
 assert.equal(REWARD_RELIC_KEYS.length,25);assert.equal(STORE_RELIC_KEYS.length,5);
 assert.equal(state.books.intellect,0);state.books.intellect=1;assert(addBook(p,'intellect'));
 assert.equal(p.bookAttrs[2],1);assert.equal(wisdom(p),2);
 state.books.talent=1;const talents=p.tp;assert(addBook(p,'talent'));assert.equal(p.tp,talents+1);

 const crystal=addRelic('foresightCrystal');assert(crystal);assert(equipRelic(p,crystal.id));
 assert(hasRelic(p,'foresightCrystal'));assert.equal(effectiveAttr(p,2),3);
 assert(!equipRelic(p,crystal.id));assert(!equipRelic(p,addRelic('foresightCrystal').id));
 p.attrs[2]=7;p.learned={charge:4};
 assert.equal(relicRemovalBlock(p,crystal.id),'Libera 1 punto(s) de habilidad antes de retirar esta reliquia.');
 assert(!unequipRelic(p,crystal.id));

 p.learned={};p.attrs[0]=1;p.cls='barbaro';
 const heavy=WEAP.findIndex((_,i)=>WREQ[i]>=3&&weaponClassOK(p,i));assert(heavy>=0);
 p.weapon=heavy;
 const gauntlet=addRelic('colossusGauntlet');assert(equipRelic(p,gauntlet.id));
 assert(strengthUsed(p)<=strengthTotal(p));
 assert.match(relicRemovalBlock(p,gauntlet.id),/Necesitas 2 punto\(s\) de Fuerza/);
 assert(!unequipRelic(p,gauntlet.id));
 p.learned={charge:1};

 state.traits.push('illumination');assert.equal(traitAttribute(p,2),1);assert.equal(traitAttribute({id:'outside'},2),0);
 assert(attrLabel(p,2).includes('+1 libro'));assert(attrLabel(p,2).includes('+1 rasgo'));
 Math.random=()=>0;
 p.level=6;updateTraitChoices();assert.equal(state.traitChoices.length,2);
 assert(state.traitChoices.every(c=>c.options.length===3&&new Set(c.options).size===3));

 Math.random=()=>0;
 const before=state.relicInventory.length,reward=awardCombatReward(77);
 assert.equal(reward.category,'relic');assert.equal(state.relicInventory.length,before+1);
 assert.equal(awardCombatReward(77),reward);assert.equal(state.relicInventory.length,before+1);
 const saved=JSON.parse(JSON.stringify(state)),loaded=initState(saved);
 assert.equal(loaded.progressionVersion,1);assert.equal(loaded.relicInventory.length,before+1);
 assert(validImport(loaded));
 for(const invalid of [{},[null],[...loaded.relicInventory,loaded.relicInventory[0]]]){
  assert.equal(validImport({...loaded,relicInventory:invalid}),false);
 }
 const reloaded=initState(JSON.parse(JSON.stringify(loaded)));
 assert.deepEqual(reloaded.relicInventory,loaded.relicInventory);
 assert.deepEqual(reloaded.traitChoices,loaded.traitChoices);
 assert.deepEqual(reloaded.books,loaded.books);
 assert.deepEqual(reloaded.party.map(p=>p.gear.relics),loaded.party.map(p=>p.gear.relics));

 const legacy=JSON.parse(JSON.stringify(loaded));delete legacy.progressionVersion;delete legacy.relicInventory;
 legacy.party[0].gear.relics=['heart','colossusGauntlet'];legacy.stock.relic=['heart','colossusGauntlet'];
 assert(validImport(legacy));
 const migrated=initState(legacy);
 assert.equal(migrated.relicInventory.filter(r=>r.key==='heart').length,1,JSON.stringify({inventory:migrated.relicInventory,gear:migrated.party[0].gear.relics,version:migrated.progressionVersion}));
 state=migrated;
 assert(hasRelic(migrated.party[0],'heart'));
 Math.random=rand;
 console.log('Progresión: libros, reliquias, rasgos, recompensas y migración OK')
});


// Fase 2.8: pruebas directas del módulo de progresión (sin DOM ni estado global).
{
 for(const file of ['js/data/player-progression.mjs','js/systems/player-progression.mjs']){
  const source=fs.readFileSync(path.join(__dirname,file),'utf8');
  for(const forbidden of ['document','window','localStorage','game.mjs','\\bxp\\b','\\bexperience\\b']){
   assert(!new RegExp(forbidden).test(source),`${file} no debe referenciar ${forbidden}`);
  }
 }
 assert(Object.isFrozen(PLAYER_PROGRESSION_RULES));
 assert.equal(PLAYER_PROGRESSION_RULES.initialAttributePoints,attributes.POINTS);
 assert.deepEqual(PLAYER_PROGRESSION_RULES,{
  initialAttributePoints:5,
  attributePointsPerLevel:1,
  attributeBonusInterval:5,
  attributeBonusPoints:2,
  talentPointsPerLevel:1,
  traitChoiceInterval:3,
  legacyDefaultTalentPoints:1
 });
 const expectedTransitions=[
  [1,{level:2,attributePoints:1,talentPoints:1,grantsTraitChoice:false}],
  [2,{level:3,attributePoints:1,talentPoints:1,grantsTraitChoice:true}],
  [4,{level:5,attributePoints:2,talentPoints:1,grantsTraitChoice:false}],
  [5,{level:6,attributePoints:1,talentPoints:1,grantsTraitChoice:true}],
  [9,{level:10,attributePoints:2,talentPoints:1,grantsTraitChoice:false}],
  [14,{level:15,attributePoints:2,talentPoints:1,grantsTraitChoice:true}],
  [29,{level:30,attributePoints:2,talentPoints:1,grantsTraitChoice:true}]
 ];
 for(const [from,expected] of expectedTransitions){
  const hero={cls:'barbaro',level:from,upgrade:0,tp:0,attrs:Array(10).fill(0),talents:[]};
  const reward=playerProgression.levelUp(hero);
  assert.deepEqual(reward,expected);
  assert.equal(hero.level,expected.level);
  assert.equal(hero.upgrade,expected.attributePoints);
  assert.equal(hero.tp,expected.talentPoints);
  assert(!Object.hasOwn(hero,'xp')&&!Object.hasOwn(hero,'experience'));
 }
 assert.equal(playerProgression.getAttributePointsForLevel(0),0);
 assert.equal(playerProgression.getTalentPointsForLevel(-1),0);
 // Referencia matemática registrada antes de la extracción (nivel 1 -> 100).
 const reference=new Map([
  [2,{du:1,upgrade:1,tp:1,traits:0}],
  [3,{du:1,upgrade:2,tp:2,traits:1}],
  [5,{du:2,upgrade:5,tp:4,traits:1}],
  [6,{du:1,upgrade:6,tp:5,traits:2}],
  [10,{du:2,upgrade:11,tp:9,traits:3}],
  [15,{du:2,upgrade:17,tp:14,traits:5}],
  [30,{du:2,upgrade:35,tp:29,traits:10}],
  [100,{du:2,upgrade:119,tp:99,traits:33}]
 ]);
 const mathHero={level:1,upgrade:0,tp:0,attrs:Array(10).fill(0)};
 let traitHits=0;
 for(let step=0;step<99;step++){
  const r=playerProgression.levelUp(mathHero);
  if(r.grantsTraitChoice)traitHits++;
  if(reference.has(mathHero.level)){
   assert.deepEqual({du:r.attributePoints,upgrade:mathHero.upgrade,tp:mathHero.tp,traits:traitHits},reference.get(mathHero.level));
  }
 }
 // Sin límite artificial en levelUp().
 const over=playerProgression.levelUp(mathHero);
 assert.equal(mathHero.level,101);
 assert.equal(over.attributePoints,1);
 assert.equal(mathHero.upgrade,120);
 assert.equal(mathHero.tp,100);
 // Distribución de atributos, índices inválidos y puntos inexistentes.
 const hero={attrs:Array(10).fill(0),upgrade:2,tp:1,talents:[]};
 assert.equal(playerProgression.getAvailableAttributePoints(hero),2);
 assert.equal(playerProgression.getAvailableTalentPoints(hero),1);
 assert.equal(playerProgression.canAllocateAttribute(hero,-1),false);
 assert.equal(playerProgression.canAllocateAttribute(hero,10),false);
 assert.equal(playerProgression.canAllocateAttribute(hero,1.5),false);
 assert.equal(playerProgression.canAllocateAttribute(hero,'0'),false);
 assert.equal(playerProgression.canAllocateAttribute(hero,Number.NaN),false);
 assert.equal(playerProgression.allocateAttribute(hero,10),false);
 assert(playerProgression.allocateAttribute(hero,0));
 assert(playerProgression.allocateAttribute(hero,4));
 assert.deepEqual([hero.attrs[0],hero.attrs[4],hero.upgrade],[1,1,0]);
 assert.equal(playerProgression.allocateAttribute(hero,0),false);
 assert.equal(playerProgression.grantAttributePoints(hero,0),0);
 assert.equal(playerProgression.grantAttributePoints(hero,-2),0);
 assert.equal(playerProgression.grantTalentPoints(hero,0),1);
 assert.equal(playerProgression.spendTalentPoint(hero,'t1',(_,k)=>k==='t1'),true);
 assert.equal(playerProgression.spendTalentPoint(hero,'t2',()=>true),false);
 assert.deepEqual([hero.talents,hero.tp],[['t1'],0]);
 // Puntos iniciales de creación.
 const rookie={attrs:Array(10).fill(0)};
 assert.equal(playerProgression.getRemainingInitialAttributePoints(rookie),5);
 assert.equal(playerProgression.adjustInitialAttribute(rookie,0,-1),false);
 for(let i=0;i<5;i++)assert(playerProgression.adjustInitialAttribute(rookie,2,1));
 assert.equal(playerProgression.adjustInitialAttribute(rookie,0,1),false);
 assert.equal(playerProgression.getRemainingInitialAttributePoints(rookie),0);
 assert(playerProgression.adjustInitialAttribute(rookie,2,-1));
 assert.equal(playerProgression.getRemainingInitialAttributePoints(rookie),1);
 // Grupos de 1 a 4 personajes con niveles distintos.
 for(let size=1;size<=4;size++){
  const party=Array.from({length:size},(_,i)=>({id:'p'+i,level:i===0?4:i===1?9:i===2?2:14,upgrade:1,tp:2}));
  const before=party.map(p=>({level:p.level,upgrade:p.upgrade,tp:p.tp}));
  const results=playerProgression.advancePartyLevel(party);
  assert.equal(results.length,size);
  party.forEach((p,i)=>{
   const expectedUpgrade=before[i].upgrade+((before[i].level+1)%5===0?2:1);
   assert.equal(p.level,before[i].level+1);
   assert.equal(p.upgrade,expectedUpgrade);
   assert.equal(p.tp,before[i].tp+1);
  });
 }
 console.log('Fase 2.8: módulo player-progression, umbrales, 1..100, validaciones y grupos OK');
}

probar(function progresionIntegrada28(){
 const assert=require('node:assert/strict'),rand=Math.random;
 render=()=>{};save=()=>true;
 // Victoria normal, derrota, victoria final, personaje caído y combate repetido.
 {
  Math.random=()=>0;
  draft=[
   {name:'Uno',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']},
   {name:'Dos',cls:'aruspice',attrs:[0,0,5,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{heal:1},talents:['wildAruspice']}
  ];
  start();
  // Derrota: no sube de nivel ni concede recompensas.
  newEncounter();
  state.party.forEach(p=>p.hp=0);
  const goldLost=state.gold,encounterLost=state.encounterId;
  assert.equal(check(),true);
  assert.equal(state.phase,'lost');
  assert.deepEqual(state.party.map(p=>[p.level,p.upgrade,p.tp]),[[1,0,0],[1,0,0]]);
  assert.equal(state.gold,goldLost);
  assert(!state.rewardedEncounters?.[encounterLost]);
  // Victoria normal con un personaje derrotado: ambos suben de nivel.
  newEncounter();
  state.party[1].hp=0;
  state.enemies.forEach(e=>e.hp=0);
  const goldBefore=state.gold,id1=state.encounterId,relicsBefore=state.relicInventory.length;
  assert.equal(check(),true);
  assert.equal(state.phase,'victory');
  assert.deepEqual(state.party.map(p=>[p.level,p.upgrade,p.tp]),[[2,1,1],[2,1,1]]);
  assert.equal(state.gold,goldBefore+MAPS[0].reward);
  assert.equal(state.relicInventory.length,relicsBefore+1);
  // Resolución repetida del mismo encuentro no vuelve a subir nivel ni pagar botín.
  const snap=JSON.stringify(state);
  assert.equal(check(),true);
  state.phase='battle';
  assert.equal(check(),true);
  state.phase='victory';
  assert.equal(JSON.stringify(state),snap);
  // Práctica: no entrega botín de recompensas; mantiene la conducta actual de subida de nivel.
  newEncounter();
  state.practice=true;
  const relicsPractice=state.relicInventory.length;
  state.enemies.forEach(e=>e.hp=0);
  assert.equal(check(),true);
  assert.equal(state.relicInventory.length,relicsPractice,'una práctica no concede reliquias/libros');
  assert.deepEqual(state.party.map(p=>p.level),[3,3]);
  assert.equal(state.traitChoices.length,1,'mantiene la elección de rasgo actual al llegar a nivel 3');
  delete state.practice;
  // Rasgo repetible en elecciones posteriores (nivel 6).
  assert(traitSystem.chooseTraitOption(state,0,state.traitChoices[0].options[0]));
  const picked=state.traits[0];
  state.party.forEach(p=>p.level=5);
  state.stage=MAPS.length-1;
  newEncounter();
  state.enemies.forEach(e=>e.hp=0);
  const finalId=state.encounterId,goldFinal=state.gold;
  assert.equal(check(),true);
  assert.equal(state.phase,'won');
  assert.deepEqual(state.party.map(p=>p.level),[6,6]);
  assert.equal(state.gold,goldFinal+MAPS[state.stage].reward);
  assert(state.rewardedEncounters[finalId]);
  assert.equal(state.traitChoices.length,1);
  assert.equal(state.traitChoices[0].options[0],picked,'un rasgo ya elegido puede volver a aparecer');
  // Puntos de libro separados de atributos manuales y reliquia temporal solo al equipar.
  const hero=state.party[0];
  const baseAttr0=hero.attrs[0];
  state.books.strength=1;assert(addBook(hero,'strength'));
  assert.equal(hero.attrs[0],baseAttr0);
  assert.equal(hero.bookAttrs[0],1);
  const gauntlet=addRelic('colossusGauntlet');assert(equipRelic(hero,gauntlet.id));
  const withRelic=effectiveAttr(hero,0);
  assert(allocateUpgradePoint(hero,0,()=>{}));
  assert.equal(hero.attrs[0],baseAttr0+1);
  assert.equal(hero.bookAttrs[0],1);
  assert.equal(effectiveAttr(hero,0),withRelic+1);
  // Guardar, exportar, importar y recargar no repiten recompensas ni pierden puntos pendientes.
  const serialized=JSON.stringify(state);
  const imported=JSON.parse(serialized);
  assert(validImport(imported));
  const reloaded=initState(imported);
  assert.deepEqual(reloaded.party.map(p=>[p.level,p.upgrade,p.tp]),state.party.map(p=>[p.level,p.upgrade,p.tp]));
  assert.deepEqual(reloaded.party[0].bookAttrs,hero.bookAttrs);
  assert.deepEqual(reloaded.traitChoices,state.traitChoices);
  assert.deepEqual(reloaded.resolvedEncounters,state.resolvedEncounters);
  assert.deepEqual(reloaded.rewardedEncounters,state.rewardedEncounters);
  state=reloaded;
  const rewardAgain=awardCombatReward(finalId);
  assert.deepEqual(rewardAgain,reloaded.rewardedEncounters[finalId]);
  // Compatibilidad con guardado antiguo sin progressionVersion, tp ni resolvedEncounters.
  const legacy=JSON.parse(JSON.stringify(reloaded));
  delete legacy.progressionVersion;delete legacy.relicInventory;delete legacy.books;
  delete legacy.traits;delete legacy.traitChoices;delete legacy.traitChoicesGranted;
  delete legacy.resolvedEncounters;delete legacy.rewardedEncounters;delete legacy.encounterId;delete legacy.nextEncounterId;
  for(const p of legacy.party){delete p.tp;delete p.bookAttrs;p.gear.relics=[]}
  assert(validImport(legacy));
  const migrated=initState(legacy);
  assert.equal(migrated.progressionVersion,1);
  assert.equal(migrated.party[0].tp,PLAYER_PROGRESSION_RULES.legacyDefaultTalentPoints);
  assert.equal(migrated.traitChoicesGranted,2,'no genera elecciones retroactivas al cargar nivel 6');
  assert.deepEqual(migrated.party[0].bookAttrs,Array(ATTR.length).fill(0));
  // Asignación de creación via playerProgression.
  const cHero={cls:'barbaro',attrs:Array(ATTR.length).fill(0),learned:{},talents:[],weapon:0,gear:{armor:0}};
  allocate(cHero,0,1);assert.equal(remaining(cHero),4);
  allocate(cHero,0,-1);assert.equal(remaining(cHero),5);
  Math.random=rand;
 }
 console.log('Fase 2.8: integración de progresión, victorias, prácticas, persistencia y compatibilidad OK');
});

}

run().catch(error=>{
 console.error(error);
 process.exitCode=1;
});
