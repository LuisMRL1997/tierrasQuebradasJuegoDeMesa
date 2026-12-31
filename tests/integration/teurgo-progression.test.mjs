import test from 'node:test';
import assert from 'node:assert/strict';
import { createCommandSession } from '../../js/engine/command-session.mjs';
import { createCombatSession } from '../helpers/combat-session.mjs';
import { skillMetadata } from '../../js/data/classes/aruspice/abilities.mjs';
import { talentMetadata, groups } from '../../js/data/classes/aruspice/talents.mjs';
import { SKILL_PREREQUISITES } from '../../js/systems/character-learning.mjs';
import { createRadianceHerbal } from '../../js/systems/radiance-herbal.mjs';
import { createRadianceTechniques } from '../../js/systems/radiance-techniques.mjs';
import { previousTalentRank } from '../../js/systems/character-talents.mjs';

const hero = (overrides = {}) => ({
  id:'p0', name:'Ada', cls:'aruspice', level:1, attrs:[5,0,0,0,0,0,0,0,0,0],
  weapon:0, gear:{armor:1,relics:[]}, offhand:'none', talents:['renew'],
  learned:{heal:1}, ...overrides
});
const sheet = (overrides = {}) => ({
  name:'Ada', cls:'aruspice', portrait:1, weapon:0, attrs:[5,0,0,0,0,0,0,0,0,0],
  learned:{heal:1}, talents:['renew'], ...overrides
});
const canTalent = (c,p,key) => c.characterOperations.changeTalent({...structuredClone(p),tp:1},key,false);
const create = p => createCommandSession({randomSeed:1}).dispatch({type:'game.create',party:[p]});

test('Teúrgo puede empezar como sanador, invocador de Herbal o atacante',()=>{
  const c=createCombatSession();
  const starters=Object.entries(skillMetadata).filter(([,m])=>m.categories.some(k=>k.startsWith('initial'))).map(([k])=>k);
  assert.deepEqual(starters,['spiral','lash','vine','tiger','heal','herbal']);
  for(const key of starters){
    assert.ok(c.canRank(hero({id:undefined,learned:{}}),key),key);
    assert.equal(create(sheet({learned:{[key]:1}})).ok,true,key);
  }
  assert.equal(c.canRank(hero({id:undefined,learned:{}}),'bear'),false);
  assert.equal(create(sheet({learned:{bear:1}})).ok,false);
  assert.ok(c.canRank(hero({id:undefined}),'bear'));
});

test('los 32 desbloqueos y rangos de habilidades se aplican en el motor',()=>{
  const c=createCombatSession();
  assert.equal(Object.keys(skillMetadata).length,32);
  assert.deepEqual(new Set(Object.keys(skillMetadata)),new Set(c.skillPool(hero({level:20}))));
  for(const [key,meta] of Object.entries(skillMetadata)){
    assert.equal(meta.levels.length,c.maxSkill26(key),key);
    for(const [i,level] of meta.levels.entries()){
      const learned={};
      if(i) learned[key]=i;
      if(SKILL_PREREQUISITES[key]) learned[SKILL_PREREQUISITES[key]]=1;
      const p=hero({level,learned});
      assert.equal(c.canRank(p,key),true,`${key} rango ${i+1}`);
      if(level>1) assert.equal(c.canRank({...p,level:level-1},key),false,key);
    }
    const p=hero({level:20,learned:{[key]:meta.levels.length}});
    assert.equal(c.canRank(p,key),false,key);
  }
  assert.equal(c.canRank(hero({level:20,learned:{corona:1}}),'wolf'),false);
  assert.equal(c.canRank(hero({level:10}),'scratch'),false);
});

test('97 rangos de 35 familias con requisitos de nivel y rango anterior',()=>{
  const c=createCombatSession();
  assert.equal(groups.radiant.length,35);
  assert.equal(Object.keys(talentMetadata).length,97);
  assert.deepEqual(new Set(c.talentOptions(hero({level:20}))),new Set(Object.keys(talentMetadata)));
  for(const [key,meta] of Object.entries(talentMetadata)){
    const previous=previousTalentRank(key);
    const p=hero({level:meta.level,talents:previous?[previous]:[]});
    assert.equal(canTalent(c,p,key),true,key);
    if(meta.level>1) assert.equal(canTalent(c,{...p,level:meta.level-1},key),false,key);
    if(previous) assert.equal(canTalent(c,{...p,talents:[]},key),false,key);
  }
});

test('el consejo de build es dinámico, no bloqueante y coloca los niveles futuros al final',()=>{
  const c=createCombatSession(),p=hero({level:5});
  const evaluate=(kind,key)=>c.buildProgression.evaluate(p,kind,key);
  assert.equal(evaluate('talent','field').status,'notRecommended');
  assert.equal(canTalent(c,p,'field'),true);
  assert.equal(evaluate('skill','agony').status,'lowCompat');
  assert.equal(evaluate('skill','flower').status,'notRecommended');
  p.learned.herbal=1;
  assert.equal(evaluate('talent','field').status,'recommended');
  assert.notEqual(evaluate('skill','flower').status,'notRecommended');
  p.discarded={skills:['herbal'],talents:['field']};
  assert.equal(evaluate('talent','field').status,'discarded');
  assert.deepEqual(c.buildProgression.sort(p,'talent',['holy','field','renew2','radFortitude']),
    ['renew2','radFortitude','field','holy']);
});

