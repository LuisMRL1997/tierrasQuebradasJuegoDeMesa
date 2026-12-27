import test from 'node:test';
import assert from 'node:assert/strict';
import * as enemyRepertoires from '../../js/systems/enemy-repertoires.mjs';
import * as rewardSystem from '../../js/systems/rewards.mjs';
import * as relicSystem from '../../js/systems/relics.mjs';
import * as traitSystem from '../../js/systems/traits.mjs';
import * as bookSystem from '../../js/systems/books.mjs';
import * as effectSystem from '../../js/systems/relic-effects.mjs';
import * as playerProgression from '../../js/systems/player-progression.mjs';
import {PLAYER_PROGRESSION_RULES} from '../../js/data/player-progression.mjs';
import * as attributes from '../../js/data/attributes.mjs';
import fs from 'node:fs';

test("repertorios enemigos: migración sin azar y aislamiento", () => {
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
});

test("recompensas, propiedad, rasgos, consumo y drenaje", () => {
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
});

test("progresión: umbrales, niveles 1 a 100 y grupos", () => {
 for(const file of ['js/data/player-progression.mjs','js/systems/player-progression.mjs']){
  const source=fs.readFileSync(new URL('../../'+file,import.meta.url),'utf8');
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
});
