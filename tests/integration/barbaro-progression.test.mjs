import test from 'node:test';
import assert from 'node:assert/strict';
import {createCommandSession} from '../../js/engine/command-session.mjs';
import {createCombatSession} from '../helpers/combat-session.mjs';
import {skillMetadata} from '../../js/data/classes/barbaro/abilities.mjs';
import {talentMetadata,talents} from '../../js/data/classes/barbaro/talents.mjs';
import {previousTalentRank} from '../../js/systems/character-talents.mjs';
import {furyBoostDamage,frenzyShoutDamage,protectFromChallenged} from '../../js/systems/barbarian-progression-effects.mjs';

const hero=(overrides={})=>({id:'p0',name:'Ada',cls:'barbaro',portrait:1,level:1,
  attrs:[1,0,1,0,3,0,0,0,0,0],weapon:0,gear:{armor:1,relics:[]},offhand:'none',
  learned:{pummel:1},talents:['baIra'],...overrides});
const create=p=>createCommandSession({randomSeed:1}).dispatch({type:'game.create',party:[p]});
const canTalent=(c,p,key)=>c.characterOperations.changeTalent({...structuredClone(p),tp:1},key,false);
const family=(k,n)=>Array.from({length:n},(_,i)=>k+(i?i+1:''));

test('Bárbaro: cuatro iniciales, sin Golpe de Aura, y 32 habilidades escalonadas',()=>{
  const c=createCombatSession();
  const initial=Object.entries(skillMetadata).filter(([,m])=>m.categories.includes('initialOffense')).map(([k])=>k);
  assert.deepEqual(initial,['pummel','headhunter','charge','baClamor']);
  assert.equal(Object.keys(skillMetadata).length,32);
  assert.deepEqual(new Set(Object.keys(skillMetadata)),new Set(c.skillPool(hero({level:20}))));
  assert.equal(c.canRank(hero({level:20}),'strike'),false);
  for(const k of initial){
    const {id,level,gear,offhand,...sheet}=hero({learned:{[k]:1}});
    assert.equal(create(sheet).ok,true,k);
  }
  assert.equal(c.canRank(hero({id:undefined,learned:{}}),'cry'),false);
  assert.equal(c.canRank(hero({id:undefined}),'cry'),true);
  for(const [key,meta] of Object.entries(skillMetadata)){
    assert.equal(meta.levels.length,c.maxSkill26(key),key);
    for(const [i,level] of meta.levels.entries()){
      const p=hero({level,learned:i?{[key]:i}:{}});
      assert.equal(c.canRank(p,key),true,key+' rango '+(i+1));
      if(level>1)assert.equal(c.canRank({...p,level:level-1},key),false,key);
    }
  }
  assert.equal(c.canRank(hero({level:20,learned:{bladeStorm:1}}),'stampede'),false);
});

test('107 rangos de talentos respetan nivel y prerrequisitos',()=>{
  const c=createCombatSession();
  assert.equal(Object.keys(talentMetadata).length,107);
  assert.deepEqual(new Set(c.talentOptions(hero({level:20}))),new Set(Object.keys(talentMetadata)));
  for(const [key,meta] of Object.entries(talentMetadata)){
    const previous=previousTalentRank(key),p=hero({level:meta.level,talents:previous?[previous]:[]});
    assert.equal(canTalent(c,p,key),true,key);
    if(meta.level>1)assert.equal(canTalent(c,{...p,level:meta.level-1},key),false,key);
    if(previous)assert.equal(canTalent(c,{...p,talents:[]},key),false,key);
  }
  assert.equal(talentMetadata.baScavenge4.level,10);
  assert.equal(Object.keys(talents).length,107);
});