test('las partidas antiguas conservan los rangos y talentos, salvo Furia sin escalado',()=>{
  const result=create(sheet());
  assert.equal(result.ok,true);
  const c=createCombatSession(),save=structuredClone(result.snapshot),p=save.party[0];
  p.level=10; p.attrs[2]=15;
  p.learned={heal:1,fury:5,penance:3};
  p.talents=['renew','renew2','boil'];
  assert.equal(c.validImport(structuredClone(save)),true);
  const loaded=c.initState(structuredClone(save)).party[0];
  assert.deepEqual(loaded.learned,{heal:1,fury:1,penance:3});
  assert.deepEqual(loaded.talents,p.talents);
  assert.equal(p.learned.fury,5);
});

function battle(talents){
  const c=createCombatSession({randomSeed:1});
  const p=hero({level:10,attrs:[0,0,10,5,20,10,0,0,0,0],talents,
    learned:{heal:1,spiral:1,expiation:1,calm:1,herbal:1,tiger:1},hp:10,fv:0,actions:3,attacks:0,
    armor:0,armorDur:0,used:{},talTurn:{},pain:{},saves:0,x:2,y:2});
  const a={...structuredClone(p),id:'p1',cls:'barbaro',talents:[],learned:{},x:2,y:3,hp:1};
  const enemies=Array.from({length:3},(_,i)=>({id:'e'+i,name:'Rival '+i,hp:100,max:100,x:3+i,y:3,range:1,armor:0,armorDur:0}));
  c.state={party:[p,a],order:['p0','p1'],active:0,phase:'battle',enemies,fam:[],
    walls:[],log:[],stage:0,round:1,airZones:[],geysers:[],acZones:[],items:{},traits:[]};
  return {c,p,a,enemies};
}

test('Renovar III, Consuelo III, Empatía III y Explosión sagrada III respetan sus límites',()=>{
  const {c,p,a,enemies}=battle(['renew','renew2','renew3','solace3','empathy3','holy3']);
  for(let i=0;i<4;i++) c.directHeal(p,a,1,'heal');
  assert.deepEqual(a.renew,Array(3).fill({owner:'p0',heal:11}));
  assert.equal(a.rejuv.length,3);
  assert.equal(p.renew.length,2);
  assert.equal(p.rejuv.length,2);
  assert.ok(enemies[0].hp<100);
  assert.ok(enemies[1].hp<100);
  assert.equal(enemies[2].hp,100);
});

test('Purificación III se activa dos veces, en turnos y objetivos distintos',()=>{
  const {c,p,enemies}=battle(['holyjudgment3']);
  assert.ok(c.holyJudgment(p,enemies[0]));
  assert.equal(p.radJudgments,1);
  p.used={};
  assert.equal(c.holyJudgment(p,enemies[1]),false);
  p.talTurn={};
  assert.ok(c.holyJudgment(p,enemies[1]));
  p.used={};p.talTurn={};
  assert.equal(c.holyJudgment(p,enemies[2]),false);
  assert.equal(p.radJudgments,2);
});

test('Carne viva III, Martirio III y Golpe doloroso III escalan sin repetir cargas ilimitadamente',()=>{
  const {c,p,enemies}=battle(['rawFlesh3','radMartyr3','painful3']);
  const max=c.getStats(p).hp;
  p.hp=Math.floor(max*0.6);
  assert.equal(c.rawFlesh(p),p.level);
  p.hp=Math.floor(max*0.6)+1;
  assert.equal(c.rawFlesh(p),0);
  p.hp=Math.floor((max-1)/2);
  const withMartyr=c.skill58(p,'spiral');
  p.talents=p.talents.filter(t=>t!=='radMartyr3');
  assert.equal(withMartyr-c.skill58(p,'spiral'),Math.floor((max-p.hp)/3)+1-Math.floor((max-p.hp)/5));
  for(let i=0;i<3;i++) assert.equal(c.painfulBonus(p,enemies[0]),1);
  assert.equal(c.painfulBonus(p,enemies[0]),0);
  assert.equal(p.pain.e0,3);
});

test('Fotosíntesis III y Adaptación III tienen cargas y alcance efectivos',()=>{
  const {c,p}=battle(['photosynthesis3','adaptation3']);
  c.state.fam=[{id:'f0',name:'Herbal',herbal:true,owner:p.id,hp:10,max:10,x:4,y:2}];
  assert.equal(createRadianceHerbal(c).photosynthesisStart(p),2);
  assert.equal(p.fv,2);
  p.adapted=['tiger'];
  assert.equal(createRadianceTechniques(c).adaptationFree(p,'tiger'),true);
  p.adapted.push('tiger');
  assert.equal(createRadianceTechniques(c).adaptationFree(p,'tiger'),false);
  assert.equal(createRadianceTechniques(c).adaptationFree(p,'bear'),true);
});
