import test from 'node:test';
import {startApp} from '../../js/game.mjs';
import assert from 'node:assert/strict';
import {createCombatSession} from '../helpers/combat-session.mjs';
import {C, WEAP, WREQ, TAL, REWARD_RELIC_KEYS, STORE_RELIC_KEYS, ATTR, MAPS} from '../../js/data/catalogs.mjs';
import * as aruspiceTalents from '../../js/data/classes/aruspice/talents.mjs';
import * as conjuradorTalents from '../../js/data/classes/conjurador/talents.mjs';
import {PLAYER_PROGRESSION_RULES} from '../../js/data/player-progression.mjs';
import * as traitSystem from '../../js/systems/traits.mjs';
import {relabelSkillPointText} from '../../js/ui/navigation.mjs';


test("catalogCounts", () => {
 assert.equal(typeof startApp,"function","the production ES module should initialize and expose startApp");
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {

   const schoolTalents=['fire','air','water','earth','wild','normality','distortion','tempestSpec'];
   const skills={};
   const talents={};
   for(const cls of Object.keys(C)){
    const player={id:'p0',cls,level:20,talents:cls==='conjurador'?schoolTalents:[],learned:{}};
    skills[cls]=session.skillPool(player).length;
    talents[cls]=session.talentOptions(player).length;
   }
   assert.deepEqual(skills,{aruspice:32,conjurador:49,evocador:33,arcanista:41,barbaro:32,encantador:34,mistico:2});
   assert.deepEqual(talents,{aruspice:97,conjurador:179,evocador:87,arcanista:77,barbaro:108,encantador:94,mistico:60});
   console.log('Reglas de personaje: cantidades de habilidades y talentos por clase OK');
 } finally { Math.random = previousRandom; }
});

test("equipamientoCatalogs23", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {

   assert.equal(session.weaponFamily(276),30);assert.equal(session.weaponFamily(5),5);
   for(const [weapon,adjustment] of [[0,0],[1,0],[3,0],[4,1],[9,0],[30,-2],[276,-2]])assert.equal(session.spellAdjustment({weapon}),adjustment);
   assert.equal(session.bagLevel({},'knife'),0);
   assert.equal(session.bagLevel({ammoBags:{knife:99,shuriken:2}},'knife'),4);
   assert.equal(session.bagLevel({ammoBags:{knife:99,shuriken:2}},'shuriken'),2);
   assert.equal(session.startingAmmo({},'knife'),5);assert.equal(session.startingAmmo({},'tomahawk'),0);
   assert.equal(session.startingAmmo({ammoBags:{knife:2}},'knife'),15);
   const shooter={inventory:{},ammoBags:{knife:2,shuriken:4}};
   session.refillAmmo(shooter);
   assert.deepEqual(shooter.inventory,{knife:15,stone:0,shuriken:12,disc:0,tomahawk:0});
   console.log('Regresiones 2.3: reglas de arma y munición OK');
 } finally { Math.random = previousRandom; }
});