test('las recomendaciones no son restricciones y el nivel bloqueado va al final',()=>{
  const c=createCombatSession(),p=hero({level:5});
  assert.equal(c.buildProgression.evaluate(p,'talent','baCombo').status,'notRecommended');
  assert.equal(canTalent(c,p,'baCombo'),true);
  p.learned.charge=1;
  assert.equal(c.buildProgression.evaluate(p,'talent','baCombo').status,'recommended');
  assert.deepEqual(c.buildProgression.sort(p,'skill',['sniper','pummel','baShock']).at(-1),'sniper');
  p.discarded={skills:['baShock'],talents:[]};
  assert.equal(c.buildProgression.evaluate(p,'skill','baShock').status,'discarded');
});

test('migración de Golpe de Aura a Zurrar preserva el máximo y libera puntos duplicados',()=>{
  const {id,level,gear,offhand,...sheet}=hero();
  const result=create(sheet);
  assert.equal(result.ok,true);
  const c=createCombatSession(),save=structuredClone(result.snapshot),p=save.party[0];
  p.level=12;p.attrs[2]=40;p.learned={strike:3,pummel:2};
  p.discarded={skills:['strike','pummel'],talents:[]};
  p.combatPrefs={favorites:['strike','pummel'],uses:{strike:5,pummel:2}};
  const used=c.wisdomFree(p);
  assert.equal(c.validImport(structuredClone(save)),true);
  const loaded=c.initState(structuredClone(save)).party[0];
  assert.deepEqual(loaded.learned,{pummel:3});
  assert.equal(c.wisdomFree(loaded)-used,3);
  assert.deepEqual(loaded.discarded.skills,['pummel']);
  assert.deepEqual(loaded.combatPrefs.favorites,['pummel']);
  assert.deepEqual(loaded.combatPrefs.uses,{pummel:5});
});

function world(extra={}){
  const c=createCombatSession();
  c.render=()=>{};c.save=()=>true;
  const p=hero({level:20,attrs:[0,0,0,0,0,0,0,0,0,0],hp:100,fv:20,actions:10,attacks:0,
    armor:0,armorDur:0,inventory:{stone:0,knife:10,shuriken:0,disc:0,tomahawk:0},
    conjured:{},used:{},talTurn:{},pain:{},saves:0,x:1,y:1,...extra});
  const e={id:'e0',name:'E0',hp:100,max:100,x:2,y:1,range:1,armor:0,armorDur:0,stun:0,root:0};
  const e2={...e,id:'e1',name:'E1',x:1,y:2};
  c.state={party:[p],order:[p.id],active:0,phase:'battle',enemies:[e,e2],fam:[],walls:[],log:[],stage:0,
    round:1,airZones:[],geysers:[],acZones:[]};
  return {c,p,e,e2};
}

test('los cinco rangos de Frenesí conservan consumos, duración y sustitución',()=>{
  const {c,p}=world();
  for(let n=1;n<=5;n++){
    p.learned={baFrenzyCombat:n,baFrenzyChallenge:n,baFrenzyWar:n};
    for(const ira of [3,6]){
      p.baIraPoints=ira;
      assert.equal(c.activateFrenzy(p,'baFrenzyCombat'),true);
      assert.equal(p.baFrenzyState.dexterity,n*2+(ira===6?2:0));
      assert.equal(p.baIraPoints,0);
      p.baIraPoints=ira;
      assert.equal(c.activateFrenzy(p,'baFrenzyChallenge'),true);
      assert.equal(p.baFrenzyState.protection,Math.ceil(n/2)+(ira===6?1:0));
      assert.equal(p.baFrenzyState.turns,2);
    }
    p.baIraPoints=5;p.baFurySpent=true;
    assert.equal(c.activateFrenzy(p,'baFrenzyWar'),true);
    assert.equal(p.baFurySpent,false);
    assert.equal(furyBoostDamage(p),n+2);
    assert.equal(frenzyShoutDamage(p),Math.ceil(n/2));
  }
});

