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
 // Fórmulas base sin estado global, equipo ni efectos de combate.
 {
  const values=Object.freeze([6,5,4,10,5,6,12,10,9,10]);
  const options={level:5,cls:'evocador',weapon:3,agile:true,masteryHP:0,
   rush:1,reflex:true,extraCrit:2,slots:3};
  const base=playerStats.baseStats(values,options);
  assert.deepEqual(base,{
   hp:23,dmg:8,fv:9,hpRegen:1,durBonus:1,general:4,single:5,area:3,
   regen:2,actions:3,move:7,saves:2,critEvery:6,crit:13,reduction:3,relicSlots:3,armor:0
  });
  const echo=playerStats.baseStats(values,{...options,cls:'mistico',agile:false});
  assert.equal(echo.dmg,11);
  assert.equal(echo.reduction,1);
  assert.equal(echo.actions,2);
  assert.equal(echo.move,6);
 }
 const [enemyRepertoires,enemyCatalog]=await Promise.all([
  import('./js/systems/enemy-repertoires.mjs'),
  import('./js/data/enemy-repertoires.mjs')
 ]);
 const {FAMILIARS:specs57,MASTERY_LABELS:labels57,ONCE_PER_COMBAT:once62,MELEE_ONLY:close62,
  SUMMONER_PROFILES:schools63,ENEMY_PROFILES:decks62,RADIANCE_POOLS:pools61}=enemyCatalog;
 // Reconstruir en pruebas el formato posicional de la fase 2.5 para comparar los datos completos.
 {
  const decks={},caps=[],schools={};
  for(const [cls,roles] of Object.entries(decks62)){
   decks[cls]=Object.values(roles).map(({talent,cap,skills})=>{
    caps.push(cap);
    return [talent,skills.join(' ')];
   });
  }
  for(const [role,{talent,cap,skills}] of Object.entries(schools63)){
   schools[role]=[talent,cap,skills.join(' ')];
  }
  const previous=[specs57,labels57,pools61,decks,caps,[...once62],[...close62],schools];
  assert.equal(crypto.createHash('sha256').update(JSON.stringify(previous)).digest('hex'),
   '42154523c83c1c9ebf7eba3f2dcac2271b805119c201be3b5aac602e8f74aa16');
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
 }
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
  weaponsModule,armorModule,offhandsModule,equipmentGenerators,equipmentProgression]=await Promise.all([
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
  import('./js/data/weapons.mjs'),
  import('./js/data/armor.mjs'),
  import('./js/data/offhands.mjs'),
  import('./js/data/equipment-generators.mjs'),
  import('./js/data/equipment-progression.mjs')
 ]);
 const classTalentCatalogs=[
  aruspiceTalents.talents,conjuradorTalents.talents,evocadorTalents.talents,
  arcanistaTalents.talents,barbaroTalents.talents,encantadorTalents.talents,misticoTalents.talents
 ];
 const composedTalents={signature:talents.TAL.signature,...Object.assign({},...classTalentCatalogs)};
 const classTalentKeys=classTalentCatalogs.flatMap(catalog=>Object.keys(catalog));
 assert.equal(new Set(classTalentKeys).size,classTalentKeys.length,'class talent modules should not duplicate internal IDs');
 assert.deepEqual(Object.keys(talents.TAL),talents.TAL_ORDER,'the final catalog order must remain stable');
 assert.deepEqual(talents.TAL,Object.fromEntries(talents.TAL_ORDER.map(key=>[key,composedTalents[key]])),
  'the exported catalog must compose the class modules without changing any definition');
 assert.equal(classTalentKeys.length,567,'the seven class modules should contain 567 definitions plus the shared signature');
 assert.deepEqual(classTalentCatalogs.map(catalog=>Object.keys(catalog).length),[54,178,63,56,80,76,60]);
 const abilityClassCatalogs=[
  aruspiceAbilities.abilities,conjuradorAbilities.abilities,evocadorAbilities.abilities,
  arcanistaAbilities.abilities,barbaroAbilities.abilities,encantadorAbilities.abilities,misticoAbilities.abilities
 ];
 const abilitySnapshot={keys:Object.keys(catalogs.S),catalog:catalogs.S};
 assert.equal(crypto.createHash('sha256').update(JSON.stringify(abilitySnapshot)).digest('hex'),
  '0dcfc414c842d97737157757d0c626fc55f94be109bfd806595fe967e403499f',
  'the final ability catalog keys, values, properties, and order must match the pre-extraction snapshot');
 assert.deepEqual(catalogs.S,abilityData.S,'the catalog barrel must expose the same composed production catalog');
 assert.deepEqual(abilityClassCatalogs.map(catalog=>Object.keys(catalog).length),[28,69,35,37,28,35,8]);
 assert.equal(Object.keys(abilityData.S).length,253);
 assert.equal(Object.keys(abilityData.RANGE_RULES).length,204);
 assert.equal(abilityData.FIXED_WEAPON_SKILLS.size,33);
 const abilityConfigSnapshot={
  rangeRules:abilityData.RANGE_RULES,
  fixedWeaponSkills:[...abilityData.FIXED_WEAPON_SKILLS]
 };
 assert.equal(crypto.createHash('sha256').update(JSON.stringify(abilityConfigSnapshot)).digest('hex'),
  'f16f9a2400fa81509f6b0d6d3fc750782f4c47721c791859d8f07891acfeb3fa',
  'range rules and fixed-weapon classifications must match the pre-extraction configuration');
 assert.equal(new Set(abilityClassCatalogs.flatMap(catalog=>Object.keys(catalog))).size,
  abilityClassCatalogs.reduce((sum,catalog)=>sum+Object.keys(catalog).length,0),
  'class ability modules must not claim the same ability identifier');
 for(const catalog of abilityClassCatalogs)assert.deepEqual(catalog,Object.fromEntries(
  Object.keys(catalog).map(key=>[key,catalogs.S[key]])
 ));
 console.log('Habilidades: 253 definiciones, orden, valores, reglas de alcance y clasificaciones OK');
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
 const deepSerialize=value=>JSON.stringify(value,(key,item)=>item===undefined?{$undefined:true}:item);
 const equipmentHash=value=>crypto.createHash('sha256').update(deepSerialize(value)).digest('hex');
 const expectedEquipmentHashes={
  WEAP:'52a5b291b98b04ef1aa96634ef3ff5b23084702e3025993060d97e34708d02f5',
  WREQ:'b7545accfa5fd308c58f2432eef24513c217f0a1be70eba2855afe443085d097',
  WEAPON_ATTRS:'c1bb46df364fb9e6f93539b931666a3fbde836008e7ad75356de386313dfd64e',
  OFFHAND:'4a256e9a5e33fe1eb051580eadbaad425eac98c67043cb5b316a5bb2c2ce12b3',
  ARM:'6bccfafc20df2051b6022cee8e778273be83646dc2b17a4f28cfc4f0344e6af4',
  WEAPON_FAMILY:'ee69ebcdde166ba803d2a904d3744ae30061b21e6ee77d504b68955a599619f8',
  SPELL_ADJUSTMENT_093:'35d0ced866498d57697086241074ae0c185d8f887fc9a4c8230a6a89e5426eed',
  COSTS_55:'f35dae4128bfb127e30d166ada288384737c65568312e1caba391b72c013675a',
  LEGACY_WEAPON_REQUIREMENTS_55:'f1f76a13d85025b27c0cbee1640d2674902e7d47c474ce440074955d8b4ac93b',
  LEGACY_ARMOR_REQUIREMENTS_55:'8639e682b75d72f879decc8e3fcf3debdd542b276da8c38b53af7c41c2b14cce',
  LEGACY_OFFHAND_REQUIREMENTS_55:'128fddfbc208e1eb8a3067850a5a78599cfee449dc3b29f50bd8a3c872f1c737',
  ARMOR_BUCKETS_55:'d709d6ef5eb896abb09368a2fc1c8e5adfaaba37b1ce74a677eef900aa2b66a3',
  ITEMS:'cb71c0b451eddbad1afd3c4eac1af8c6ad1210562c1c01c18339da446961d753',
  THROW_ITEMS:'b0072ccd9c7e205f33c896c2af0178ac4372f316096d16b0b1a51c15397fc00d',
  THROW_SKILLS:'24e27a0edf8509df5b8c4ebe9c5df1dc54aae358023e5b39a1a24d7655be35db',
  AMMO_BAGS:'82fa79b5b44f7ed638fc5058a9e9e08e853d58c027b03284645187ba69b5f3a0'
 };
 const currentEquipmentSnapshot=()=>({
  WEAP:catalogs.WEAP,WREQ:catalogs.WREQ,WEAPON_ATTRS:catalogs.WEAPON_ATTRS,
  OFFHAND:catalogs.OFFHAND,ARM:catalogs.ARM,WEAPON_FAMILY:catalogs.WEAPON_FAMILY,
  SPELL_ADJUSTMENT_093:catalogs.SPELL_ADJUSTMENT_093,COSTS_55:equipmentProgression.COSTS_55,
  LEGACY_WEAPON_REQUIREMENTS_55:catalogs.LEGACY_WEAPON_REQUIREMENTS_55,
  LEGACY_ARMOR_REQUIREMENTS_55:catalogs.LEGACY_ARMOR_REQUIREMENTS_55,
  LEGACY_OFFHAND_REQUIREMENTS_55:catalogs.LEGACY_OFFHAND_REQUIREMENTS_55,
  ARMOR_BUCKETS_55:[...catalogs.ARMOR_BUCKETS_55],
  ITEMS:items.ITEMS,THROW_ITEMS:throwables.THROW_ITEMS,
  THROW_SKILLS:throwables.THROW_SKILLS,AMMO_BAGS:throwables.AMMO_BAGS
 });
 const checkEquipmentHashes=label=>{
  const snapshot=currentEquipmentSnapshot();
  for(const [key,expected] of Object.entries(expectedEquipmentHashes)){
   assert.equal(equipmentHash(snapshot[key]),expected,`${label}: ${key} debe conservar valores, propiedades, índices y orden previos a la extracción`);
  }
 };
 checkEquipmentHashes('módulos importados');
 assert.deepEqual(Object.keys(catalogs.OFFHAND),Object.keys(offhandsModule.OFFHAND));
 assert.deepEqual(catalogs.WEAP,weaponsModule.WEAP);
 assert.deepEqual(catalogs.ARM,armorModule.ARM);
 assert.deepEqual(Object.keys(catalogs.WEAP),Object.keys(weaponsModule.WEAP));
 assert.equal(weaponsModule.BASE_WEAP.length,12);
 assert.equal(weaponsModule.BASE_WREQ.length,12);
 assert.deepEqual(Object.keys(weaponsModule.BASE_WEAPON_ATTRS),['9','10','11']);
 assert.equal(armorModule.BASE_ARM.length,11);
 assert.deepEqual(Object.keys(offhandsModule.BASE_OFFHAND),['none','shield','knife','focus','manual','cell']);
 const deepFreeze=value=>{
  if(value&&typeof value==='object'&&!Object.isFrozen(value)){
   Object.freeze(value);
   for(const child of Object.values(value))deepFreeze(child);
  }
  return value;
 };
 const frozenWeapons=[structuredClone(weaponsModule.BASE_WEAP),structuredClone(weaponsModule.BASE_WREQ),structuredClone(weaponsModule.BASE_WEAPON_ATTRS)];
 const frozenArmor=structuredClone(armorModule.BASE_ARM);
 const frozenOffhand=structuredClone(offhandsModule.BASE_OFFHAND);
 frozenWeapons.forEach(deepFreeze);deepFreeze(frozenArmor);deepFreeze(frozenOffhand);
 const builtWeapons=equipmentGenerators.buildWeaponsCatalog(...frozenWeapons);
 const builtArmor=equipmentGenerators.buildArmorCatalog(frozenArmor);
 const builtOffhand=equipmentGenerators.buildOffhandCatalog(frozenOffhand);
 assert.equal(deepSerialize(builtWeapons.WEAP),deepSerialize(catalogs.WEAP),'las armas finales deben componerse desde sus definiciones base');
 assert.equal(deepSerialize(builtWeapons.WREQ),deepSerialize(catalogs.WREQ));
 assert.equal(deepSerialize(builtWeapons.WEAPON_ATTRS),deepSerialize(catalogs.WEAPON_ATTRS));
 assert.equal(deepSerialize(builtWeapons.WEAPON_FAMILY),deepSerialize(catalogs.WEAPON_FAMILY));
 assert.equal(deepSerialize(builtWeapons.SPELL_ADJUSTMENT_093),deepSerialize(catalogs.SPELL_ADJUSTMENT_093));
 assert.equal(deepSerialize(builtWeapons.LEGACY_WEAPON_REQUIREMENTS_55),deepSerialize(catalogs.LEGACY_WEAPON_REQUIREMENTS_55));
 assert.equal(deepSerialize(builtArmor.ARM),deepSerialize(catalogs.ARM),'las armaduras finales deben componerse desde sus definiciones base');
 assert.equal(deepSerialize(builtArmor.LEGACY_ARMOR_REQUIREMENTS_55),deepSerialize(catalogs.LEGACY_ARMOR_REQUIREMENTS_55));
 assert.equal(deepSerialize([...builtArmor.ARMOR_BUCKETS_55]),deepSerialize([...catalogs.ARMOR_BUCKETS_55]));
 assert.equal(deepSerialize(builtOffhand.OFFHAND),deepSerialize(catalogs.OFFHAND),'el equipo secundario final debe componerse desde sus definiciones base');
 assert.equal(deepSerialize(builtOffhand.LEGACY_OFFHAND_REQUIREMENTS_55),deepSerialize(catalogs.LEGACY_OFFHAND_REQUIREMENTS_55));
 const builtWeaponsAgain=equipmentGenerators.buildWeaponsCatalog(...frozenWeapons);
 const builtArmorAgain=equipmentGenerators.buildArmorCatalog(frozenArmor);
 const builtOffhandAgain=equipmentGenerators.buildOffhandCatalog(frozenOffhand);
 builtWeapons.WEAP[0][0]='alterado';builtWeapons.WREQ[0]=999;builtWeapons.WEAPON_ATTRS[9][1]=999;
 builtWeapons.WEAPON_FAMILY[0]=-1;builtWeapons.SPELL_ADJUSTMENT_093[30]=0;builtWeapons.LEGACY_WEAPON_REQUIREMENTS_55[0]=999;
 builtArmor.ARM[5].attrs[3]=999;builtArmor.ARM[0].name='alterado';builtArmor.LEGACY_ARMOR_REQUIREMENTS_55[0]=999;
 builtOffhand.OFFHAND.focus.attrs[3]=999;builtOffhand.OFFHAND.shield.name='alterado';builtOffhand.LEGACY_OFFHAND_REQUIREMENTS_55.none=999;
 assert.equal(catalogs.WEAP[0][0],'Machete industrial','los catálogos exportados no deben compartir referencias con los generadores');
 assert.equal(catalogs.WREQ[0],0);
 assert.equal(catalogs.WEAPON_ATTRS[9][1],2);
 assert.equal(catalogs.WEAPON_FAMILY[0],0);
 assert.equal(catalogs.ARM[5].attrs[3],2);
 assert.equal(catalogs.ARM[0].name,'Ropa de aprendiz');
 assert.equal(catalogs.OFFHAND.focus.attrs[3],2);
 assert.equal(catalogs.OFFHAND.shield.name,'Escudo antidisturbios');
 assert.equal(deepSerialize(builtWeaponsAgain.WEAP),deepSerialize(catalogs.WEAP),'generar de nuevo debe producir un catálogo limpio e independiente');
 assert.equal(deepSerialize(builtArmorAgain.ARM),deepSerialize(catalogs.ARM));
 assert.equal(deepSerialize(builtOffhandAgain.OFFHAND),deepSerialize(catalogs.OFFHAND));
 const baseWeaponsAfter=[weaponsModule.BASE_WEAP,weaponsModule.BASE_WREQ,weaponsModule.BASE_WEAPON_ATTRS];
 assert.equal(deepSerialize(baseWeaponsAfter),deepSerialize([frozenWeapons[0],frozenWeapons[1],frozenWeapons[2]]),'los generadores no deben mutar las definiciones base');
 assert.equal(deepSerialize(armorModule.BASE_ARM),deepSerialize(frozenArmor));
 assert.equal(deepSerialize(offhandsModule.BASE_OFFHAND),deepSerialize(frozenOffhand));
 checkEquipmentHashes('módulos tras componer catálogos');
 console.log('Equipamiento 2.3: catálogos finales, hashes, composición base y pureza de generadores OK');
 require('./tests/helpers/portrait-assets.cjs')(base,__dirname);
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
 assert.equal(Object.keys(C).length,7);
 assert.equal(Object.keys(S).length,253);
 assert.equal(Object.keys(TAL).length,568);
 assert.equal(ULT.length,18);
 assert.equal(WEAP.length,277);
 assert.equal(ARM.length,217);
 assert.equal(Object.keys(THROW_ITEMS).length,5);
 assert.equal(Object.keys(REL).length,37);
 assert.equal(Object.keys(RELIC_CATALOG).length,30);
 assert.equal(Object.keys(BOOKS).length,11);
 assert.equal(Object.keys(TRAITS).length,20);
 assert.equal(MAPS.length,5);
 assert.equal(Object.keys(types50).length,7);
 console.log('Catálogos: clases, habilidades/talentos por clase, equipo, reliquias, progresión, mapas y arquetipos OK');
});
probar(function catalogosModulares22() {
 const assert=require('node:assert/strict');
 const arcIds=['acDis','acVoid','acSing','acDrain','acGather','acVolley','acExtract','acEmbed',
  'acPush','acPull','acCollision','acTeleport','acSlow','acHaste','acZone','acSheep',
  'acClone','acGravity','acSwap','acCollapse','acHug','acTouch','acVamp','acChrono',
  'acHyper','acWish','acHole','acOmni','acUbi'];
 const techIds=['enRepair','enShoulder','enIntense','enCharged','enSuper','enSkate','enGrenade','enContact','enProximity',
  'enEdge','enCrit','enFocus','enBlunt','enDrive','enChannel','enLife','enWill','enInsight','enAdapt','enSkill','enLight'];
 const arcExcluded=['acOmniNext','acUbiSwap','acStar'];
 const techExcluded=['enTime','enSuit','enMaster','enEject','enHarpoon','enDismantle','enMissile','enFlare','enHeavy','enImprove'];
 assert.equal(arcIds.length,29);
 assert.equal(techIds.length,21);
 assert.deepEqual(Object.keys(ARC),arcIds,'ARC debe contener exactamente las 29 habilidades originales');
 assert.deepEqual(Object.keys(tech32),techIds,'tech32 debe contener exactamente las 21 habilidades originales');
 assert.deepEqual(ARC,Object.fromEntries(arcIds.map(k=>[k,S[k]])),'ARC debe conservar las definiciones de S');
 assert.deepEqual(tech32,Object.fromEntries(techIds.map(k=>[k,S[k]])),'tech32 debe conservar las definiciones de S');
 assert.deepEqual(arcIds,[...C.arcanista.skills],'ARC debe coincidir con el catálogo aprendible del arcanista');
 for(const k of techIds)assert.ok(C.encantador.skills.includes(k),k+' debe seguir en el catálogo del encantador');
 for(const k of arcExcluded){
  assert.ok(Object.hasOwn(S,k),k+' debe permanecer en S');
  assert.ok(!Object.hasOwn(ARC,k),k+' no debe pertenecer a ARC');
 }
 for(const k of techExcluded){
  assert.ok(Object.hasOwn(S,k),k+' debe permanecer en S');
  assert.ok(Object.hasOwn(RANGE_RULES,k),k+' debe conservar su regla de alcance');
  assert.ok(!Object.hasOwn(tech32,k),k+' no debe pertenecer a tech32');
 }
 for(const k of ['laser','teleport','chrono','stars','drain'])assert.ok(Object.hasOwn(S,k),k+' debe conservarse en S');
 assert.equal(Object.keys(S).length,253,'S debe conservar sus 253 entradas');
 assert.equal(Object.keys(TAL).length,568,'TAL debe conservar sus 568 talentos');
 console.log('Regresiones 2.2: ARC (29), tech32 (21), S (253) y TAL (568) OK');
});
probar(function equipamientoCatalogs23() {
 const assert=require('node:assert/strict');
 const crypto=require('node:crypto');
 const hash=value=>crypto.createHash('sha256').update(JSON.stringify(value,(key,item)=>item===undefined?{$undefined:true}:item)).digest('hex');
 const expected={
  WEAP:'52a5b291b98b04ef1aa96634ef3ff5b23084702e3025993060d97e34708d02f5',
  WREQ:'b7545accfa5fd308c58f2432eef24513c217f0a1be70eba2855afe443085d097',
  WEAPON_ATTRS:'c1bb46df364fb9e6f93539b931666a3fbde836008e7ad75356de386313dfd64e',
  OFFHAND:'4a256e9a5e33fe1eb051580eadbaad425eac98c67043cb5b316a5bb2c2ce12b3',
  ARM:'6bccfafc20df2051b6022cee8e778273be83646dc2b17a4f28cfc4f0344e6af4',
  WEAPON_FAMILY:'ee69ebcdde166ba803d2a904d3744ae30061b21e6ee77d504b68955a599619f8',
  SPELL_ADJUSTMENT_093:'35d0ced866498d57697086241074ae0c185d8f887fc9a4c8230a6a89e5426eed',
  COSTS_55:'f35dae4128bfb127e30d166ada288384737c65568312e1caba391b72c013675a',
  LEGACY_WEAPON_REQUIREMENTS_55:'f1f76a13d85025b27c0cbee1640d2674902e7d47c474ce440074955d8b4ac93b',
  LEGACY_ARMOR_REQUIREMENTS_55:'8639e682b75d72f879decc8e3fcf3debdd542b276da8c38b53af7c41c2b14cce',
  LEGACY_OFFHAND_REQUIREMENTS_55:'128fddfbc208e1eb8a3067850a5a78599cfee449dc3b29f50bd8a3c872f1c737',
  ARMOR_BUCKETS_55:'d709d6ef5eb896abb09368a2fc1c8e5adfaaba37b1ce74a677eef900aa2b66a3'
 };
 const actual={WEAP,WREQ,WEAPON_ATTRS,OFFHAND,ARM,WEAPON_FAMILY,SPELL_ADJUSTMENT_093,COSTS_55,
  LEGACY_WEAPON_REQUIREMENTS_55,LEGACY_ARMOR_REQUIREMENTS_55,LEGACY_OFFHAND_REQUIREMENTS_55,
  ARMOR_BUCKETS_55:[...ARMOR_BUCKETS_55]};
 for(const [key,value] of Object.entries(expected))assert.equal(hash(actual[key]),value,`${key} debe coincidir con la referencia previa a la extracción`);
 assert.equal(WEAP.length,277);assert.equal(WREQ.length,277);assert.equal(WEAPON_FAMILY.length,277);
 assert.equal(Object.keys(WEAPON_ATTRS).length,61);assert.equal(Object.keys(OFFHAND).length,106);assert.equal(ARM.length,217);
 assert.equal(LEGACY_WEAPON_REQUIREMENTS_55.length,134);assert.equal(LEGACY_ARMOR_REQUIREMENTS_55.length,107);
 assert.equal(Object.keys(LEGACY_OFFHAND_REQUIREMENTS_55).length,51);
 assert.deepEqual(COSTS_55,[0,1,3,5,7,10,12,15,17,20,22,25,27,30,32,35,37,40,42,45,47,50]);
 assert.deepEqual(SPELL_ADJUSTMENT_093,{1:1,3:1,4:1,30:-2});
 assert.deepEqual(WEAP[0],['Machete industrial',2,1,1,'Sin efectos adicionales.']);
 assert.equal(WEAP[11][0],'Amplificador de campo');assert.deepEqual(WEAPON_ATTRS[11],{8:3});
 assert.equal(WEAP[12][0],'Machete industrial Mk I');
 assert.equal(WEAP[30][0],'Cuchilla de demolición');assert.equal(WEAP[30][1],3);assert.equal(WREQ[30],0);assert.equal(WEAPON_FAMILY[30],30);
 assert.equal(WEAP[133][0],'Cuchilla de demolición Mk X');assert.equal(WREQ[133],22);
 assert.equal(WEAP[276][0],'Cuchilla de demolición Mk XXI');assert.equal(WEAP[276][1],24);
 assert.equal(WREQ[276],50);assert.equal(WEAPON_FAMILY[276],30);
 assert.equal(weaponFamily(276),30);assert.equal(weaponFamily(5),5);
 for(const [weapon,adjustment] of [[0,0],[1,1],[3,1],[4,1],[9,0],[30,-2],[276,-2]])assert.equal(spellAdjustment({weapon}),adjustment);
 assert.equal(ARM[0].name,'Ropa de aprendiz');assert.equal(Object.hasOwn(ARM[0],'attrs'),false);
 assert.deepEqual([ARM[4].name,ARM[4].req,ARM[4].armor,ARM[4].dur,ARM[4].price],['Chaleco reforzado',1,1,6,10]);
 assert.equal(ARM[12].name,'Chaleco estándar Mk II');assert.equal(ARM[12].req,3);
 assert.equal(ARM[17].name,'Chaleco reforzado Mk I');assert.equal(ARM[17].req,3);
 assert.equal(ARM[150].name,'Chaleco reforzado Mk XX');assert.equal(ARM[150].req,50);
 assert.equal(ARM[216].name,'Chaqueta de puntería Mk XXI');assert.equal(ARM[216].req,50);assert.deepEqual(ARM[216].attrs,{7:24});
 assert.equal(ARM.filter(a=>Object.hasOwn(a,'attrs')).length,212);
 assert.equal(ARM.filter(a=>Object.hasOwn(a,'attrs')&&a.attrs===undefined).length,83,'la forma histórica con attrs:undefined debe conservarse');
 assert.equal(Object.hasOwn(ARM[11],'attrs'),true);assert.equal(ARM[11].attrs,undefined);
 assert.equal(ARMOR_BUCKETS_55 instanceof Map,true);
 assert.equal(ARMOR_BUCKETS_55.size,COSTS_55.length);
 const allArmorIndices=[];
 for(const cost of COSTS_55){
  const bucket=ARMOR_BUCKETS_55.get(cost);
  assert.ok(Array.isArray(bucket),`bucket ${cost}`);
  assert.deepEqual(bucket,ARM.flatMap((a,i)=>a.req===cost?[i]:[]));
  allArmorIndices.push(...bucket);
 }
 assert.equal(allArmorIndices.length,ARM.length);assert.equal(new Set(allArmorIndices).size,ARM.length);
 assert.deepEqual(Object.keys(OFFHAND).slice(0,17),['none','shield','knife','focus','manual','cell','shield1','knife1','focus1','manual1','cell1','shield2','knife2','focus2','manual2','cell2','shield3']);
 assert.equal(OFFHAND.none.req,0);assert.equal(OFFHAND.shield.block,1);assert.equal(OFFHAND.knife.knifeBonus,1);
 assert.deepEqual(OFFHAND.focus.attrs,{3:2});
 assert.equal(OFFHAND.shield20.name,'Escudo antidisturbios Mk XX');assert.equal(OFFHAND.shield20.req,50);assert.equal(OFFHAND.shield20.block,21);
 assert.equal(OFFHAND.focus20.name,'Foco portátil Mk XX');assert.equal(OFFHAND.focus20.req,50);assert.deepEqual(OFFHAND.focus20.attrs,{3:22});assert.equal(OFFHAND.focus20.desc,'+22 Astucia.');
 for(let i=0;i<WEAP.length;i++){
  assert.ok(Array.isArray(WEAP[i])&&WEAP[i].length===5,`arma ${i}`);
  assert.ok(Number.isInteger(WREQ[i])&&COSTS_55.includes(WREQ[i]),`requisito de arma ${i}`);
  assert.ok(Number.isInteger(WEAPON_FAMILY[i])&&WEAPON_FAMILY[i]>=0&&WEAPON_FAMILY[i]<WEAP.length,`familia de arma ${i}`);
 }
 for(const [index,attrs] of Object.entries(WEAPON_ATTRS))assert.ok([9,10,11].includes(WEAPON_FAMILY[Number(index)])&&attrs&&typeof attrs==='object',`atributos de arma ${index}`);
 for(const armor of ARM){
  assert.equal(typeof armor.name,'string');assert.equal(typeof armor.armor,'number');assert.equal(typeof armor.dur,'number');
  assert.equal(typeof armor.price,'number');assert.ok(COSTS_55.includes(armor.req),armor.name);
 }
 for(const [key,item] of Object.entries(OFFHAND))assert.ok(COSTS_55.includes(item.req),key);
 assert.deepEqual(LEGACY_ARMOR_REQUIREMENTS_55.slice(12,19),[2,1,2,1,2,2,3]);
 assert.equal(LEGACY_ARMOR_REQUIREMENTS_55[12],2);assert.equal(ARM[12].req,3);
 assert.equal(LEGACY_WEAPON_REQUIREMENTS_55[13],2);assert.equal(WREQ[13],3);
 assert.equal(LEGACY_OFFHAND_REQUIREMENTS_55.shield2,3);assert.equal(OFFHAND.shield2.req,5);
 assert.deepEqual(Object.keys(THROW_ITEMS),['knife','stone','shuriken','disc','tomahawk']);
 assert.deepEqual(Object.keys(AMMO_BAGS),['knife','shuriken','disc','stone']);
 assert.deepEqual(Object.keys(THROW_SKILLS),['throwKnife','throwStone','throwShuriken','throwDisc','throwTomahawk']);
 for(const [key,item] of Object.entries(THROW_ITEMS)){
  assert.equal(THROW_SKILLS[item.skill],key);
  assert.equal(ITEMS[key].name,item.name);
  assert.equal(ITEMS[key].desc,`Daño del arma principal +${item.bonus}; alcance movimiento${item.range?' +'+item.range:''}. Consume una acción.`);
 }
 for(const [key,bag] of Object.entries(AMMO_BAGS)){
  assert.ok(Object.hasOwn(THROW_ITEMS,key),key);
  assert.equal(bag.prices.length,bag.counts.length-1,key);
  assert.ok(bag.counts.every((count,i)=>i===0||count>bag.counts[i-1]),key);
 }
 assert.equal(bagLevel({},'knife'),0);
 assert.equal(bagLevel({ammoBags:{knife:99,shuriken:2}},'knife'),4);
 assert.equal(bagLevel({ammoBags:{knife:99,shuriken:2}},'shuriken'),2);
 assert.equal(startingAmmo({},'knife'),5);assert.equal(startingAmmo({},'tomahawk'),0);
 assert.equal(startingAmmo({ammoBags:{knife:2}},'knife'),15);
 const shooter={inventory:{},ammoBags:{knife:2,shuriken:4}};
 refillAmmo(shooter);
 assert.deepEqual(shooter.inventory,{knife:15,stone:0,shuriken:12,disc:0,tomahawk:0});
 console.log('Regresiones 2.3: catálogos de equipo, hashes, índices, arrojadizas y munición OK');
});
probar(function compatibilidadEquipamiento23() {
 const assert=require('node:assert/strict');
 const crypto=require('node:crypto');
 const oldGame={log:[],party:[
  {id:'p0',name:'Vieja',weapon:13,gear:{armor:12},offhand:'shield2'},
  {id:'p1',name:'Nueva',weapon:0,gear:{armor:1},offhand:'none'}
 ],enemies:[{id:'e0',name:'Antiguo',weapon:13,gear:{armor:12},offhand:'shield2'}]};
 migrate55(oldGame);
 assert.equal(oldGame.scale55,true);
 assert.deepEqual(oldGame.party[0].legacy55,{weapon:13,armor:12,offhand:'shield2'});
 assert.equal(oldGame.party[1].legacy55,undefined);
 assert.deepEqual(oldGame.enemies[0].legacy55,{weapon:13,armor:12,offhand:'shield2'});
 assert.equal(WREQ[13],3);assert.equal(ARM[12].req,3);assert.equal(OFFHAND.shield2.req,5);
 assert.equal(pieceCost55(oldGame.party[0],'weapon',13),2);
 assert.equal(pieceCost55(oldGame.party[0],'armor',12),2);
 assert.equal(pieceCost55(oldGame.party[0],'offhand','shield2'),3);
 assert.equal(pieceCost55(oldGame.party[0],'weapon',0),WREQ[0]);
 assert.equal(pieceCost55(oldGame.party[0],'offhand','shield1'),OFFHAND.shield1.req);
 assert.equal(pieceCost55({legacy55:{offhand:'shield2'}},'offhand','shield1'),OFFHAND.shield1.req);
 assert.equal(pieceCost55({},'weapon',13),WREQ[13]);
 const frozenGame=JSON.stringify(oldGame);
 migrate55(oldGame);
 assert.equal(JSON.stringify(oldGame),frozenGame,'migrate55 debe ser idempotente');
 assert.equal(offhandItem(oldGame.party[0]).name,'Escudo antidisturbios Mk II');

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
probar(function descripcionesAuxiliares22() {
 const assert=require('node:assert/strict');
 render=()=>{};save=()=>true;
 function world(cls,extra={}){
  const p={id:'p0',name:'Ada',cls,attrs:zeroAttrs(),level:10,weapon:0,hp:100,fv:20,actions:5,attacks:0,
   armor:0,armorDur:0,gear:{armor:1,relics:[]},talents:[],learned:{},inventory:{stone:0,knife:0,shuriken:0,disc:0,tomahawk:0},
   conjured:{},used:{},talTurn:{},pain:{},saves:0,x:1,y:1,...extra};
  const e={id:'e0',name:'E0',hp:10000,max:10000,x:2,y:1,range:1,armor:0,armorDur:0,stun:0,root:0};
  const e2={id:'e1',name:'E1',hp:10000,max:10000,x:4,y:1,range:1,armor:0,armorDur:0,stun:0,root:0};
  state={party:[p],order:['p0'],active:0,phase:'battle',enemies:[e,e2],fam:[],walls:[],log:[],
   stage:0,round:1,airZones:[],geysers:[],acZones:[]};
  acOmni=null;selected='move';
  return {p,e,e2};
 }
 const descs={
  enTime:'3 acciones. Requiere Disparo de pulsos y pistola. Seis disparos normales gratis durante este turno, incluso si agotas el Aura.',
  enSuit:'3 acciones. 15 + nivel en PS propios, 3 de protección, +5 Fuerza, +3 al golpe cuerpo a cuerpo y −2 de movimiento (mínimo 1). Permite Eyección.',
  enMaster:'3 acciones. +5 Agilidad, Versatilidad y Aguante para ti o un compañero hasta el final del combate. Conserva los demás encantamientos.',
  enEject:'1 acción. Salta hasta 4 casillas y destruye el exotraje. Daño igual a tu nivel a enemigos adyacentes al punto de partida.'
 };
 {
  const {p}=world('encantador');
  for(const [k,text] of Object.entries(descs)){
   assert.equal(skillDescription(p,k,1),text,k+' debe mostrar su descripción correcta');
   assert.equal(skillDef(p,k)[4],text,k+' debe conservar su descripción en skillDef');
  }
  const arc=world('arcanista').p;
  assert.equal(skillDescription(arc,'acOmniNext',1),'Elige el siguiente enemigo o termina la secuencia.');
  assert.equal(skillDescription(arc,'acUbiSwap',1),'Intercambia gratuitamente la posición con una copia.');
  assert.equal(skillDef(arc,'acOmniNext')[4],'Elige el siguiente enemigo o termina la secuencia.');
  assert.equal(skillDef(arc,'acUbiSwap')[4],'Intercambia gratuitamente la posición con una copia.');
 }
 {
  const levels={aruspice:5,conjurador:5,evocador:5,arcanista:5,barbaro:10,encantador:10,mistico:5};
  for(const [cls,level] of Object.entries(levels)){
   const {p}=world(cls);
   const html=wisdomUI(p,'p0',false);
   assert.ok(html.includes('Definitivas: nivel '+level),cls+' debe indicar nivel '+level+' para sus definitivas');
   const ults=C[cls].skills.filter(k=>ULT.includes(k));
   for(const k of ults){
    const base={...p,level:5,learned:cls==='encantador'&&k==='enTime'?{pulse:1}:{}};
    if(level===10)assert.equal(canRank(base,k),false,cls+' no debe permitir aprender '+k+' en nivel 5');
    const top={...base,level:10};
    assert.equal(canRank(top,k),true,cls+' debe permitir aprender '+k+' en nivel 10');
   }
  }
  const {p}=world('encantador',{learned:{enSuit:1},level:5});
  assert.equal(canUseSkill(p,'enSuit'),false,'las definitivas del encantador no están disponibles en nivel 5');
  p.level=10;p.actions=3;
  assert.equal(canUseSkill(p,'enSuit'),true,'las definitivas del encantador están disponibles en nivel 10');
 }
 {
  const {p,e}=world('arcanista',{level:5,learned:{},attrs:zeroAttrs().map((v,i)=>i===8?3:v),actions:2,fv:5});
  p.acStars=acStarCount(p);
  assert.equal(p.acStars,1);
  selected='acStar';
  assert.ok(valid(p,'acStar',e.x,e.y));
  const hp=e.hp,actions=p.actions,fv=p.fv;
  act(e.x,e.y);
  assert.equal(hp-e.hp,1,'Lluvia de estrellas debe infligir 1 daño fijo');
  assert.equal(p.acStars,0,'cada estrella se consume al impactar');
  assert.equal(p.actions,actions,'la estrella no consume acción');
  assert.equal(p.fv,fv,'la estrella no consume FV');
 }
 {
  const {p,e,e2}=world('arcanista',{level:5,learned:{acOmni:1},actions:3,fv:10});
  selected='acOmni';
  assert.ok(valid(p,'acOmni',e.x,e.y));
  const hp=e.hp;
  act(e.x,e.y);
  assert.ok(e.hp<hp,'Omnicorte debe dañar al primer objetivo');
  assert.equal(selected,'acOmniNext','tras Omnicorte debe quedar seleccionada la continuación auxiliar');
  assert.equal(acOmni.left,4);
  const actions=p.actions,fv=p.fv,hp2=e2.hp;
  assert.ok(valid(p,'acOmniNext',e2.x,e2.y));
  act(e2.x,e2.y);
  assert.ok(e2.hp<hp2,'Continuar Omnicorte debe dañar al siguiente objetivo');
  assert.equal(acOmni.left,3);
  assert.equal(p.actions,actions,'Continuar Omnicorte no consume acción');
  assert.equal(p.fv,fv,'Continuar Omnicorte no consume FV');
 }
 {
  const {p,e}=world('arcanista',{level:5,learned:{acUbi:1},actions:3,fv:10});
  selected='acUbi';
  assert.ok(valid(p,'acUbi',2,2));
  act(2,2);
  const copies=state.fam.filter(f=>f.acUbi&&f.owner===p.id&&alive(f));
  assert.equal(copies.length,5,'Ubicuidad debe crear cinco reflejos');
  const copy=copies[0],px=p.x,py=p.y,cx=copy.x,cy=copy.y;
  selected='acUbiSwap';
  assert.ok(valid(p,'acUbiSwap',cx,cy));
  const actions=p.actions,fv=p.fv;
  act(cx,cy);
  assert.deepEqual([p.x,p.y,copy.x,copy.y],[cx,cy,px,py],'Intercambiar reflejo debe permutar las posiciones');
  assert.equal(p.acUsed.ubiSwap,1);
  assert.equal(p.actions,actions,'Intercambiar reflejo no consume acción');
  assert.equal(p.fv,fv,'Intercambiar reflejo no consume FV');
  assert.ok(!valid(p,'acUbiSwap',copy.x,copy.y),'solo se permite un intercambio por turno');
  assert.ok(Object.hasOwn(S,'acStar')&&Object.hasOwn(S,'acOmniNext')&&Object.hasOwn(S,'acUbiSwap'));
 }
 {
  const {p,e}=world('encantador',{level:10,learned:{enSuit:1,enEject:1},actions:4,fv:20});
  selected='enSuit';
  assert.ok(valid(p,'enSuit',p.x,p.y));
  act(p.x,p.y);
  assert.deepEqual(p.suit37,{hp:25,max:25});
  assert.equal(p.ultUsed,true,'Exotraje debe marcar la definitiva como usada');
  assert.equal(p.actions,1,'Exotraje consume 3 acciones');
  const hp=e.hp;
  selected='enEject';
  assert.ok(valid(p,'enEject',1,4));
  act(1,4);
  assert.equal(p.suit37,undefined,'Eyección destruye el exotraje');
  assert.deepEqual([p.x,p.y],[1,4]);
  assert.equal(hp-e.hp,10,'Eyección inflige el nivel a los enemigos adyacentes al origen');
  assert.equal(p.actions,0);
 }
 console.log('Descripciones de definitivas, Eyección y acciones auxiliares arcanas OK');
});
probar(function talentLearning() {
 const assert=require('node:assert').strict;
 const p={id:'p0',cls:'conjurador',level:3,talents:[],learned:{},tp:1};
 assert.equal(canTalent(p,'fire'),true);
 p.talents=['fire'];
 assert.equal(canTalent(p,'water'),false,'a second specialization is unavailable before level 4');
 p.level=4;
 assert.equal(canTalent(p,'water'),true);
 p.talents=['fire','water'];
 assert.equal(canTalent(p,'air'),false,'a third specialization is unavailable before level 7');
 p.level=7;
 assert.equal(canTalent(p,'air'),true);
 p.talents.push('air');
 p.level=10;
 assert.equal(validSpecs(p),true);
 assert.equal(needsTempest(p),true);
 assert.deepEqual(talentOptions(p),['tempestSpec']);
 assert.equal(canTalent(p,'tempestSpec'),true);
 p.talents.push('tempestSpec');
 p.level=9;
 assert.equal(validSpecs(p),false);

 const barbarian={id:'p1',cls:'barbaro',level:20,talents:[],learned:{},tp:1};
 assert.equal(canTalent(barbarian,'baScavenge4'),false,'Rebuscar IV requires Rebuscar III');
 barbarian.talents=['baScavenge3'];
 assert.equal(canTalent(barbarian,'baScavenge4'),true);
 const engineer={id:'p2',cls:'encantador',level:20,talents:[],learned:{},tp:1};
 assert.equal(canTalent(engineer,'enFeedback'),false,'Retroalimentación requires Disparo rápido');
 engineer.talents=['enRapid'];
 assert.equal(canTalent(engineer,'enFeedback'),true);
 console.log('Talentos: requisitos de rango, niveles de especialización y Tempestad OK');
});
probar(function talentOptionsByLevel() {
 const assert=require('node:assert').strict;
 const levels=[1,4,5,7,10,13,16,20];
 const expected={
  aruspice:[54,30],conjurador:[[159,84],[160,85],[160,85],[161,85],[175,93],[175,93],[175,93],[175,93]],
  evocador:[63,32],arcanista:[56,31],barbaro:[80,36],encantador:[76,33],mistico:[60,28]
 };
 for(const [cls,baseline] of Object.entries(expected))for(let i=0;i<levels.length;i++){
  const level=levels[i];
  const talents=cls==='conjurador'
   ?['fire','water','air','earth','wild','normality','distortion',...(level>=10?['tempestSpec']:[])]
   :[];
  const player={id:'p0',cls,level,talents,learned:{}};
  const options=talentOptions(player);
  const learnable=options.filter(key=>canTalent(player,key));
  const [optionCount,learnableCount]=Array.isArray(baseline[0])?baseline[i]:baseline;
  assert.equal(options.length,optionCount,`${cls} options at level ${level}`);
  assert.equal(learnable.length,learnableCount,`${cls} learnable talents at level ${level}`);
 }
 console.log('Talentos: opciones y disponibilidad por clase y nivel OK');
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
 assert(talentOptions(aruspice).includes('wildAruspice'));
 assert(!talentOptions(aruspice).includes('wild'));
 assert(talentOptions(conjurador).includes('wild'));
 assert.equal(talRank({...aruspice,talents:['wildAruspice']},'wildAruspice'),1);
 assert.equal(talRank({...aruspice,talents:['wildAruspice2']},'wildAruspice'),2);
 assert.equal(talRank({...aruspice,talents:['wild']},'wildAruspice'),0);
 assert.equal(talRank({...aruspice,talents:['wildAruspice']},'wild'),0);
 assert(talentUI(aruspice,0,false).includes('Instinto salvaje I'));
 assert(!talentUI(aruspice,0,false).includes('Especialización en Salvaje'));
 assert(talentUI(conjurador,1,false).includes('Especialización en Salvaje'));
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
probar(function regression27(){
 const assert=require('node:assert/strict');
 const hash=require('node:crypto').createHash('sha256');
 let count=0;
 const talents={
  aruspice:['devotion2','deer','wildAruspice2'],conjurador:['earth','earthSkin2','cjAdapt'],
  barbaro:['baPower2','baReflex'],evocador:['evLead2','evStrike3'],
  arcanista:['acLuck','acSky2'],encantador:['enGenius2','enOver','enRes','enPerfect2'],
  mistico:['ecoAdapt','ecoKnow','ecoSpeed2','ecoVar','ecoLegacy','ecoSym2']
 };
 function hero(cls,id,level){
  return {id,cls,name:cls,level,attrs:ATTR.map((_,i)=>(i*7+level)%17),weapon:0,
   gear:{armor:1,relics:[]},hp:8,fv:5,x:1,y:1,learned:{},talents:[],offhand:'none'};
 }
 function record(p){
  const attributes=ATTR.map((_,i)=>effectiveAttr(p,i));
  const stats=getStats(p);
  assert(Object.values(stats).every(Number.isFinite),p.cls);
  hash.update(JSON.stringify([p.cls,p.level,attributes,stats,strengthTotal(p),wisdom(p),
   armContribution(p,true),armContribution(p,false,true),skill58(p,'shout'),skill58(p,'hit')])+'\n');
  count++;
 }
 for(const cls of Object.keys(C))for(const level of [1,3,5,7,10,13,20,32]){
  for(const weapon of [0,3])for(const mode of ['draft','camp','battle','spent','loading']){
   const p=hero(cls,'p0',level),a=hero('barbaro','p1',9),m=hero('mistico','p2',7);
   p.weapon=weapon;
   a.talents=[partyAuraKeys[0],partyAuraKeys[1],partyAuraKeys[4]+'2'];
   a.auraSpent=mode==='spent';
   m.talents=['echoBond','echoBond2','ecoSym2'];
   m.copyAlly=p.id;m.x=2;
   state={phase:mode==='camp'?'camp':'battle',party:[p,a,m],fam:[],enemies:[],stage:2,round:1,
    traits:['constitution','dynamism','dynamism','illumination'],relicInventory:[]};
   if(mode==='draft'){
    draft=[p,a];delete p.id;delete a.id;state=null;record(p);continue;
   }
   p.talents=talents[cls].slice();
   p.bookAttrs=ATTR.map((_,i)=>i%3);
   p.gear.armor=level%5;
   p.gear.relics=weapon?['colossusGauntlet','ancientBlood']:['lens','ward'];
   p.hp=level%2?1:30;
   if(cls==='mistico'){
    p.copyAlly=a.id;p.ecoSeen=['x','y'];p.copyEnemy={armor:2,agility:3,luck:5};
   }
   if(cls==='aruspice')p[['wolf','bear','tiger'][level%3]]=true;
   if(mode!=='camp'){
    Object.assign(p,{distortionMarks:level%6,acFadeLoads:level%4,acHasteMove:1,
     earthDazedActive:2,earthGuard:1,armorBroken:true,bone31:1,baOrch:2,
     suit37:level%2===1,master37:2,forge45:3,weapon32:{k:'enChannel',n:2},
     armor32:{k:'enAdapt',n:3,master47:2,owner:p.id}});
   }
   if(mode==='loading'){
    const saved=state;
    // La carga puede tener una campaña distinta de la activa.
    state={...saved,phase:'camp'};
    auraContext(saved,()=>record(p));state=saved;
   }else record(p);
  }
 }
 for(const cls of Object.keys(C)){
  const p=hero('mistico','p0',12),q=hero(cls,'p1',7);
  p.talents=talents.mistico.slice();p.copyAlly=q.id;
  state={phase:'battle',party:[p,q],fam:[],enemies:[],stage:1};
  ecoCtx={p,old:{cls:p.cls,talents:p.talents,learned:p.learned}};
  p.cls=cls;p.talents=talents[cls].slice();
  try{record(p)}finally{ecoRestore()}
 }
 assert.equal(count,567);
 // Referencia obtenida en 2.6 antes de extraer las fórmulas.
 assert.equal(hash.digest('hex'),'e6f901443c26400f858020a105c8587fe0f4ba9c24685218ca4f15e51942e93b');
 console.log('Fase 2.7: 567 fichas, atributos y daños idénticos a 2.6 OK');
});

probar(function checks58() {
{
const assert=require('assert').strict;
let p={id:'p0',name:'P',cls:'encantador',attrs:Array(10).fill(0),talents:[],learned:{pulse:1},weapon:0,level:5,hp:8,actions:10,fv:0,gear:{armor:1,relics:[]},x:1,y:1,inventory:{stone:3},used:{},attacks:0,talTurn:{},pain:{},saves:0,armorDur:1},t={id:'e0',name:'E',hp:10000,max:10000,range:2,x:1,y:2};
state={party:[p],order:['p0'],active:0,phase:'battle',enemies:[t],fam:[],walls:[],airZones:[],geysers:[],log:[],stage:1,round:1};
const F=Math.floor;
function zero(){p.attrs.fill(0)}
for(const cls in C){
 p.cls=cls;
 for(const w of [0,3]){
 p.weapon=w;zero();let b=getStats(p),stone=ammoDamage(p,'throwStone');
 for(let i=0;i<10;i++)for(let n=0;n<=31;n++){
 zero();p.attrs[i]=n;
 let a=getStats(p),u=(j,k)=>i===j?F(n/k):0;
 assert.equal(a.hp-b.hp,2*u(4,1)+u(6,3)+(cls==='conjurador'?u(8,3):0),cls+' '+i+' '+n);
 assert.equal(a.fv-b.fv,u(5,1)+u(3,5));assert.equal(a.regen,u(5,3));assert.equal(a.hpRegen,u(4,5));
 assert.equal(a.dur-b.dur,u(1,5));assert.equal(a.armor,b.armor);assert.equal(p.armorDur,1);
 assert.equal(a.move-b.move,u(1,3)+u(6,4));assert.equal(a.actions-b.actions,u(1,7));assert.equal(a.saves,u(9,10));
 assert.equal(a.crit-b.crit,u(7,1));assert.equal(a.critEvery,Math.max(4,7-u(7,10)));
 if(i!==8){const forceDamage=i===0?scaleArm(basicWeaponPower(p)+F(n/3),contactBasic(p))-scaleArm(basicWeaponPower(p),contactBasic(p)):0,forceAmmo=i===0?scaleArm(WEAP[p.weapon][1]+F(n/3),false)-scaleArm(WEAP[p.weapon][1],false):0;assert.equal(a.dmg-b.dmg,u(6,3)+u(9,2)+forceDamage,`${cls} ${w} ${i} ${n} daño básico`);assert.equal(ammoDamage(p,'throwStone')-stone,u(6,3)+u(9,2)+forceAmmo,`${cls} ${w} ${i} ${n} arrojadiza`)}
 assert.equal(skill58(p,'pulse'),u(3,2)+u(6,3));assert.equal(skill58(p,'shout'),u(3,3)+u(6,3))
 }
 }
}
console.log('4480 threshold cases');
p.cls='encantador';p.weapon=0;zero();
function hit(k,fn){p.casting=k;p.attacks=0;const hp=t.hp;fn();return hp-t.hp}
function series(){return [hit('hit',()=>hurt(p,t,getStats(p).directBase,0,false)),ammoDamage(p,'throwStone'),hit('pulse',()=>shoot33(p,t,'pulse')),hit('shout',()=>hurt(p,t,2)),hit('maneuver',()=>hurt(p,t,ammoDamage(p,'throwStone',false),0,false,true)),hit('acSing',()=>acHit(p,t,3)),hit('charge',()=>hurt(p,t,physicalBase(p,true),0,false,true)),hit('acStar',()=>star58(p,t)),hit('turret',()=>turret58(p,t,round58(p,'throwStone')+1))]}
const base=series();p.attrs=[0,10,0,12,12,12,12,0,0,12];assert.deepEqual(series().map((v,i)=>v-base[i]),[10,10,10,8,8,8,10,0,0]);
p.hp=2;beginTurn(p);assert.equal(p.hp,4);assert.equal(p.fv,4);p.hp=getStats(p).hp-1;beginTurn(p);assert.equal(p.hp,getStats(p).hp);
p.saves=1;assert.equal(damage(p,10),0);assert.equal(p.saves,0);beginTurn(p);assert.equal(p.saves,0);
p.baOrch=3;assert.equal(getStats(p).fv,16);assert.equal(skill58(p,'pulse'),11);delete p.baOrch;
p.weapon32={master47:10};t.saves=2;t.initiative53=true;t.armor=8;let hp=t.hp;star58(p,t);assert.equal(t.hp,hp-1);assert.equal(t.saves,2);
t.armor=t.saves=0;assert.equal(turret58(p,t,4),4);
console.log('damage, turn, saves, temporary bonuses OK')
}

});
probar(function extra58() {
{
const assert=require('assert').strict;
Math.random=()=>0.5;
draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
start();let q=state.party[0];q.attrs[1]=20;q.attrs[9]=30;q.level=18;
newEncounter();assert.equal(q.saves,3);q.saves=1;q.armorDur=1;
const copy=o=>JSON.parse(JSON.stringify(o));
const x=copy(state);delete x.stats58;
assert(validImport(x));let g=initState(x);assert.equal(g.party[0].saves,2);assert.equal(g.party[0].armorDur,1);
assert(validImport(g));assert.equal(initState(copy(g)).party[0].saves,2);
q.attrs[1]=4;q.attrs[9]=9;q.saves=0;
const cap=getStats(q).dur;
apply41(q,()=>q.master37=5);assert.equal(getStats(q).dur,cap+1);assert.equal(q.armorDur,1);assert.equal(q.saves,0);
apply41(q,()=>q.armor32={k:'enSkill',n:1});assert.equal(q.saves,1);
damage(q,2);assert.equal(q.saves,0);apply41(q,()=>q.armor32={k:'enSkill',n:1});assert.equal(q.saves,0);
q.talents=['baReflex'];assert.equal(getStats(q).saves,2);
console.log('Migración, armadura, Superreflejos y encantamientos OK');
}

});
probar(function checks57() {
{
const assert=require('assert'),rand=Math.random;
let stored;localStorage.getItem=()=>stored;localStorage.setItem=(k,v)=>stored=v;
draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
start();newEncounter();
const p=state.party[0];
function make57(cls,role='centinela',level=5){
 const e={id:'e'+state.enemies.length,x:8,y:1+state.enemies.length,...profile50(role,cls),aberration:true};
 generate52(e,level);state.enemies.push(e);return e
}
state.enemies=[];state.walls=[];
const b=make57('barbaro'),c=make57('barbaro','duelista',7),a=make57('arcanista','zahori',10),d=make57('aruspice'),u=make57('evocador'),h=make57('encantador','auxiliar',10);
const before=u.armorDur;init57();init57();
assert.equal(u.armorDur,before+2);assert.equal(u.resist57,3);assert.equal(aura57(),5);
Object.assign(a,{critEvery44:1,cunning:500,weapon57:200,stun:1});
Object.assign(p,{hp:80,saves:2,armor:200,armorDur:9,shield:50});
const fv=a.fv;enemies51([a]);assert.equal(a.fv,fv);assert.equal(p.hp,70);assert.equal(p.armorDur,8);assert.equal(p.saves,2);
p.divine31=true;start57(a);assert.equal(p.hp,70);delete p.divine31;
c.hp=0;assert.equal(aura57(),2);b.fv=0;assert.equal(aura57(),0);b.fv=3;assert.equal(aura57(),0);
d.hp-=8;b.hp=1;start57(d);assert.equal(b.hp,6);b.hp=b.max;start57(d);assert.equal(d.hp,d.max-3);
Object.assign(u,{saves:0,offhand:'none',armor:0,protection53:0});assert.equal(damage(u,9),6);
state.enemies=[h];h.armor=0;h.armorDur=0;const mana=h.fv;start57(h);start57(h);
assert.equal(h.armor,2);assert.equal(h.armorDur,3);assert.equal(attack57(h),h.dmg+5);assert.equal(h.fv,mana);
h.armor=h.armorDur=0;start57(h);assert.equal(h.armor,2);assert.equal(h.armorDur,3);
console.log('Fixed missiles, stacked auras, heal, protection, enchantment OK');
for(const [role,[school,name]] of Object.entries(specs57)){
 for(const level of [1,2,9,10]){
 state.enemies=[];const m=make57('conjurador',role,level);
 init57();order51();let q=state.enemies[1];assert.equal(distance(m,q),1);assert.equal(m.school57,school);assert(q.name.startsWith(name));
 assert.equal(q.hp,1+Math.ceil(level/2));assert.equal(q.dmg,1+Math.floor(level/2));assert.equal(enemyBudget33(q),1);
 const pos=state.timeline51.findIndex(t=>t.id===m.id);assert.equal(state.timeline51[pos+1].id,q.id);
 assert(!normEnemyCast(q));assert(roster50().includes(name));
 m.hp=0;release57();assert(!alive(q))
 }}
console.log('All 24 pet configurations OK');
Math.random=()=>0.2;
state.stage=0;newEncounter();Math.random=rand;
assert(state.enemies.some(t=>t.pet57));assert(validImport(JSON.parse(stored)));const game=load();assert.equal(game.enemies.length,2);
endTurn();assert(state.round===2||state.phase!=='battle');
console.log('Campaign spawn, import, persistence and turn OK')
}

});
probar(function regression26(){
 const assert=require('node:assert/strict');
 const hash=require('node:crypto').createHash('sha256');
 const previous=Math.random;
 let seed=2601,calls=0,count=0;
 Math.random=()=>{
  calls++;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 };
 try{
  for(const cls of Object.keys(colors50))for(const role of Object.keys(types50)){
   if((role==='mistico')!==(cls==='mistico'))continue;
   for(const level of [1,3,4,5,6,7,9,10,12,13,15,20,100]){
    const e={...profile50(role,cls),level,master57:cls!=='mistico',fv:3,maxFV:6};
    learnEnemySkills(e);
    hash.update(JSON.stringify([calls,e])+'\n');
    count++;
    const loaded=JSON.parse(JSON.stringify(e)),before=calls;
    learnEnemySkills(loaded);
    assert.deepEqual(loaded,e);
    assert.equal(calls,before);
   }
  }
 }finally{Math.random=previous}
 assert.equal(count,481);
 assert.equal(calls,1421);
 // Referencia obtenida con el motor 2.5 antes de mover el aprendizaje.
 assert.equal(hash.digest('hex'),'b82a728e5a033279f8cf1b6bd573ee14e9412e3d9e846265751f85b2a99520a1');
 console.log('Fase 2.6: 481 perfiles por nivel, 1421 tiradas y recargas sin nuevos sorteos OK');
});

probar(function regression25(){
 const assert=require('node:assert/strict');
 const previous=Math.random;
 const hash=require('node:crypto').createHash('sha256');
 let seed=250041,calls=0,count=0;
 Math.random=()=>{
  calls++;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 };
 // Mismas tiradas que en 2.4. Incluir el consumo acumulado después de cada generación.
 function record(value){hash.update(JSON.stringify([calls,value])+'\n')}
 try{
  for(const role of Object.keys(types50))for(const cls of Object.keys(colors50)){
   if((role==='mistico')!==(cls==='mistico')){
    assert.throws(()=>profile50(role,cls),/Combinación enemiga inválida/);
    continue;
   }
   for(const level of [1,4,5,13,32,100]){
    const e={...profile50(role,cls),aberration:level!==13};
    generate52(e,level);
    assert(valid52(e));
    assert(valid52(JSON.parse(JSON.stringify(e))));
    record(e);
    count++;
   }
  }
  for(const stage of [0,1,2,3])for(const size of [2,3,7]){
   state={party:[{level:1},{level:stage*4+1}]};
   const group=Array.from({length:size},(_,i)=>({id:'e'+i,name:'Jefe',aberration:i!==0}));
   assignEnemies50(group,stage);
   assert(group.every(e=>valid52(e)));
   record(group);
  }
 }finally{Math.random=previous}
 assert.equal(count,222);
 assert.equal(calls,2245);
 assert.equal(hash.digest('hex'),'d2b98bb6d636bcc7b5fdbcbc090cc4c9965e400825df068bd429412f9ebd6fab');
 // La fuente explícita debe controlar también el equipo y las tiradas de munición.
 const sample=()=>{
  const e=enemyGeneration.profile50('hostigador','arcanista',C);
  enemyGeneration.generate52(e,13,enemyRules,()=>0.72);
  return e;
 };
 try{
  Math.random=()=>{throw Error('Se ignoró la fuente aleatoria inyectada')};
  const e=sample();
  assert.deepEqual(e,sample());
  assert(enemyGeneration.valid52(e,strengthUsed));
  assert(!valid52({...e,ammo52:'inexistente'}));
  assert(!valid52({...e,gear:{...e.gear,medallion56:e.strength+1}}));
 }finally{Math.random=previous}
 console.log('Fase 2.5: 222 enemigos y 12 grupos idénticos a 2.4, 2245 tiradas OK');
});

probar(function checksEnemy58() {
{
const assert=require('assert'),rand=Math.random;
let count=0;state={acZones:[],party:[],enemies:[],fam:[]};
for(const role of Object.keys(types50))for(const cls of Object.keys(colors50)){
 if((role==='mistico')!==(cls==='mistico'))continue;
 for(const n of [1,2,3,4,5,7,8,9,10,12,13,16,17,20,21,24,32,100]){
  for(const r of [0,.999999,.14999,.15]){
   Math.random=()=>r;
   const e=profile50(role,cls);
   generate52(e,n);
   assert(valid52(e));assert(strengthUsed(e)<=e.strength);assert(weaponClassOK({cls},e.weapon));
   const dev=role==='devastador',duel=role==='duelista',cent=role==='centinela',host=role==='hostigador',aux=role==='auxiliar',mage=role==='zahori';
   assert.equal(e.hp,Math.round((4+2*n+Math.floor(r*5))*hp52[role]/100)+(cent?2*n:Math.floor(e.versatility53/3)));
   assert.equal(e.maxFV,2+Math.floor(r*(n+1))+(aux?n:0)+Math.floor(e.cunning/5));
   assert.equal(e.agility,n-1+Math.floor(r*4)+(duel?Math.floor(n/2):0));
   assert.equal(e.maxActions,1+Math.floor(e.agility/7)+Number(n>=5&&r<0.15));
   assert.equal(enemyMove(e),(duel?3:2)+Math.floor(e.agility/3)+Math.floor(e.versatility53/4));
   assert.equal(e.saves,Math.floor(e.dex53/10));
   assert.equal(e.strength,Math.floor(r*Math.max(1,n-1))+(dev?n:0));
   assert.equal(e.cunning,Math.floor(r*(n+1))+(mage?n:0));
   assert.equal(e.spell53,aux?Math.floor(n/4):0);
   assert.equal(e.regen53,mage?Math.floor(n/4):aux?Math.floor(n/3):0);
   assert.equal(e.protection53,cent?Math.floor(n/4):0);
   if(host)assert.equal(enemyRange(e),3+Math.floor(n/5));
   const close=e.range===1;
   assert.equal(e.dmg,1+Math.floor((n-1)/2)+scaleArm(WEAP[e.weapon][1]+(offhandItem(e).knifeBonus||0)+Math.floor(e.strength/3),close)+(THROW_ITEMS[e.ammo52]?.bonus||0)+((duel?Math.floor(n/3):0)+Math.floor(e.versatility53/3)));
   assert.equal(attack57(e)-attack57(e,true),Math.floor(e.dex53/2));assert.equal(e.armorDur,ARM[e.gear.armor].dur?ARM[e.gear.armor].dur+Math.floor(e.agility/5):0);count++
  }
 }
}
Math.random=rand;
console.log(count,'configuraciones de enemigos OK');
}
});
probar(function accionesFisicas(){
 const assert=require('node:assert/strict');
 render=()=>{};save=()=>{};
 const p={id:'p0',name:'Luis',cls:'encantador',attrs:[0,0,20,0,0,12,0,0,0,0],level:10,weapon:0,gear:{armor:1,relics:[]},hp:14,fv:12,actions:3,attacks:0,talents:[],talTurn:{},inventory:{stone:0},conjured:{},used:{},learned:{pulse:1,enLife:1,enCrit:1},x:1,y:1};
 const a={...p,id:'p1',x:3,attrs:zeroAttrs(),talents:[],cls:'aruspice',learned:{heal:1}};
 const e={id:'e0',name:'E',hp:1000,max:1000,x:1,y:2,range:1};
 state={party:[p,a],order:[p.id,a.id],active:0,phase:'battle',enemies:[e],fam:[],walls:[],airZones:[],geysers:[],log:[],stage:1,round:1};
 const go=(k,t)=>{selected=k;assert(valid(p,k,t.x,t.y),k);act(t.x,t.y)};
 p.actions=3;go('enLife',a);go('enCrit',a);go('enLife',a);
 assert.deepEqual([p.physical59||0,p.drive46||0],[0,0]);
 p.attrs[8]=6;beginTurn(p);p.actions=2;assert.equal(p.drive46,2);go('enCrit',p);assert.equal(p.drive46,2);assert.equal(p.physical59,0);
 beginTurn(p);assert.deepEqual([p.physical59,p.drive46],[1,1]);
 delete a.weapon32;delete a.armor32;delete p.weapon32;p.fv=12;p.actions=3;
 for(const [charges,gain,left] of [[2,0,2],[3,1,0],[5,1,2],[6,2,0],[8,2,2]]){
  p.drive46=0;p.attrs[8]=charges*3;beginTurn(p);
  for(let i=0;i<5;i++){getStats(p);evLabel(p);skillDef(p,'hit')}
  assert.deepEqual([p.physical59,p.drive46,p.actions],[gain,left,getStats(p).actions])
 }
 endTurn();assert.equal(p.physical59,0);assert.equal(p.drive46,2);
 state.active=0;p.actions=3;p.attrs[8]=3;p.talents=['enDrones','enDrones2'];beginTurn(p);
 assert.deepEqual([p.physical59,p.drive46],[3,0]);
 p.actions=3;go('enLife',a);go('enCrit',a);go('enLife',a);
 assert.deepEqual([p.actions,p.physical59,p.drive46],[0,3,0]);
 assert.equal(a.weapon32.master47,1);assert.equal(a.armor32.master47,1);
 assert(!valid(p,'pulse',1,2));assert(!valid(p,'move',0,1));assert(!canUseSkill(p,'rest'));assert(!canUseSkill(p,'repair'));
 p.weapon=WEAP.findIndex(w=>w[2]>1);assert(!valid(p,'hit',1,2));p.weapon=0;
 e.y=9;assert(pendingReserved(p));const attacks=p.attacks;
 collectStones();assert.equal(p.attacks,attacks);assert.equal(p.inventory.stone,5);
 e.y=2;const before=e.hp,expected=ammoDamage(p,'throwStone');go('throwStone',e);
 assert.equal(before-e.hp,expected);assert.equal(p.inventory.stone,4);
 p.actions=1;go('hit',e);assert.equal(p.actions,1);assert.equal(p.physical59,0);go('collectStones',p);assert.equal(p.actions,0);
 Object.assign(p,{cls:'evocador',talents:['evStrike','evStrike2','evStrike3','evLead','evLead2'],learned:{evchill:1},actions:0});
 beginTurn(p);p.actions=0;assert.equal(p.physical59,3);go('move',{x:0,y:1});assert.equal(p.physical59,3);assert(!evBonus(p,'move'));assert(!valid(p,'evchill',e.x,e.y));collectStones();assert.equal(p.physical59,2);
 Object.assign(p,{cls:'mistico',talents:['ecoRest'],learned:{link:1},actions:2,fv:1});beginTurn(p);restAction();restAction();assert.equal(p.physical59,1);collectStones();assert.equal(p.physical59,0);
 Object.assign(p,{cls:'barbaro',talents:['baScavenge','baPower','baPower2','baPower3','baFocus','baFrenzyTal','baFrenzyTal2','baIra'],learned:{berserk:1},actions:2,fv:7,weapon:0});
 beginTurn(p);collectStones();collectStones();assert.equal(p.actions,1);assert.equal(p.physical59,0);assert(!p.talTurn.powerCount&&!p.baFocusCount);
 go('berserk',p);const ira=p.baIraPoints;collectStones();go('throwStone',e);assert.equal(p.baIraPoints,ira);assert.equal(p.physical59,0);
 p.actions=2;go('hit',e);go('hit',e);assert.equal(p.physical59,1);assert.equal(p.actions,0);collectStones();assert.equal(p.physical59,0);assert.equal(p.talTurn.powerCount,3);
 p.cls='mistico';a.cls='encantador';p.talents=['ecoAdapt'];p.talTurn={};p.copyAlly=a.id;p.attrs[8]=15;p.drive46=0;
 establish(p,a);establish(p,a);assert.deepEqual([p.physical59,p.drive46],[0,0]);beginTurn(p);assert.deepEqual([p.physical59,p.drive46],[1,2]);
 delete p.copyAlly;p.cls='barbaro';p.talents=['baCorner','baCorner2','baCorner3','baIra','baFrenzyTal','baFrenzyTal2'];p.hp=2;
 beginTurn(p);assert.equal(p.physical59,3);p.actions=0;
 for(const k of ['throwDisc','throwKnife','throwShuriken']){
  p.inventory[THROW_SKILLS[k]]=1;go(k,e);assert.equal(p.inventory[THROW_SKILLS[k]],0);
 }
 assert.equal(p.physical59,0);assert.equal(p.actions,0);
 console.log('Acciones físicas, Sobremarcha, munición, talentos y fin de turno OK');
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
probar(function radianciaEnemiga(){
 const assert=require('node:assert/strict');Math.random=()=>.5;
 draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
 start();newEncounter();const p=state.party[0];state.enemies=[];state.walls=[];Object.assign(p,{hp:500,x:1,y:1});p.attrs[4]=100;
 function make(role,n=13){const e={id:'e'+state.enemies.length,x:2,y:1,...profile50(role,'aruspice'),aberration:true};generate52(e,n);state.enemies.push(e);init57();return e}
 const ultimate61={centinela:'wolf',devastador:'bloodcorrupt',duelista:'wolf',hostigador:'bloodcorrupt',zahori:'corona',auxiliar:'corona'};
 for(const role of Object.keys(pools61)){
 for(const n of [1,3,4,6,7,9,10,12,13,16]){
 state.enemies=[];const e=make(role,n),s=e.rad61.skills;
 assert.equal(new Set(s).size,Math.min(5,Math.ceil(n/3))+(role==='hostigador'?1:0));
 assert.ok(!s.includes('scratch')||s.includes('tiger'));
 Math.random=()=>.099;delete e.rad61;enemyRepertoires.learnRadiance(e);Math.random=()=>.5;
 assert.equal(e.rad61.skills.includes(ultimate61[role]),false);
 e.hp-=2;e.fv=0;start57(e);assert.equal(e.hp,e.max-2+Math.min(n,2));assert.equal(e.fv,0);
 order51();e.maxFV=e.fv=50;e.maxActions=3;p.hp=500;enemies51([e]);assert.ok(Number.isFinite(p.hp));
 }
 state.enemies=[];const e=make(role);order51();state.active=0;
 e.fv=100;p.hp=500;
 for(const k of e.rad61.skills){
 assert.ok(S[k]||['deer','knives61'].includes(k),k);
 if(k==='deer')continue;
 const target=['heal','seed','rejuvenate','thorns','herbal'].includes(k)?e:p;
 assert.ok(cast61(e,k,target),k);assert.ok(!cast61(e,k,target));assert.ok(Number.isFinite(p.hp),k)
 }
 start61(e);assert.ok(!cast61(e,ultimate61[role],p));
 }
 console.log('Radiancia enemiga OK · 60 encuentros y seis repertorios')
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
probar(function escuelas(){
 const assert=require('node:assert/strict');Math.random=()=>.5;
 draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
 start();newEncounter();const clean=JSON.stringify(state);
 function make(role,c,n,x=2){
  const e={id:'e'+state.enemies.length,x,y:1,...profile50(role,c),aberration:true};
  generate52(e,n);state.enemies.push(e);init57();return e
 }
 function setup62(role,c,n){
  state=JSON.parse(clean);state.enemies=[];state.walls=[];state.active=0;
  const p=state.party[0];Object.assign(p,{hp:500,x:1,y:1,armorDur:4});p.attrs[4]=100;
  const e=make(role,c,n);order51();return [e,p]
 }
 let runs=0,casts=0,all=new Set(),done=new Set();
 for(const c of Object.keys(decks62))for(const role of Object.keys(types50).slice(0,6)){
  for(const n of [1,3,4,5,6,7,9,10,12,13,15,20]){
   const [e,p]=setup62(role,c,n),r=e.ai62;
   assert.equal(new Set(r.skills).size,Math.min(5,Math.ceil(n/3)));
   assert(!r.skills.some(isUlt));assert.equal(!!r.rank,n>=5);
   if(role==='zahori'&&c==='encantador')assert.equal(r.skills[0],'pulse');
   const save=JSON.parse(JSON.stringify(state));assert(validImport(save));assert.deepEqual(initState(save).enemies[0].ai62,r);
   for(let j=0;j<3&&alive(p)&&alive(e);j++){
    enemies51([e]);beginHero62(p);endHero62(p);end62(e);assert(Number.isFinite(p.hp)&&Number.isFinite(e.hp)&&e.fv>=0);roster50()
   }
   runs++
  }
  for(const k of setup62(role,c,15)[0].ai62.skills){
   all.add(k);const [e,p]=setup62(role,c,15);const a=make('centinela','aruspice',5,3);
   a.hp=1;e.hp=Math.floor(e.max/2);e.maxFV=e.fv=30;p.attrs[1]=15;p.embedded62=1;
   if(!close62.has(k)&&!['prepare','berserk','baFury'].includes(k))e.x=4;
   if(k==='evraise')a.hp=0;
   if(k==='baExecute')p.hp=2;
   if(k==='evimpact')p.res62=3;
   if(k==='intervene')a.x=2;
   if(k==='acTeleport'&&e.archetype==='hostigador')e.x=2;
   if(k==='evpath')e.x=5;
   order51();start62(e);
   if(k==='evpath'&&e.ghost62){assert(!cast62(e,p,k,{left:5}));start62(e)}
   if(cast62(e,p,k,{left:5,basic:0})){casts++;done.add(k);assert(e.ai62.used.includes(k))}else console.log('faltó',role,k)
   start62(e);end62(e);beginHero62(p);roster50();
   assert(Number.isFinite(p.hp)&&Number.isFinite(e.hp),k)
  }
 }
 const [old]=setup62('centinela','aruspice',15);old.rad61.skills.push('wolf');old.rad61.form='wolf';
 const migrated=initState(JSON.parse(JSON.stringify(state))).enemies[0];assert(!migrated.rad61.skills.some(isUlt)&&!migrated.rad61.form);
 console.log('Perfiles',runs,'lanzamientos',casts,'técnicas',done.size,'pendientes',[...all].filter(k=>!done.has(k)));
 assert.equal(done.size,all.size);assert.equal(casts,120)
});
probar(function turnos62(){
 const assert=require('node:assert/strict');
 let seed=19;Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
 draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
 start();newEncounter();const clean=JSON.stringify(state);
 for(const cls of Object.keys(decks62))for(const role of Object.keys(types50).slice(0,6)){
  state=JSON.parse(clean);state.enemies=[];state.walls=[];state.active=0;
  const p=state.party[0];Object.assign(p,{hp:200,x:1,y:1});p.attrs[4]=100;
  for(let i=0;i<2;i++){
   const e={id:'e'+i,x:3+i,y:1,...profile50(i?'auxiliar':role,cls),aberration:true};
   generate52(e,15);state.enemies.push(e);init57()
  }
  order51();
  for(let i=0;i<4&&state.phase==='battle';i++){
   endTurn();render();if(state.phase==='battle'){assert(validImport(JSON.parse(JSON.stringify(state))),cls+' '+role);assert(Number.isFinite(p.hp))}
  }
 }
 console.log('24 combates con iniciativa, interfaz simulada y guardados OK')
});
probar(function conjuradores63(){
 const assert=require('node:assert/strict');let seed=111;
 Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
 draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
 start();newEncounter();const clean=JSON.stringify(state);
 function setup63(role,n){
  state=JSON.parse(clean);state.enemies=[];state.walls=[];state.active=0;
  const p=state.party[0];Object.assign(p,{hp:200,x:1,y:1,armorDur:4});p.attrs[4]=100;
  const e={id:'e0',x:3,y:1,...profile50(role,'conjurador'),aberration:true};
  generate52(e,n);state.enemies.push(e);init57();order51();return [e,p,state.enemies[1]]
 }
 let runs=0,casts=0;
 for(const [role,{talent:name,cap,skills:ids}] of Object.entries(schools63)){
  for(const n of [1,3,4,5,6,7,9,10,12,13,15,20]){
   const [e,p,pet]=setup63(role,n),r=e.ai62;
   assert.equal(r.skills[0],ids[0]);assert.equal(r.rank,Math.min(cap,Math.floor(n/5)));
   assert.equal(new Set(r.skills).size,Math.min(5,Math.ceil(n/3)));assert(!r.skills.some(isUlt));
   const saved=JSON.parse(JSON.stringify(state));delete saved.enemies[0].ai62;
   assert.equal(initState(saved).enemies[0].ai62.skills[0],r.skills[0]);
   for(let j=0;j<4&&state.phase==='battle';j++){
    endTurn();render();if(state.phase==='battle')assert(validImport(JSON.parse(JSON.stringify(state))),role+' '+n)
   }
   runs++
  }
  for(const k of ids){
   const [e,p,pet]=setup63(role,15);e.fv=e.maxFV=30;
   if(k!=='surf'){p.x=2;p.y=1;if(pet.x===2&&pet.y===1)pet.y=2}
   p.burn62={n:1,left:2};p.marks63=1;p.baReady=k==='purge';
   assert(cast63(e,p,k,{left:3}),k);assert(!cast63(e,p,k,{left:3}));casts++;
   start62(e);beginHero62(p);endHero62(p);assert(Number.isFinite(p.hp));assert(validImport(JSON.parse(JSON.stringify(state))),k)
  }
 }
 for(const n of [1,5,10,15]){
  const [e,p]=setup63('auxiliar',n);e.fv=40;const cap=Math.min(3,1+Math.floor(n/5));
  for(let i=0;i<cap;i++){start62(e);assert(cast63(e,p,'summondemon',{left:1}))}
  start62(e);assert(!cast63(e,p,'summondemon',{left:1}));assert.equal(child63(e,'demon').length,cap);
  assert.equal(child63(e,'demon')[0].dmg,n>=15?2:1);e.hp=0;release57();assert(!state.enemies.some(alive))
 }
 const [e,p]=setup63('devastador',15);e.fv=20;
 for(let i=0;i<3;i++){start62(e);assert.equal(cast63(e,p,'hydrahead',{left:1}),i<2)}
 assert(child63(e,'head').every(a=>enemyMove(a)===0));
 const [m,h,bear]=setup63('centinela',15);assert.equal(guard63(m),2);assert.equal(guard63(bear),2);bear.hp=0;assert.equal(guard63(m),0);
 const [aux,target,monster]=setup63('auxiliar',15);
 const foreign={...monster,id:'eForeign',pet57:'zahori',owner57:'eOther',dmg:15,x:4,y:1};state.enemies.push(foreign);
 assert(cast63(aux,target,'unstablemutation',{left:1}));assert.equal(foreign.dmg,17);
 for(let i=0;i<3;i++)start63(foreign);assert.equal(foreign.dmg,15);
 after62(foreign,target,1);assert.equal(target.burn62.left,2);
 const [hunter,victim,bug]=setup63('hostigador',15);after62(bug,victim,1);assert.equal(victim.venom63.n,3);
 assert(cast63(hunter,victim,'parasite',{left:1}));victim.hp=0;release57();release57();assert.equal(child63(hunter,'bug').length,1);
 const [summoner,tg]=setup63('auxiliar',15);summoner.fv=S.summondemon[3];assert(!cast63(summoner,tg,'summondemon',{left:1}));
 console.log('Zahoríes',runs,'encuentros,',casts,'técnicas, Legión, cabezas y oso OK')
});

probar(function equivalenciaIA31(){
 const crypto=require('node:crypto');
 let seed=1931;
 let randomCalls=0;
 const rolls=[];
 const snapshots=[];

 Math.random=()=>{
  seed=seed*16807%2147483647;
  randomCalls++;
  const value=seed/2147483647;
  rolls.push(value);
  return value
 };

 draft=[{
  name:'Lucas',
  cls:'barbaro',
  attrs:[5,0,0,0,0,0,0,0,0,0],
  level:1,
  portrait:1,
  weapon:0,
  gear:{armor:1},
  offhand:'none',
  learned:{charge:1},
  talents:['baIra']
 }];

 start();
 newEncounter();
 const clean=JSON.stringify(state);

 const classes=[
  ...new Set([
   'aruspice',
   ...Object.keys(decks62),
   'conjurador'
  ])
 ];

 for(const cls of classes){
  for(const role of Object.keys(types50).slice(0,6)){
   for(const level of [1,5,10,15,20]){
    state=JSON.parse(clean);
    state.enemies=[];
    state.walls=[];
    state.active=0;

    const p=state.party[0];
    Object.assign(p,{hp:500,x:1,y:1});
    p.attrs[4]=100;

    for(let i=0;i<2;i++){
     const e={
      id:'e'+i,
      x:3+i,
      y:1,
      ...profile50(i?'auxiliar':role,cls),
      aberration:true
     };
     generate52(e,level);
     state.enemies.push(e);
     init57()
    }

    order51();

    for(let turn=0;turn<4&&state.phase==='battle';turn++){
     const before=randomCalls;
     endTurn();

     snapshots.push({
      cls,role,level,turn,
      randomCalls:randomCalls-before,
      state:JSON.parse(JSON.stringify(state))
     })
    }
   }
  }
 }

 const hash=value=>crypto
  .createHash('sha256')
  .update(JSON.stringify(value))
  .digest('hex');
const assert=require('node:assert/strict');

assert.equal(snapshots.length,708);
assert.equal(randomCalls,6411);

assert.equal(
 hash(rolls),
 'a7ddf114a7cd40613867eda99080b2ea191f010df59961ec290c4039fcb4e102'
);

assert.equal(
 hash(snapshots),
 'b92495e2a53dd5fd259ebcfeb7b4858123aa7874fa36c7c6045a862bf8d2d223'
);

console.log('Fase 3.1: IA enemiga, 708 estados y 6411 tiradas idénticas a 2.8 OK');
});
probar(function equivalenciaTurnos32(){
 const crypto=require('node:crypto');
 const originalRandom=Math.random;
 let seed=1932;
 let randomCalls=0;
 const rolls=[];
 const snapshots=[];

 Math.random=()=>{
  seed=seed*16807%2147483647;
  randomCalls++;
  const value=seed/2147483647;
  rolls.push(value);
  return value
 };

 try{
  const classes=Object.keys(C);

  for(const size of [1,2,3,4]){
   for(const level of [1,5,10,20]){
    for(let offset=0;offset<classes.length;offset++){
     draft=Array.from({length:size},(_,i)=>({
      name:'Heroe '+(i+1),
      cls:'barbaro',
      attrs:[5,0,0,0,0,0,0,0,0,0],
      level,
      portrait:1,
      weapon:0,
      gear:{armor:1},
      offhand:'none',
      learned:{charge:1},
      talents:['baIra']
     }));

     start();
     if(!state||state.phase!=='camp'){
      throw new Error('No se pudo inicializar el grupo')
     }

     state.party.forEach((p,i)=>{
      p.cls=classes[(offset+i)%classes.length];
      p.level=level;
      if(p.cls!=='barbaro'){
       p.learned={};
       p.talents=[]
      }
     });

     newEncounter();

     if(state.phase!=='battle')continue;

     const clean=JSON.stringify(state);

     for(const scenario of ['normal','empate','caido','heredado']){
      state=JSON.parse(clean);

      if(scenario==='empate'){
       for(const p of state.party)p.attrs[1]=0;
       for(const e of state.enemies)e.agility=0
      }

      if(scenario==='caido'&&size>1){
       state.party[size-1].hp=0
      }

      order51();

      if(scenario==='heredado'){
       delete state.timeline51;
       state.legacy51=true
      }

      state.active=state.order.findIndex(id=>
       alive(state.party.find(p=>p.id===id))
      );

      for(let turn=0;turn<8&&state.phase==='battle';turn++){
       const before=randomCalls;
       const actor=current()?.id;

       endTurn();

       snapshots.push({
        size,level,offset,scenario,turn,actor,
        randomCalls:randomCalls-before,
        state:JSON.parse(JSON.stringify(state))
       })
      }
     }
    }
   }
  }

  const hash=value=>crypto.createHash('sha256')
   .update(JSON.stringify(value)).digest('hex');

  const assert=require('node:assert/strict');
  assert.equal(snapshots.length,1101);
  assert.equal(randomCalls,5331);
  assert.equal(hash(rolls),'25a98f9a9b8771635873cae661d5e08b07def07f007ffe76627a3969124c0d33');
  assert.equal(hash(snapshots),'047b5bcb05867a37262281aaa8ea91367ea3fa56c3f88572eee80030e3225a6b');
  console.log('Fase 3.2: turnos, 1101 estados y 5331 tiradas identicas a 3.1 OK');
 }finally{
  Math.random=originalRandom
 }
});
for(const name of ['damage-equivalence','effects-equivalence','persistence-equivalence','enemy-support-equivalence','relic-combat-equivalence','action-pipeline-equivalence','skill-text-equivalence','character-rules-equivalence','combat-queries-equivalence','combat-context-equivalence'])probar(require('./tests/regression/'+name+'.cjs'));
probar(function nombres64(){
 const assert=require('node:assert/strict');
 assert.equal(C.conjurador.name,'Zahorí');
 assert.equal(profile50('zahori','conjurador').name,'Taumaturgo Zahorí');
 for(const cls of Object.keys(colors50).filter(k=>k!=='mistico'))assert.equal(profile50('zahori',cls).name,'Taumaturgo '+C[cls].name);
 const game={enemies:[{...profile50('zahori','conjurador'),name:'Jefe · Zahorí conjurador'},{...profile50('centinela','conjurador'),name:'Centinela conjurador'},{...profile50('zahori','arcanista'),name:'Zahorí arcanista'},{...profile50('zahori','evocador'),name:'Ada'}]};
 refreshNames64(refreshNames64(game));
 assert.deepEqual(game.enemies.map(e=>e.name),['Jefe · Taumaturgo Zahorí','Centinela Zahorí','Taumaturgo Arcanista','Ada']);
 assert.equal(C.evocador.name,'Hechicero');
 const oldNames={enemies:[{...profile50('zahori','evocador'),name:'Jefe · Hechicero Evocador'},{...profile50('zahori','conjurador'),name:'Hechicero Zahorí'},{...profile50('duelista','evocador'),name:'Duelista evocador'},{...profile50('zahori','evocador'),name:'Zahorí evocador'}]};
 refreshNames64(refreshNames64(oldNames));
 assert.deepEqual(oldNames.enemies.map(e=>e.name),['Jefe · Taumaturgo Hechicero','Taumaturgo Zahorí','Duelista Hechicero','Taumaturgo Hechicero']);
 assert.equal(C.aruspice.name,'Teurgo');
 for(const role of Object.keys(types50).filter(k=>k!=='mistico')){
  const e=profile50(role,'aruspice');
  assert.equal(e.name,types50[role][0]+' Teurgo');
  for(const old of role==='zahori'?['Zahorí','Hechicero','Taumaturgo']:[types50[role][0]]){
   const g={enemies:[{...e,name:'Jefe · '+old+' arúspice'}]};
   assert.equal(refreshNames64(refreshNames64(g)).enemies[0].name,'Jefe · '+e.name)
  }
 }
 console.log('Nombres y migración OK')
});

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
 assert.equal(Object.keys(BOOKS).length,11);assert.equal(Object.keys(TRAITS).length,20);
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

probar(function activacionesReliquia65(){
 const assert=require('node:assert/strict'),rand=Math.random;
 Math.random=()=>0;
 draft=[{name:'Ada',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
 start();
 const p=state.party[0];p.x=1;p.y=1;p.attrs[5]=5;p.fv=0;
 const star=addRelic('starFragment');assert(equipRelic(p,star.id));
 const heart=addRelic('heart');assert(equipRelic(p,heart.id));
 const core=addRelic('beggarCore');assert(equipRelic(p,core.id));
 state.phase='battle';
 const target={id:'e0',name:'Objetivo',hp:5,max:5,x:2,y:1};
 state.enemies=[target];p.relicBattle={};emitRelicEvent('start_turn',{p});
 assert.equal(target.hp,4);

 p.hp=Math.floor(getStats(p).hp/2)+1;p.fv=0;
 damage(p,2);assert.equal(p.fv,2);damage(p,1);assert.equal(p.fv,2);

 target.hp=5;p.hp=getStats(p).hp-2;p.relicBattle={};
 const actions=p.actions,fv=p.fv;assert(canUseBeggarCore(p));spend(p,'relicDrain');advancedAct(p,'relicDrain',target,target.x,target.y);
 assert.equal(target.hp,4);assert.equal(p.hp,getStats(p).hp-1);assert(!canUseBeggarCore(p));
 assert.equal(p.actions,actions);assert.equal(p.fv,fv);
 Math.random=rand;
 console.log('Activaciones de turno, combate y robo de PS OK')
});
probar(function regresionesReliquias2026(){
 const assert=require('node:assert/strict');
 render=()=>{};save=()=>true;
 function game(keys=[],options={}){
  const p={id:'p0',name:'Ada',cls:options.cls||'barbaro',attrs:options.attrs||zeroAttrs(),level:2,hp:6,fv:12,actions:4,attacks:0,weapon:0,armor:0,armorDur:0,gear:{armor:0,relics:[]},talents:[],learned:{charge:1,baShock:1,shout:1,prepare:1},inventory:{stone:1,knife:1},used:{},talTurn:{},pain:{},saves:0,x:1,y:1,relicBattle:{},relicTurn:{}};
  const relicInventory=keys.map((key,i)=>({id:'test-relic-'+i,key}));
  p.gear.relics=relicInventory.map(r=>r.id);
  const target={id:'e0',name:'Objetivo',hp:10000,max:10000,range:1,x:2,y:1,armor:0};
  state={party:[p],order:['p0'],active:0,phase:'battle',practice:true,enemies:[target],fam:[],walls:[],airZones:[],geysers:[],log:[],stage:0,round:1,relicInventory,progressionVersion:1,traits:[]};
  return {p,target}
 }
 {
  const {p,target}=game(['starFragment','predatorFang','crackedHourglass']);
  const before=target.hp;
  emitRelicEvent('start_turn',{p});
  assert.equal(before-target.hp,1,'tres reliquias asociadas a inicio de turno no deben triplicar el efecto');
  assert.equal(p.relicBattle.hourglassMove,1);
 }
 {
  const {p,target}=game(['boneDagger','predatorFang','raiderClaw']);
  p.hp=1;
  const firstBase=getStats(p).directBase,beforeFirst=target.hp,hpBefore=p.hp;
  selected='hit';assert(valid(p,'hit',target.x,target.y));act(target.x,target.y);
  assert.equal(beforeFirst-target.hp,firstBase+3,'cada efecto de ataque debe aplicarse una sola vez aunque compartan evento');
  assert.equal(p.hp,hpBefore+2,'los dos efectos de robo/sanación consumen sus activaciones una vez');
  assert.equal(p.actions,3,'el ataque consume una acción');
  const secondBase=getStats(p).directBase,beforeSecond=target.hp;
  selected='hit';assert(valid(p,'hit',target.x,target.y));act(target.x,target.y);
  assert.equal(beforeSecond-target.hp,secondBase,'los efectos limitados por turno o combate no se duplican en el siguiente golpe');
 }
 {
  const {p}=game(['heart']);
  assert.equal(getStats(p).hp,6);
  p.hp=4;p.fv=0;
  damage(p,1);assert.equal(p.hp,3);assert.equal(p.fv,0,'estar exactamente al 50 % no activa el corazón');
  damage(p,1);assert.equal(p.hp,2);assert.equal(p.fv,2,'cruzar estrictamente bajo el 50 % recupera 2 FV');
  damage(p,1);assert.equal(p.hp,1);assert.equal(p.fv,2,'solo se activa una vez por combate');
  const legacy=game(['heart']).p;legacy.hp=4;legacy.fv=0;legacy.heartUsed=true;
  damage(legacy,2);assert.equal(legacy.hp,2);assert.equal(legacy.fv,0,'se respeta heartUsed de partidas antiguas');
 }
 {
  const {p,target}=game(['heart','heartShadow']);
  const attacker={id:'e9',name:'Atacante',hp:10,max:10,armor:0};
  p.hp=4;p.fv=0;
  normEnemyDamage(attacker,p,2,false);
  assert.equal(attacker.hp,9,'Corazón de la Penumbra drena solo 1 PS');
  assert.equal(p.fv,2,'Corazón Estancado se activa al cruzar el umbral incluso si la otra reliquia sana');
  assert.equal(p.hp,3,'la curación de Penumbra se aplica una sola vez');
 }
 {
  const {p}=game(['serenityStone']);
  p.attrs[5]=6;p.fv=0;p.actions=4;
  const baseRest=restValue(p);
  restAction();assert.equal(p.fv,baseRest+2,'el descanso concede el bono adicional una vez');
  restAction();assert.equal(p.fv,baseRest*2+2,'el segundo descanso no duplica el efecto limitado');
  assert(p.relicBattle.serenityStone);
 }
 {
  const {p,target}=game(['persistenceRing']);
  p.hp=1;damage(p,1);assert.equal(p.hp,1,'el daño letal consume la salvación y deja 1 PS');
  p.hp=1;damage(p,1);assert.equal(p.hp,0,'la salvación letal no se repite en el mismo combate');
  assert(p.relicBattle.persistenceRing);
  const duel=game(['duelistBracer']);duel.target.hp=1;duel.p.actions=4;
  selected='hit';assert(valid(duel.p,'hit',duel.target.x,duel.target.y));act(duel.target.x,duel.target.y);
  assert.equal(duel.target.hp,0);assert.equal(duel.p.physical59,1,'la derrota concede una sola acción física');
  emitRelicEvent('enemy_defeated',{p:duel.p,target:duel.target});
  assert.equal(duel.p.physical59,1);
 }
 {
  const {p,target}=game(['ancientBlood']);
  assert.equal(getStats(p).hp,12);
  p.hp=3;
  const above=getStats(p),aboveAmmo=ammoDamage(p,'throwStone'),aboveSkill=skill58(p,'baShock');
  assert.equal(above.general,0,'el 25 % exacto no activa el vial');
  p.hp=2;
  const low=getStats(p);
  assert.equal(low.general,above.general+1);
  assert.equal(low.dmg,above.dmg+1);
  assert.equal(low.directBase,above.directBase+1);
  assert.equal(general58(p),1);
  assert.equal(skill58(p,'baShock'),aboveSkill+1);
  assert.equal(ammoDamage(p,'throwStone'),aboveAmmo+1);

  function attack(key,x=target.x,y=target.y){
   p.actions=4;p.attacks=0;selected=key;
   const before=target.hp;assert(valid(p,key,x,y),key+' debe ser válido');
   act(x,y);return before-target.hp
  }
  p.hp=2;p.weapon=0;target.x=2;target.y=1;
  const melee=getStats(p).directBase;
  assert.equal(attack('hit'),melee,'el golpe cuerpo a cuerpo inflige el daño general del vial');
  p.weapon=WEAP.findIndex(w=>w[2]!==1&&canWeapon(p,WEAP.indexOf(w)));
  assert(p.weapon>=0);
  const ranged=getStats(p).directBase;
  assert.equal(attack('hit'),ranged,'el golpe básico a distancia incorpora el vial');
  p.weapon=0;p.inventory.stone=1;
  const thrown=ammoDamage(p,'throwStone');
  assert.equal(attack('throwStone'),thrown,'la arrojadiza normal inflige el bono y consume munición');
  assert.equal(p.inventory.stone,0);
  p.fv=12;p.learned={baShock:1,shout:1};p.actions=4;target.x=2;target.y=1;
  const single=2+skill58(p,'baShock');
  assert.equal(attack('baShock'),single,'la habilidad individual aplica el daño general efectivo');
  p.learned.shout=1;p.actions=4;target.x=3;target.y=1;
  const area=2+skill58(p,'shout');
  assert.equal(attack('shout',2,1),area,'la habilidad de área aplica el daño general efectivo');

  p.hp=3;assert.equal(getStats(p).general,0,'el 25 % exacto no recibe el bono');
  damage(p,1);assert.equal(p.hp,2);assert.equal(getStats(p).general,1,'perder PS bajo el umbral activa el bono');
  restore(p,1);assert.equal(p.hp,3);assert.equal(getStats(p).general,0,'recuperar PS por encima del umbral elimina el bono');
  damage(p,1);assert.equal(p.hp,2);assert.equal(getStats(p).general,1,'el bono vuelve al perder PS durante el combate');
  const fixedShot=ammoDamage(p,'throwStone',false)+2;
  let turretBefore=target.hp;turret58(p,target,fixedShot);const turretLow=turretBefore-target.hp;
  p.hp=3;turretBefore=target.hp;turret58(p,target,fixedShot);const turretHigh=turretBefore-target.hp;
  assert.equal(turretLow,turretHigh,'el daño real de torreta no recibe el bono del vial');
  const desc=skillDef(p,'hit')[4];
  assert(desc.includes('arma (incluye Fuerza)')&&!desc.includes('Fuerza +0'),desc);
 }
 {
  const {p,target}=game(['destinyFeather']);
  p.actions=2;p.inventory.stone=0;selected='hit';
  act(8,8);
  assert.equal(p.attacks,0);assert(!p.relicBattle.firstAttack,'una casilla inválida no avanza críticos');
  selected='prepare';assert(valid(p,'prepare',p.x,p.y));act(p.x,p.y);
  assert.equal(p.attacks,0);assert(!p.relicBattle.firstAttack,'una habilidad de apoyo no activa la pluma');
  p.actions=0;selected='throwStone';assert(!valid(p,'throwStone',target.x,target.y));
  act(target.x,target.y);assert.equal(p.attacks,0);assert(!p.relicBattle.firstAttack,'sin acciones y munición no se consume la pluma');
  p.actions=2;p.inventory.stone=1;selected='throwStone';
  const before=target.hp;assert(valid(p,'throwStone',target.x,target.y));act(target.x,target.y);
  assert.equal(p.inventory.stone,0);assert(target.hp<before);
  assert.equal(p.attacks,1);assert(p.relicBattle.firstAttack,'el primer ataque arrojadizo válido sí activa la pluma');
 }
 {
  let {p}=game(['crackedHourglass']);
  p.actions=0;emitRelicEvent('start_turn',{p});
  assert(valid(p,'move',1,2));act(1,2);
  assert.deepEqual([p.x,p.y,p.actions,p.relicBattle.hourglassMove],[1,2,0,0],'el movimiento reservado no consume acciones normales');

  ({p}=game(['crackedHourglass']));
  const ally={...p,id:'p1',name:'Aliado',x:1,y:3,gear:{armor:0,relics:[]},relicBattle:{},relicTurn:{}};
  state.party.push(ally);state.order.push('p1');
  emitRelicEvent('start_turn',{p});assert.equal(p.relicBattle.hourglassMove,1);
  endTurn();
  assert.equal(p.relicBattle.hourglassMove,0,'la reserva no usada caduca al terminar el primer turno');
  state.active=0;p.actions=0;
  assert(!valid(p,'move',1,2),'el movimiento adicional no se conserva para el siguiente turno');
 }
 console.log('Regresiones 2026: eventos, corazón, vial, pluma, reloj y Fuerza OK');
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
 const starter={
  aruspice:{skill:'heal',talent:'wildAruspice'},
  conjurador:{skill:'bolt',talent:'fire'},
  evocador:{skill:'evshield',talent:'evEcho'},
  arcanista:{skill:'acDis',talent:'acDeep'},
  barbaro:{skill:'charge',talent:'baIra'},
  encantador:{skill:'pulse',talent:'enRapid'},
  mistico:{skill:'echo',talent:'echoBond'}
 };
 // Las siete clases suben de nivel y conservan sus puntos sin gastar.
 {
  const allClasses=Object.keys(C);
  assert.equal(allClasses.length,7);
  for(const cls of allClasses){
   const info=starter[cls];
   const attrs=Array(ATTR.length).fill(0);attrs[0]=5;
   const p={id:'p0',name:cls,cls,attrs,level:1,upgrade:0,tp:0,portrait:1,weapon:0,gear:{armor:1,relics:[],weaponLevels:{},armorLevels:{}},talents:[info.talent],learned:{[info.skill]:1},hp:5,fv:1,actions:2,attacks:0,tach:0,boost:0,shield:0,root:0,saves:0};
   playerProgression.levelUp(p);
   assert.deepEqual([p.level,p.upgrade,p.tp],[2,1,1]);
   playerProgression.levelUp(p);
   assert.deepEqual([p.level,p.upgrade,p.tp],[3,2,2]);
   assert.equal(playerProgression.levelUp(p).attributePoints,1);
   assert.equal(playerProgression.levelUp(p).attributePoints,2);
   assert.deepEqual([p.level,p.upgrade,p.tp],[5,5,4]);
   assert.equal(playerProgression.allocateAttribute(p,0),true);
   assert.deepEqual([p.attrs[0],p.upgrade],[6,4]);
  }
 }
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