test("colisionTalentosWild", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {

   assert.deepEqual(TAL.normality,conjuradorTalents.talents.normality);
   assert.equal((TAL.normality[1].match(/Incompatible con Disformidad\./g)||[]).length,1);
   assert.deepEqual(TAL.wild,conjuradorTalents.talents.wild);
   assert.deepEqual(TAL.wildAruspice,aruspiceTalents.talents.wildAruspice);
   assert.deepEqual(TAL.wildAruspice2,aruspiceTalents.talents.wildAruspice2);
   assert.equal(Object.hasOwn(TAL,'wild2'),false);

   const aruspice={id:'p0',cls:'aruspice',level:20,talents:[],learned:{}};
   const conjurador={id:'p1',cls:'conjurador',level:20,talents:[],learned:{}};
   assert.equal(session.validTalentId(aruspice,'wild2'),true);
   assert.equal(session.validTalentId(conjurador,'wild2'),false);

   const oldAruspice={cls:'aruspice',talents:['wild','wild2']};
   session.migrateLegacyAruspiceWildTalents(oldAruspice);
   assert.deepEqual(oldAruspice.talents,['wildAruspice','wildAruspice2']);
   session.migrateLegacyAruspiceWildTalents(oldAruspice);
   assert.deepEqual(oldAruspice.talents,['wildAruspice','wildAruspice2'],'legacy migration must be idempotent');
   const oldConjurador={cls:'conjurador',talents:['wild']};
   session.migrateLegacyAruspiceWildTalents(oldConjurador);
   assert.deepEqual(oldConjurador.talents,['wild'],'conjurador specialization IDs must not be changed');

   session.draft=[{name:'Ada',cls:'aruspice',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{heal:1},talents:['wildAruspice']}];
   session.start();
   const legacySave=JSON.parse(JSON.stringify(session.state));
   legacySave.party[0].talents=['wild','wild2'];
   assert(session.validImport(legacySave),'old aruspice talent IDs must pass import validation');
   const migratedSave=session.initState(legacySave);
   assert.deepEqual(migratedSave.party[0].talents,['wildAruspice','wildAruspice2']);
   assert(session.validImport(migratedSave),'migrated legacy saves must remain importable');

   const player={id:'p0',name:'Teurgo',cls:'aruspice',attrs:Array(10).fill(0),talents:['wildAruspice'],learned:{},weapon:0,level:1,hp:20,actions:2,attacks:0,fv:0,gear:{armor:1,relics:[]},x:1,y:1,armorDur:1,used:{},talTurn:{},pain:{},saves:0,tiger:true,casting:'hit'};
   const target={id:'e0',name:'Objetivo',hp:100,max:100,range:1,x:2,y:1,armor:0};
   const reference={...player,talents:[],talTurn:{}};
   const referenceTarget={...target};
   session.state={party:[player],enemies:[target],fam:[],walls:[],phase:'battle',order:['p0'],active:0,round:1,log:[],stage:0};
   const without=session.hurt(reference,referenceTarget,session.getStats(reference).directBase+1,0,false);
   const first=session.hurt(player,target,session.getStats(player).directBase+1,0,false);
   assert.equal(first-without,1,'Instinto salvaje I adds one real damage to the first tiger basic hit');
   target.hp=100;player.attacks=0;
   const second=session.hurt(player,target,session.getStats(player).directBase+1,0,false);
   assert.equal(second,without,'the same talent cannot add its bonus twice in one turn');
   console.log('Talentos Wild: descripción, aislamiento por clase, efectos y migración heredada OK');
 } finally { Math.random = previousRandom; }
});