test('Desafío IV provoca dos enemigos distintos y reduce un daño efectivo sin reiniciar por cambio de Frenesí',()=>{
  const {c,p,e,e2}=world({learned:{baFrenzyChallenge:4,baFrenzyCombat:1},baIraPoints:6});
  c.activateFrenzy(p,'baFrenzyChallenge');
  c.battleHit(p,e,5,0,true);
  c.battleHit(p,e,5,0,true);
  c.battleHit(p,e2,5,0,true);
  assert.deepEqual(p.baFrenzyProvokedIds,['e0','e1']);
  assert.equal(e2.baChallenge.id,p.id);
  assert.equal(protectFromChallenged(p,e,0),0);
  assert.equal(p.baFrenzyGuardUsed,undefined);
  assert.equal(protectFromChallenged(p,e,4),3);
  assert.equal(protectFromChallenged(p,e2,4),4);
  p.baIraPoints=6;c.activateFrenzy(p,'baFrenzyCombat');
  p.baIraPoints=6;c.activateFrenzy(p,'baFrenzyChallenge');
  assert.equal(p.baFrenzyGuardUsed,true);
  assert.deepEqual(p.baFrenzyProvokedIds,['e0','e1']);
});

test('Aura III, Sed III, Aullido III, Concentración III y Puntería III tienen efectos reales',()=>{
  const {c,p,e,e2}=world({talents:[...family('baStrength',3),...family('baThirst',3),...family('baHowl',3),
    ...family('baFocus',3),...family('baAim',3),'baIra']});
  const ally=hero({id:'p1',cls:'arcanista'});
  assert.equal(c.auraValue(p,p,0),4);
  assert.equal(c.auraValue(p,ally,0),3);
  e.hp=e2.hp=1;p.baIraPoints=0;
  const actions=p.actions;
  c.battleHit(p,e,10);
  c.battleHit(p,e2,10);
  assert.equal(p.actions,actions+2);
  assert.equal(p.baIraPoints,6);
  assert.equal(c.focusLimit(p),2);
  p.baFocusCount=2;p.baAim=true;
  assert.equal(c.shotCost(p,'focusShot'),0);
  assert.equal(c.shotCost(p,'heavyShot'),0);
});

test('Paliza, Ímpetu, Hendidura e Instinto berserker III amplían sus efectos sin perder los anteriores',()=>{
  function hitWith(n,key,prepare){
    const {c,p,e}=world({learned:{pummel:1,charge:1,berserk:1},talents:family(key,n)});
    prepare?.(c,p,e);
    c.selected=key==='baRush'?'charge':'pummel';
    c.act(e.x,e.y);
    return {c,p,e,damage:100-e.hp};
  }
  const combo=n=>hitWith(n,'baCombo',(c,p,e)=>{p.baTarget=e.id;});
  const a=combo(2),b=combo(3);
  assert.equal(b.damage-a.damage,2);
  assert.equal(a.p.actions,b.p.actions);
  const rush=n=>hitWith(n,'baRush',(c,p,e)=>{e.x=4;});
  assert.equal(rush(3).damage-rush(2).damage,2);
  const {c,p,e}=world({talents:family('baCleave',3),learned:{pummel:1}});
  e.armor=20;e.armorDur=20;
  for(let i=0;i<4;i++){c.selected='pummel';c.act(e.x,e.y);}
  assert.equal(e.armor,14);
  p.talents=family('baFrenzyTal',3);p.physical59=0;p.learned.berserk=1;
  c.selected='berserk';c.act(p.x,p.y);
  assert.equal(p.physical59,3);
  assert.equal(p.berserk59,3);
});

