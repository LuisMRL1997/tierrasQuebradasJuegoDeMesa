import test from 'node:test';
import assert from 'node:assert/strict';
import { createCommandSession } from '../../js/engine/command-session.mjs';
import { characterModel } from '../helpers/character-model.mjs';
import { createCombatSession } from '../helpers/combat-session.mjs';
import { skillMetadata } from '../../js/data/classes/evocador/abilities.mjs';
import { talentMetadata } from '../../js/data/classes/evocador/talents.mjs';
import { SKILL_PREREQUISITES } from '../../js/systems/character-learning.mjs';
import { previousTalentRank } from '../../js/systems/character-talents.mjs';
import { ULTIMATE_LEVEL } from '../../js/data/player-progression.mjs';

const hero = (overrides={})=>({id:'p0',name:'Ena',cls:'evocador',portrait:1,level:1,
  attrs:[0,0,1,0,4,0,0,0,0,0],weapon:0,gear:{armor:1,relics:[]},offhand:'none',
  learned:{evshock:1},talents:['evPersist'],...overrides});
const create = p=>createCommandSession({randomSeed:1}).dispatch({type:'game.create',party:[p]});
const canTalent=(c,p,key)=>c.characterOperations.changeTalent({...structuredClone(p),tp:1},key,false);

test('Hechicero: seis ofensivas o Escudo como habilidad inicial',()=>{
  const c=createCombatSession();
  const starters=Object.entries(skillMetadata).filter(([,m])=>m.categories.some(k=>k.startsWith('initial'))).map(([k])=>k);
  assert.deepEqual(starters,['evcrystal','evmist','evshock','evguard','evrupture','evchill','evshield']);
  for(const k of starters){
    const {id,level,gear,offhand,...sheet}=hero({learned:{[k]:1}});
    assert.equal(create(sheet).ok,true,k);
    assert.equal(c.canRank(hero({id:undefined,learned:{}}),k),true,k);
  }
  assert.equal(c.canRank(hero({id:undefined,learned:{}}),'evpath'),false);
  assert.equal(c.canRank(hero({id:undefined}),'evpath'),true);
});

test('33 habilidades del Hechicero respetan nivel de cada rango y definitivas exclusivas',()=>{
  const c=createCombatSession();
  assert.equal(Object.keys(skillMetadata).length,33);
  assert.deepEqual(new Set(Object.keys(skillMetadata)),new Set(c.skillPool(hero({level:20}))));
  for(const [key,meta] of Object.entries(skillMetadata)){
    assert.equal(meta.levels.length,c.maxSkill26(key),key);
    for(const [i,level] of meta.levels.entries()){
      const learned={};
      if(i)learned[key]=i;
      if(SKILL_PREREQUISITES[key])learned[SKILL_PREREQUISITES[key]]=1;
      const p=hero({level,learned});
      assert.equal(c.canRank(p,key),true,key+' rango '+(i+1));
      if(level>1)assert.equal(c.canRank({...p,level:level-1},key),false,key);
    }
  }
  assert.equal(c.canRank(hero({level:20,learned:{evrain:1}}),'evpossess'),false);
});

test('87 elecciones de talento: ningún rango salta su nivel o el rango anterior',()=>{
  const c=createCombatSession();
  assert.equal(Object.keys(talentMetadata).length,87);
  assert.deepEqual(new Set(c.talentOptions(hero({level:20}))),new Set(Object.keys(talentMetadata)));
  for(const [key,meta] of Object.entries(talentMetadata)){
    const previous=previousTalentRank(key);
    const p=hero({level:meta.level,talents:previous?[previous]:[]});
    assert.equal(canTalent(c,p,key),true,key);
    if(meta.level>1)assert.equal(canTalent(c,{...p,level:meta.level-1},key),false,key);
    if(previous)assert.equal(canTalent(c,{...p,talents:[]},key),false,key);
  }
});

test('recomendaciones del Hechicero no bloquean talentos y niveles futuros van al final',()=>{
  const c=createCombatSession(),p=hero({level:5});
  assert.equal(c.buildProgression.evaluate(p,'talent','evRepair').status,'notRecommended');
  assert.equal(canTalent(c,p,'evRepair'),true);
  p.learned.evshield=1;
  assert.equal(c.buildProgression.evaluate(p,'talent','evRepair').status,'recommended');
  assert.equal(c.buildProgression.sort(p,'skill',['evrain','evmist'])[1],'evrain');
  p.discarded={skills:['evmist'],talents:[]};
  assert.equal(c.buildProgression.evaluate(p,'skill','evmist').status,'discarded');
});

test('definitivas de todas las clases se aprenden a nivel 20',()=>{
  const c=createCombatSession();
  assert.equal(ULTIMATE_LEVEL,20);
  for(const cls of Object.keys(c.C))for(const key of c.C[cls].skills.filter(k=>c.ULT.includes(k))){
    const learned=SKILL_PREREQUISITES[key]?{[SKILL_PREREQUISITES[key]]:1}:{};
    const p=hero({cls,level:19,learned,talents:[]});
    assert.equal(c.canRank(p,key),false,cls+' '+key);
    assert.equal(c.canRank({...p,level:20},key),true,cls+' '+key);
  }
});

test('guardar una definitiva antigua no la pierde ni permite activarla antes de nivel 20',()=>{
  const {id,level,gear,offhand,...sheet}=hero();
  const result=create(sheet);
  assert.equal(result.ok,true);
  const c=createCombatSession(),save=structuredClone(result.snapshot),p=save.party[0];
  p.level=10;p.attrs[2]=20;p.learned.evrain=1;
  assert.equal(c.validImport(structuredClone(save)),true);
  const loaded=c.initState(structuredClone(save)).party[0];
  assert.equal(loaded.learned.evrain,1);
  Object.assign(loaded,{fv:100,actions:10});
  assert.equal(c.canUseSkill(loaded,'evrain'),false);
});

test('Zahorí: una escuela cada cinco niveles; Tempestad a 16, dragón a 20',()=>{
  const c=createCombatSession(),model=characterModel(),p=hero({cls:'conjurador',talents:['fire'],learned:{summon:1},actions:3,fv:20});
  assert.equal(model.canTalent({...p,level:5},'water'),false);
  assert.equal(model.canTalent({...p,level:6},'water'),true);
  p.talents.push('water');
  assert.equal(model.canTalent({...p,level:10},'air'),false);
  assert.equal(model.canTalent({...p,level:11},'air'),true);
  p.talents.push('air');
  assert.equal(model.canTalent({...p,level:15},'tempestSpec'),false);
  assert.equal(model.canTalent({...p,level:16},'tempestSpec'),true);
  assert.equal(model.validSpecs({...p,level:7}),false);
  assert.equal(model.validSpecs({...p,level:7},true),true);
  p.talents.push('tempestSpec');
  assert.equal(model.validSpecs({...p,level:10},true),true);
  assert.equal(model.validSpecs({...p,level:15}),false);
  c.state={phase:'battle',party:[p],fam:[],enemies:[],walls:[],order:[p.id],active:0};
  p.hp=20;p.level=19;
  assert.equal(c.canUseSkill(p,'invokedragon'),false);
  p.level=20;
  assert.equal(c.canUseSkill(p,'invokedragon'),true);
});