test("progresion65", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
   const rand=Math.random;
   const label={nodeType:3,nodeValue:'La Sabiduría no gastada se conserva. La Sabiduría (1 + Intelecto) permite comprar por 3 Sabiduría.'};
   relabelSkillPointText(label);
   assert.equal(label.nodeValue,'Los puntos de habilidad no gastados se conservan. Los puntos de habilidad (1 + Intelecto) permiten comprar por 3 puntos de habilidad.');
   Math.random=()=>0;
   session.draft=[{name:'Ada',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
   session.start();
   const p=session.state.party[0];
   assert.equal(REWARD_RELIC_KEYS.length,25);assert.equal(STORE_RELIC_KEYS.length,5);
   assert.equal(session.state.books.intellect,0);session.state.books.intellect=1;assert(session.addBook(p,'intellect'));
   assert.equal(p.bookAttrs[2],1);assert.equal(session.wisdom(p),2);
   session.state.books.talent=1;const talents=p.tp;assert(session.addBook(p,'talent'));assert.equal(p.tp,talents+1);

   const crystal=session.addRelic('foresightCrystal');assert(crystal);assert(session.equipRelic(p,crystal.id));
   assert(session.hasRelic(p,'foresightCrystal'));assert.equal(session.effectiveAttr(p,2),1);
   assert.equal(session.effectiveAttr(p,8),2);
   assert(!session.equipRelic(p,crystal.id));assert(!session.equipRelic(p,session.addRelic('foresightCrystal').id));
   p.attrs[2]=7;p.learned={charge:1};
   assert.equal(session.relicRemovalBlock(p,crystal.id),'');
   assert(session.unequipRelic(p,crystal.id));

   p.learned={};p.attrs[0]=5;p.cls='barbaro';
   const heavy=WEAP.findIndex((_,i)=>WREQ[i]===3&&session.weaponClassOK(p,i));assert(heavy>=0);
   p.weapon=heavy;
   const strength=session.strengthTotal(p);
   const gauntlet=session.addRelic('colossusGauntlet');assert(session.equipRelic(p,gauntlet.id));
   assert.equal(session.strengthTotal(p),strength);
   assert(session.strengthUsed(p)<=session.strengthTotal(p));
   assert.equal(session.relicRemovalBlock(p,gauntlet.id),'');
   assert(session.unequipRelic(p,gauntlet.id));
   p.learned={charge:1};

   session.state.traits.push('illumination');assert.equal(session.traitAttribute(p,2),1);assert.equal(session.traitAttribute({id:'outside'},2),0);
   assert(session.attrLabel(p,2).includes('+1 libro'));assert(session.attrLabel(p,2).includes('+1 rasgo'));
   Math.random=()=>0;
   p.level=6;session.updateTraitChoices();assert.equal(session.state.traitChoices.length,2);
   assert(session.state.traitChoices.every(c=>c.options.length===3&&new Set(c.options).size===3));

   Math.random=()=>0;
   const before=session.state.relicInventory.length,reward=session.awardCombatReward(77);
   assert.equal(reward.category,'relic');assert.equal(session.state.relicInventory.length,before+1);
   assert.equal(session.awardCombatReward(77),reward);assert.equal(session.state.relicInventory.length,before+1);
   const saved=JSON.parse(JSON.stringify(session.state)),loaded=session.initState(saved);
   assert.equal(loaded.progressionVersion,1);assert.equal(loaded.relicInventory.length,before+1);
   assert(session.validImport(loaded));
   for(const invalid of [{},[null],[...loaded.relicInventory,loaded.relicInventory[0]]]){
    assert.equal(session.validImport({...loaded,relicInventory:invalid}),false);
   }
   const reloaded=session.initState(JSON.parse(JSON.stringify(loaded)));
   assert.deepEqual(reloaded.relicInventory,loaded.relicInventory);
   assert.deepEqual(reloaded.traitChoices,loaded.traitChoices);
   assert.deepEqual(reloaded.books,loaded.books);
   assert.deepEqual(reloaded.party.map(p=>p.gear.relics),loaded.party.map(p=>p.gear.relics));

   const legacy=JSON.parse(JSON.stringify(loaded));delete legacy.progressionVersion;delete legacy.relicInventory;
   legacy.party[0].gear.relics=['heart','colossusGauntlet'];legacy.stock.relic=['heart','colossusGauntlet'];
   assert(session.validImport(legacy));
   const migrated=session.initState(legacy);
   assert.equal(migrated.relicInventory.filter(r=>r.key==='heart').length,1,JSON.stringify({inventory:migrated.relicInventory,gear:migrated.party[0].gear.relics,version:migrated.progressionVersion}));
   session.state=migrated;
   assert(session.hasRelic(migrated.party[0],'heart'));
   Math.random=rand;
   console.log('Progresión: libros, reliquias, rasgos, recompensas y migración OK')
 } finally { Math.random = previousRandom; }
});

