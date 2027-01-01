import test from 'node:test';
import assert from 'node:assert/strict';
import {createCommandSession} from '../../js/engine/command-session.mjs';
import {createCombatSession} from '../helpers/combat-session.mjs';
import {talents,talentMetadata} from '../../js/data/classes/mistico/talents.mjs';
import {skillMetadata} from '../../js/data/classes/mistico/abilities.mjs';
import {previousTalentRank} from '../../js/systems/character-talents.mjs';

const sheet=(overrides={})=>({name:'Ena',cls:'mistico',portrait:1,weapon:0,
  attrs:[0,0,3,0,2,0,0,0,0,0],learned:{link:1},talents:['echoBond'],...overrides});
const create=p=>createCommandSession({randomSeed:1}).dispatch({type:'game.create',party:[p]});
const hero=(extra={})=>({...sheet(),id:'p0',level:1,gear:{armor:1,relics:[]},offhand:'none',...extra});
const swapPrereqs=['ecoHide','ecoFriends','ecoParasite','ecoReturn','ecoReturn2','ecoReturn3'];

test('El Místico puede aprender cualquiera de sus dos habilidades o ambas a nivel 1, una sola vez',()=>{
  const c=createCombatSession();
  assert.deepEqual(Object.keys(skillMetadata),['link','imitate']);
  for(const k of ['link','imitate']){
    const p=hero({learned:{}});
    assert.deepEqual(skillMetadata[k].levels,[1]);
    assert.equal(c.maxSkill26(k),1);
    assert.equal(c.canRank(p,k),true);
    assert.equal(c.isUlt(k),false);
    assert.equal(create(sheet({learned:{[k]:1}})).ok,true);
    assert.equal(create(sheet({learned:{[k]:2}})).ok,false);
    assert.equal(c.canRank({...p,level:20,learned:{[k]:1}},k),false);
  }
  const both=create(sheet({learned:{link:1,imitate:1}}));
  assert.equal(both.ok,true);
  assert.equal(c.wisdomFree(both.snapshot.party[0]),2);
});

test('Los 60 rangos respetan todos sus niveles, el rango previo y los requisitos de Intercambio',()=>{
  const c=createCombatSession();
  assert.equal(Object.keys(talentMetadata).length,60);
  assert.deepEqual(new Set(Object.keys(talentMetadata)),new Set(Object.keys(talents)));
  assert.deepEqual(new Set(c.talentOptions(hero())),new Set(Object.keys(talents)));
  const can=(level,key,known=[])=>c.characterOperations.changeTalent(hero({level,talents:[...known],tp:1}),key,false);
  for(const [key,{level}] of Object.entries(talentMetadata)){
    const previous=previousTalentRank(key),known=key==='ecoSwap'?swapPrereqs:previous?[previous]:[];
    assert.equal(can(level,key,known),true,key);
    if(level>1)assert.equal(can(level-1,key,known),false,key);
    if(previous)assert.equal(can(level,key,[]),false,key);
    if(key==='ecoSwap')for(const missing of swapPrereqs){
      assert.equal(can(level,key,known.filter(k=>k!==missing)),false,missing);
    }
    if(!previous)assert.equal(create(sheet({talents:[key]})).ok,level===1,key);
  }
  assert.equal(talentMetadata.ecoSwap.level,16);
  assert.equal(talentMetadata.ecoFriends2.level,13);
  assert.equal(talentMetadata.ecoAdapt.level,7);
  assert.equal(talentMetadata.ecoUsurp.level,5);
});

test('Los talentos no reciben avisos de build y los bloqueados aparecen al final',()=>{
  const c=createCombatSession(),p=hero({talents:[],learned:{imitate:1}});
  for(const k of Object.keys(talentMetadata)){
    assert.equal(c.buildProgression.evaluate(p,'talent',k).status,'neutral',k);
  }
  const sorted=c.buildProgression.sort(p,'talent',['ecoSwap','ecoReturn','ecoRest','ecoSym','ecoReturn2']);
  assert.deepEqual(sorted,['ecoReturn','ecoSym','ecoSwap','ecoRest','ecoReturn2']);
  p.discarded={skills:[],talents:['ecoReturn']};
  assert.equal(c.buildProgression.evaluate(p,'talent','ecoReturn').status,'discarded');
  assert.equal(c.characterOperations.changeTalent({...p,tp:1},'ecoReturn',false),true);
});