test('Verdugo III añade daño directo sin otro golpe y Masacre III devuelve una primera acción',()=>{
  function execute(n){
    const {c,p,e}=world({talents:[...family('baExecutioner',n),...family('baMassacre',3)],learned:{baExecute:1}});
    e.hp=40;e.armor=10;e.armorDur=100;
    c.selected='baExecute';c.act(e.x,e.y);
    return {c,p,e,damage:40-e.hp};
  }
  const a=execute(2),b=execute(3);
  assert.equal(b.damage-a.damage,2);
  assert.equal(b.p.attacks,a.p.attacks);
  const {c,p,e,e2}=world({talents:family('baMassacre',3),learned:{baExecute:1}});
  e.hp=e2.hp=1;c.state.enemies.push({...e,id:'e2',x:4,y:4,hp:100});
  const actions=p.actions;
  c.selected='baExecute';c.act(e.x,e.y);
  assert.equal(p.actions,actions);
  assert.equal(p.used.baExecute,undefined);
  c.selected='baExecute';c.act(e2.x,e2.y);
  assert.equal(p.actions,actions-1);
});

test('Himno III potencia al grupo, concede dos gritos sin acción y Voz III no amplía el alcance de II',()=>{
  const {c,p,e}=world({talents:[...family('baOrchestra',3),...family('baConductor',3),...family('baVoice',3)],
    learned:{baHymn:1,baClamor:1,baShock:1}});
  const ally=hero({id:'p1',cls:'arcanista',hp:10,fv:3,x:3,y:1});
  c.state.party.push(ally);
  const actions=p.actions;
  c.selected='baHymn';c.act(p.x,p.y);
  assert.equal(p.baOrch,2);
  assert.equal(ally.baOrch,2);
  assert.equal(p.baDirector,3);
  const fv=p.fv;
  assert.equal(c.skillDef(p,'baClamor')[3],0);
  c.selected='baClamor';c.act(e.x,e.y);
  assert.equal(p.actions,actions-1);
  assert.equal(p.fv,fv);
  assert.equal(p.baDirector,1);
  assert.equal(c.skillDef(p,'baShock')[3],1);
  c.selected='baShock';c.act(e.x,e.y);
  assert.equal(p.actions,actions-1);
  assert.equal(p.baDirector,undefined);
  const range=c.skillDef(p,'baClamor')[2];
  p.talents=p.talents.filter(k=>k!=='baVoice3');
  assert.equal(c.skillDef(p,'baClamor')[2],range);
});

test('Guardaespaldas y Acrobacia III conservan la intercepción y munición única',()=>{
  const {c,p,e}=world({talents:family('baBodyguard',3),learned:{intervene:1}});
  const ally=hero({id:'p1',cls:'arcanista',hp:10,fv:3,x:1,y:2});
  c.state.party.push(ally);
  c.selected='intervene';c.act(ally.x,ally.y);
  assert.equal(ally.baGuard.armor,4);
  const [target,protection]=c.interceptAttack(ally);
  assert.equal(target,p);
  assert.equal(protection,4);
  function separate(n){
    const {c,p,e}=world({talents:family('baAcrobat',n),learned:{separate:1,headhunter:1},x:4,y:1});
    e.x=5;
    c.selected='separate';c.act(e.x,e.y);
    return {damage:100-e.hp,ammo:p.inventory.knife};
  }
  const a=separate(2),b=separate(3);
  assert.equal(b.damage-a.damage,2);
  assert.equal(a.ammo,9);
  assert.equal(b.ammo,9);
});

test('Desafío y Superreflejos consumen sus límites en la resolución de impactos enemigos real',()=>{
  const {c,p,e}=world({learned:{baFrenzyChallenge:2},baIraPoints:6,talents:family('baReflex',3)});
  c.activateFrenzy(p,'baFrenzyChallenge');
  e.baChallenge={id:p.id,turns:1};
  p.saves=2;
  const originalHP=e.hp;
  c.normEnemyDamage(e,p,8,false);
  c.normEnemyDamage(e,p,8,false);
  assert.equal(p.baCounterUsed,2);
  assert.ok(e.hp<originalHP);
  assert.equal(p.baFrenzyGuardUsed,undefined);
  const a=c.normEnemyDamage(e,p,8,false);
  const b=c.normEnemyDamage(e,p,8,false);
  assert.equal(b-a,1);
  assert.equal(p.baFrenzyGuardUsed,true);
});