test("progresionIntegrada28", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
   const rand=Math.random;
   session.render=()=>{};session.save=()=>true;
   // Victoria normal, derrota, victoria final, personaje caído y combate repetido.
   {
    Math.random=()=>0;
    session.draft=[
     {name:'Uno',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']},
     {name:'Dos',cls:'aruspice',attrs:[0,0,5,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{heal:1},talents:['wildAruspice']}
    ];
    session.start();
    // Derrota: no sube de nivel ni concede recompensas.
    session.newEncounter();
    session.state.party.forEach(p=>p.hp=0);
    const goldLost=session.state.gold,encounterLost=session.state.encounterId;
    assert.equal(session.check(),true);
    assert.equal(session.state.phase,'lost');
    assert.deepEqual(session.state.party.map(p=>[p.level,p.upgrade,p.tp]),[[1,0,0],[1,0,0]]);
    assert.equal(session.state.gold,goldLost);
    assert(!session.state.rewardedEncounters?.[encounterLost]);
    // Victoria normal con un personaje derrotado: ambos suben de nivel.
    session.newEncounter();
    session.state.party[1].hp=0;
    session.state.enemies.forEach(e=>e.hp=0);
    const goldBefore=session.state.gold,id1=session.state.encounterId,relicsBefore=session.state.relicInventory.length;
    assert.equal(session.check(),true);
    assert.equal(session.state.phase,'victory');
    assert.deepEqual(session.state.party.map(p=>[p.level,p.upgrade,p.tp]),[[2,1,1],[2,1,1]]);
    assert.equal(session.state.gold,goldBefore+MAPS[0].reward);
    assert.equal(session.state.relicInventory.length,relicsBefore+1);
    // Resolución repetida del mismo encuentro no vuelve a subir nivel ni pagar botín.
    const snap=JSON.stringify(session.state);
    assert.equal(session.check(),true);
    session.state.phase='battle';
    assert.equal(session.check(),true);
    session.state.phase='victory';
    assert.equal(JSON.stringify(session.state),snap);
    // Práctica: no entrega botín de recompensas; mantiene la conducta actual de subida de nivel.
    session.newEncounter();
    session.state.practice=true;
    const relicsPractice=session.state.relicInventory.length;
    session.state.enemies.forEach(e=>e.hp=0);
    assert.equal(session.check(),true);
    assert.equal(session.state.relicInventory.length,relicsPractice,'una práctica no concede reliquias/libros');
    assert.deepEqual(session.state.party.map(p=>p.level),[3,3]);
    assert.equal(session.state.traitChoices.length,1,'mantiene la elección de rasgo actual al llegar a nivel 3');
    delete session.state.practice;
    // Rasgo repetible en elecciones posteriores (nivel 6).
    assert(traitSystem.chooseTraitOption(session.state,0,session.state.traitChoices[0].options[0]));
    const picked=session.state.traits[0];
    session.state.party.forEach(p=>p.level=5);
    session.state.stage=MAPS.length-1;
    session.newEncounter();
    session.state.enemies.forEach(e=>e.hp=0);
    const finalId=session.state.encounterId,goldFinal=session.state.gold;
    assert.equal(session.check(),true);
    assert.equal(session.state.phase,'won');
    assert.deepEqual(session.state.party.map(p=>p.level),[6,6]);
    assert.equal(session.state.gold,goldFinal+MAPS[session.state.stage].reward);
    assert(session.state.rewardedEncounters[finalId]);
    assert.equal(session.state.traitChoices.length,1);
    assert.equal(session.state.traitChoices[0].options[0],picked,'un rasgo ya elegido puede volver a aparecer');
    // Puntos de libro separados de atributos manuales y reliquia temporal solo al equipar.
    const hero=session.state.party[0];
    const baseAttr0=hero.attrs[0];
    session.state.books.strength=1;assert(session.addBook(hero,'strength'));
    assert.equal(hero.attrs[0],baseAttr0);
    assert.equal(hero.bookAttrs[0],1);
    const gauntlet=session.addRelic('colossusGauntlet');assert(session.equipRelic(hero,gauntlet.id));
    const withRelic=session.effectiveAttr(hero,0);
    assert(session.allocateUpgradePoint(hero,0,()=>{}));
    assert.equal(hero.attrs[0],baseAttr0+1);
    assert.equal(hero.bookAttrs[0],1);
    assert.equal(session.effectiveAttr(hero,0),withRelic+1);
    // Guardar, exportar, importar y recargar no repiten recompensas ni pierden puntos pendientes.
    const serialized=JSON.stringify(session.state);
    const imported=JSON.parse(serialized);
    assert(session.validImport(imported));
    const reloaded=session.initState(imported);
    assert.deepEqual(reloaded.party.map(p=>[p.level,p.upgrade,p.tp]),session.state.party.map(p=>[p.level,p.upgrade,p.tp]));
    assert.deepEqual(reloaded.party[0].bookAttrs,hero.bookAttrs);
    assert.deepEqual(reloaded.traitChoices,session.state.traitChoices);
    assert.deepEqual(reloaded.resolvedEncounters,session.state.resolvedEncounters);
    assert.deepEqual(reloaded.rewardedEncounters,session.state.rewardedEncounters);
    session.state=reloaded;
    const rewardAgain=session.awardCombatReward(finalId);
    assert.deepEqual(rewardAgain,reloaded.rewardedEncounters[finalId]);
    // Compatibilidad con guardado antiguo sin progressionVersion, tp ni resolvedEncounters.
    const legacy=JSON.parse(JSON.stringify(reloaded));
    delete legacy.progressionVersion;delete legacy.relicInventory;delete legacy.books;
    delete legacy.traits;delete legacy.traitChoices;delete legacy.traitChoicesGranted;
    delete legacy.resolvedEncounters;delete legacy.rewardedEncounters;delete legacy.encounterId;delete legacy.nextEncounterId;
    for(const p of legacy.party){delete p.tp;delete p.bookAttrs;p.gear.relics=[]}
    assert(session.validImport(legacy));
    const migrated=session.initState(legacy);
    assert.equal(migrated.progressionVersion,1);
    assert.equal(migrated.party[0].tp,PLAYER_PROGRESSION_RULES.legacyDefaultTalentPoints);
    assert.equal(migrated.traitChoicesGranted,2,'no genera elecciones retroactivas al cargar nivel 6');
    assert.deepEqual(migrated.party[0].bookAttrs,Array(ATTR.length).fill(0));
    // Asignación de creación via playerProgression.
    const cHero={cls:'barbaro',attrs:Array(ATTR.length).fill(0),learned:{},talents:[],weapon:0,gear:{armor:0}};
    session.allocate(cHero,0,1);assert.equal(session.remaining(cHero),4);
    session.allocate(cHero,0,-1);assert.equal(session.remaining(cHero),5);
    Math.random=rand;
   }
   console.log('Fase 2.8: integración de progresión, victorias, prácticas, persistencia y compatibilidad OK');
 } finally { Math.random = previousRandom; }
});