test('Vínculo copia hasta rango V por Sabiduría libre y rango del aliado, sin consumir la reserva',()=>{
  const c=createCombatSession();
  const p=hero({level:20,learned:{link:1,imitate:1},attrs:[0,0,16,0,0,0,0,0,0,0]});
  const ally={...p,id:'p1',cls:'arcanista',learned:{acDis:5,acVoid:3,acHyper:1}};
  const before=c.wisdomFree(p);
  assert.equal(before,15);
  assert.equal(c.ecoRanks(p,ally).acDis,5);
  assert.equal(c.ecoRanks(p,ally).acVoid,3);
  assert.equal(c.ecoRanks(p,ally).acHyper,undefined);
  for(const [free,rank] of [[14,4],[10,4],[9,3],[6,3],[5,2],[3,2],[2,1],[1,1],[0,undefined]]){
    p.attrs[2]=free+1;
    assert.equal(c.ecoRanks(p,ally).acDis,rank,'reserva '+free);
  }
  p.attrs[2]=16;
  assert.equal(c.wisdomFree(p),before);
  assert.equal(c.ecoRanks(p,ally).acDis,5);
  delete p.learned.link;
  assert.deepEqual(c.ecoRanks(p,ally),{});
});

test('Las dos habilidades propias siguen siendo válidas en combate pese a su rango único',()=>{
  const c=createCombatSession();
  c.render=()=>{};c.save=()=>true;
  const p=hero({level:1,learned:{link:1,imitate:1},talents:[],hp:20,fv:10,actions:4,
    x:1,y:1,attacks:0,armor:0,armorDur:0,saves:0,inventory:{},conjured:{},used:{},pain:{},talTurn:{}});
  const a={...structuredClone(p),id:'p1',cls:'arcanista',learned:{acDis:1},x:2,y:1};
  const e={id:'e0',name:'E',x:1,y:2,hp:100,max:100,range:1,armor:0,armorDur:0};
  c.state={party:[p,a],order:[p.id,a.id],active:0,phase:'battle',enemies:[e],fam:[],walls:[],
    log:[],stage:0,round:1,airZones:[],geysers:[],acZones:[]};
  assert.equal(c.canUseSkill(p,'link'),true);
  c.selected='link';assert.equal(c.valid(p,'link',a.x,a.y),true);c.act(a.x,a.y);
  assert.equal(p.copyAlly,a.id);
  assert.equal(c.canUseSkill(p,'imitate'),true);
  c.selected='imitate';assert.equal(c.valid(p,'imitate',e.x,e.y),true);c.act(e.x,e.y);
  assert.equal(p.copyEnemy.id,e.id);
  assert.ok(!p.copyAlly);
  assert.equal(e.hp,96);
  assert.ok(!c.canUseSkill(p,'imitate'));
});

test('Las partidas previas conservan talentos y recuperan una sola vez toda la Sabiduría de los rangos retirados',()=>{
  const c=createCombatSession(),created=create(sheet());
  assert.equal(created.ok,true);
  const save=structuredClone(created.snapshot),p=save.party[0];
  p.level=10;p.attrs[2]=15;p.learned={link:3,imitate:2};p.talents=['ecoSelf','ecoAdapt','ecoUsurp','ecoHide'];
  const oldFree=c.wisdomFree(p);
  assert.equal(c.validImport(save),true);
  assert.deepEqual(p.learned,{link:3,imitate:2}); // validar no toca los datos originales
  const loaded=c.initState(structuredClone(save));
  assert.deepEqual(loaded.party[0].learned,{link:1,imitate:1});
  assert.deepEqual(loaded.party[0].talents,p.talents);
  assert.equal(c.wisdomFree(loaded.party[0]),oldFree+7);
  assert.equal(c.wisdomFree(c.initState(structuredClone(loaded)).party[0]),oldFree+7);
  const illegal=structuredClone(save);illegal.party[0].learned.link=6;
  assert.equal(c.validImport(illegal),false);
});