test('un guardado anterior al rebalance de reliquias recupera presupuestos legales sin perder objetos ni atributos permanentes', () => {
  const session = createCombatSession();
  session.draft = [{name:'Ada', cls:'barbaro', attrs:[5,0,0,0,0,0,0,0,0,0], level:1, portrait:1, weapon:0, gear:{armor:1}, offhand:'none', learned:{charge:1}, talents:['baIra']}];
  session.start();
  const hero = session.state.party[0];
  assert.equal(Object.hasOwn(session.state, 'rewardGearBalance'), false);
  const ordinary = session.initState(JSON.parse(JSON.stringify(session.state)));
  assert.equal(Object.hasOwn(ordinary, 'rewardGearBalance'), false);
  for (const key of ['colossusGauntlet', 'foresightCrystal']) {
    assert(session.equipRelic(hero, session.addRelic(key).id));
  }
  hero.attrs[0] = 1;
  hero.attrs[2] = 7;
  hero.bookAttrs[2] = 1;
  hero.weapon = WEAP.findIndex((_, i) => WREQ[i] === 3 && session.weaponClassOK(hero, i));
  assert.ok(hero.weapon >= 0);
  hero.learned = { charge:4 };
  const old = JSON.parse(JSON.stringify(session.state));
  assert.equal(old.rewardGearBalance, 1);
  assert.equal(session.validImport(old), false, 'un guardado nuevo no puede exceder los presupuestos');
  delete old.rewardGearBalance;
  assert.equal(session.validImport(old), true, 'se acepta el presupuesto legal bajo las reglas antiguas');
  const loaded = session.initState(JSON.parse(JSON.stringify(old)));
  session.state = loaded;
  const fixed = loaded.party[0];
  assert.equal(loaded.rewardGearBalance, 1);
  assert.deepEqual(fixed.attrs, hero.attrs);
  assert.deepEqual(fixed.bookAttrs, hero.bookAttrs);
  assert.deepEqual(fixed.gear.relics, hero.gear.relics);
  assert.deepEqual(loaded.relicInventory, old.relicInventory);
  assert.ok(session.strengthUsed(fixed) <= session.strengthTotal(fixed));
  assert.ok(session.wisdomFree(fixed) >= 0);
  assert.ok(loaded.log.some(line => line.includes('Fuerza de las reliquias')));
  assert.ok(loaded.log.some(line => line.includes('Intelecto de la reliquia')));
  assert.equal(session.validImport(loaded), true);
  const reloaded = session.initState(JSON.parse(JSON.stringify(loaded)));
  assert.deepEqual(reloaded.party[0].learned, fixed.learned);
  assert.deepEqual(reloaded.log, loaded.log);
});
