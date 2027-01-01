import test from 'node:test';
import assert from 'node:assert/strict';
import {createCommandSession} from '../../js/engine/command-session.mjs';
import {createCombatSession} from '../helpers/combat-session.mjs';
import {skillMetadata} from '../../js/data/classes/encantador/abilities.mjs';
import {talentMetadata,talents} from '../../js/data/classes/encantador/talents.mjs';
import {SKILL_PREREQUISITES} from '../../js/systems/character-learning.mjs';
import {grantTurnKnife} from '../../js/systems/turn-knife.mjs';
import {previousTalentRank} from '../../js/systems/character-talents.mjs';

const hero=(extra={})=>({id:'p0',name:'Ada',cls:'encantador',portrait:1,level:1,
  attrs:[1,0,1,0,3,0,0,0,0,0],weapon:0,gear:{armor:1,relics:[]},offhand:'none',
  learned:{turret:1},talents:['enGenius'],...extra});
const create=p=>createCommandSession({randomSeed:1}).dispatch({type:'game.create',party:[p]});
const canTalent=(c,p,k)=>c.characterOperations.changeTalent({...structuredClone(p),tp:1},k,false);
const family=(key,n=3)=>Array.from({length:n},(_,i)=>key+(i?i+1:''));
const sheet=extra=>{const {id,level,gear,offhand,...p}=hero(extra);return p};

test('Encantador: nueve iniciales y las 34 habilidades desbloqueables',()=>{
  const c=createCombatSession(),initial=Object.entries(skillMetadata).filter(([,m])=>m.categories.some(k=>k.startsWith('initial'))).map(([k])=>k);
  assert.deepEqual(initial,['pulse','turret','enGrenade','enSuper','enImprove','enRepair','enEdge','enFocus','enLife']);
  assert.equal(Object.keys(skillMetadata).length,34);
  assert.deepEqual(new Set(Object.keys(skillMetadata)),new Set(c.skillPool(hero({level:20}))));
  for(const key of initial){
    assert.equal(c.canRank(hero({id:undefined,learned:{}}),key),true,key);
    assert.equal(create(sheet({learned:{[key]:1},weapon:0})).ok,true,key);
  }
  assert.equal(c.canRank(hero({id:undefined,learned:{}}),'jet'),false);
  assert.equal(c.canRank(hero({id:undefined}),'jet'),true);
  for(const [key,meta] of Object.entries(skillMetadata)){
    assert.equal(meta.levels.length,c.maxSkill26(key),key);
    for(const [i,level] of meta.levels.entries()){
      const learned=i?{[key]:i}:{};
      if(SKILL_PREREQUISITES[key])learned[SKILL_PREREQUISITES[key]]=1;
      const p=hero({level,learned});
      assert.equal(c.canRank(p,key),true,key+' '+(i+1));
      if(level>1)assert.equal(c.canRank({...p,level:level-1},key),false,key);
    }
  }
  assert.equal(c.canRank(hero({level:20}),'enTime'),false);
  assert.equal(c.canRank(hero({level:20,learned:{enSuit:1}}),'enMaster'),false);
});

test('Encantador: 94 rangos, escalonados y con prerrequisitos',()=>{
  const c=createCombatSession();
  assert.equal(Object.keys(talents).length,94);
  assert.equal(Object.keys(talentMetadata).length,94);
  assert.deepEqual(new Set(c.talentOptions(hero({level:20}))),new Set(Object.keys(talentMetadata)));
  for(const [key,meta] of Object.entries(talentMetadata)){
    const previous=previousTalentRank(key);
    const extra=key.startsWith('enFeedback')?['enRapid']:[];
    const p=hero({level:meta.level,talents:previous?[...extra,previous]:extra});
    assert.equal(canTalent(c,p,key),true,key);
    if(meta.level>1)assert.equal(canTalent(c,{...p,level:meta.level-1},key),false,key);
    if(previous)assert.equal(canTalent(c,{...p,talents:extra},key),false,key);
  }
  assert.equal(canTalent(c,hero({level:20,talents:[]}),'enFeedback'),false);
});

test('la orientación de builds no bloquea el aprendizaje y las opciones futuras van al final',()=>{
  const c=createCombatSession(),p=hero({level:5});
  assert.equal(c.buildProgression.evaluate(p,'talent','enDestruct').status,'recommended');
  assert.equal(c.buildProgression.evaluate(p,'talent','enPlasma').status,'notRecommended');
  assert.equal(canTalent(c,p,'enPlasma'),true);
  p.learned.enGrenade=1;
  assert.equal(c.buildProgression.evaluate(p,'talent','enPlasma').status,'recommended');
  assert.equal(c.buildProgression.evaluate(p,'skill','pulse').status,'neutral');
  p.weapon=3;
  assert.equal(c.buildProgression.evaluate(p,'skill','pulse').status,'recommended');
  assert.equal(c.buildProgression.sort(p,'skill',['enSuit','turret','enGrenade']).at(-1),'enSuit');
  p.discarded={skills:['enGrenade'],talents:[]};
  assert.equal(c.buildProgression.evaluate(p,'skill','enGrenade').status,'discarded');
});

function world(extra={}){
  const c=createCombatSession();
  c.render=()=>{};c.save=()=>true;
  const p=hero({level:20,attrs:[0,0,0,0,0,0,0,0,0,0],hp:20,fv:10,actions:8,attacks:0,
    armor:0,armorDur:0,inventory:{stone:0,knife:10,shuriken:0},conjured:{},used:{},talTurn:{},pain:{},saves:0,x:1,y:1,...extra});
  const e={id:'e0',name:'E0',hp:100,max:100,x:2,y:1,range:1,armor:0,armorDur:0,stun:0,root:0};
  const e2={...e,id:'e1',name:'E1',x:1,y:2};
  c.state={party:[p],order:[p.id],active:0,phase:'battle',enemies:[e,e2],fam:[],walls:[],log:[],stage:0,
    round:1,airZones:[],geysers:[],acZones:[],grenades34:[],mines32:[]};
  return {c,p,e,e2};
}

test('Drones III y Recolector III: acciones físicas, dos cuchillos y shuriken cada tres turnos',()=>{
  const {c,p}=world({talents:[...family('enDrones'),...family('enCollector')],inventory:{}});
  c.beginTurn(p);
  assert.equal(p.physical59,3);
  assert.equal(p.inventory.knife,2);
  grantTurnKnife(c,p);
  assert.equal(p.inventory.knife,2);
  for(let i=2;i<=3;i++){
    c.state.round=i;c.beginTurn(p);
    assert.equal(p.physical59,2);
  }
  assert.equal(p.inventory.knife,6);
  assert.equal(p.inventory.shuriken,1);
  p.talents=family('enCollector',2);c.state.round++;
  grantTurnKnife(c,p);assert.equal(p.inventory.knife,8);
  assert.equal(p.inventory.shuriken,1);
});

test('Munición alternativa III conserva los contadores antiguos y concede dos consumos independientes',()=>{
  const {c,p}=world({weapon:3,learned:{pulse:1,enIntense:1},talents:family('enAlt'),altUsed33:{pulse:true}});
  assert.equal(c.ammoReady33(p,'pulse'),true);
  assert.equal(c.ammoReady33(p,'enIntense'),true);
  p.altUsed33.pulse=2;
  assert.equal(c.ammoReady33(p,'pulse'),false);
  assert.equal(c.ammoReady33(p,'enIntense'),true);
  p.altUsed33.enIntense=2;
  assert.equal(c.ammoReady33(p,'enIntense'),false);
  p.talents=family('enAlt',2);p.altUsed33={pulse:true,enIntense:true};
  assert.equal(c.ammoReady33(p,'pulse'),false);
});

test('Reserva III añade un misil inicial y no gasta las reservas de emergencia; racimo III añade daño fijo',()=>{
  const {c,p,e,e2}=world({learned:{enMissile:1},talents:[...family('enReserve'),...family('enCluster')]});
  assert.equal(c.left39(p),2);
  p.reserve39=2;assert.equal(c.left39(p),4);
  p.shots39=1;assert.equal(c.left39(p),3);
  const range=c.skillDef(p,'enMissile')[2];
  c.selected='enMissile';assert.equal(c.valid(p,'enMissile',e.x,e.y),true);c.act(e.x,e.y);const damage=100-e.hp;
  const old=world({learned:{enMissile:1},talents:[...family('enReserve',2),...family('enCluster',2)]});
  assert.equal(old.c.skillDef(old.p,'enMissile')[2],range);
  old.c.selected='enMissile';assert.equal(old.c.valid(old.p,'enMissile',old.e.x,old.e.y),true);old.c.act(old.e.x,old.e.y);
  assert.equal(damage-(100-old.e.hp),2);
  assert.equal((100-e2.hp)-(100-old.e2.hp),2);
});

test('Minas III y Revestimiento III respetan límites; el booleano de un guardado antiguo cuenta como uno',()=>{
  const {c,p,e}=world({talents:family('enStunMine'),mine44:{enContact:true}});
  c.stun44(p,{k:'enContact'},e);assert.equal(e.stun,1);
  e.stun=0;c.stun44(p,{k:'enContact'},e);assert.equal(e.stun,0);
  for(let i=0;i<2;i++){e.stun=0;c.stun44(p,{k:'enProximity'},e);assert.equal(e.stun,1)}
  e.stun=0;c.stun44(p,{k:'enProximity'},e);assert.equal(e.stun,0);
  p.armor32={coat:3};
  assert.deepEqual([c.guard44(p),c.guard44(p),c.guard44(p),c.guard44(p)],[true,true,true,false]);
});

test('Forja III: bonificaciones al máximo, mejora gratuita y recuperación de FV',()=>{
  const {c,p}=world({learned:{enImprove:1},talents:[...family('enPerfect'),...family('enHot'),...family('enSteel')],forge45:1,hot45:3,fv:0});
  assert.equal(c.skillDef(p,'enImprove')[3],0);
  assert.equal(c.steel45(p),1);
  const before=[4,5].map(i=>c.effectiveAttr(p,i));
  c.selected='enImprove';assert.equal(c.valid(p,'enImprove',p.x,p.y),true);c.act(p.x,p.y);
  assert.equal(p.forge45,2);
  assert.equal(p.fv,1+Math.max(0,c.getStats(p).fv-c.getStats({...p,forge45:1}).fv));
  assert.equal(c.steel45(p),4);
  assert.deepEqual([4,5].map(i=>c.effectiveAttr(p,i)),before.map(x=>x+2));
  assert.equal(p.hot45,undefined);
});

test('las partidas anteriores conservan talentos y habilidades aprendidas por encima del nuevo umbral',()=>{
  const result=create(sheet());assert.equal(result.ok,true);
  const c=createCombatSession(),save=structuredClone(result.snapshot),p=save.party[0];
  p.level=2;p.attrs[2]=20;p.learned={turret:3,enMissile:2};p.talents=['enDrones','enDrones2'];
  assert.equal(c.validImport(structuredClone(save)),true);
  const loaded=c.initState(structuredClone(save)).party[0];
  assert.deepEqual(loaded.learned,p.learned);
  assert.deepEqual(loaded.talents,p.talents);
});

test('Munición alternativa III ahorra FV automáticamente y gasta un proyectil por tiro',()=>{
  const {c,p,e}=world({weapon:0,learned:{pulse:1,enIntense:1},talents:family('enAlt'),inventory:{stone:0,knife:2},fv:0});
  for(const k of ['pulse','pulse','enIntense','enIntense']){
    c.selected=k;
    assert.equal(c.valid(p,k,e.x,e.y),true,k);
    c.act(e.x,e.y);
  }
  assert.equal(p.inventory.knife,0);
  assert.equal(p.inventory.stone,0);
  assert.equal(p.fv,0);
  assert.deepEqual(p.altUsed33,{pulse:2,enIntense:2});
});

test('Autodestrucción III suma dos daños por enemigo y no explota dos veces',()=>{
  const run=n=>{
    const {c,p,e,e2}=world({talents:family('enDestruct',n)});
    const turret={owner:p.id,hp:1,n:1,x:1,y:1};
    c.explode38(turret);const health=[e.hp,e2.hp];
    c.explode38(turret);
    assert.deepEqual([e.hp,e2.hp],health);
    return health;
  };
  assert.deepEqual(run(3),run(2).map(hp=>hp-2));
});

test('Sabotaje III reserva tres críticos al romper armadura, y cobertura III tres avances dobles',()=>{
  const {c,p,e}=world({talents:[...family('enSabotage'),...family('enCover')]});
  Object.assign(e,{armor:3,armorDur:1,strip38:{owner:p.id,n:1,lock:0,sab:3}});
  c.strip38(e);assert.equal(e.armor,0);
  assert.equal(e.marks38[p.id],3);
  assert.deepEqual([c.claim38(p,e),c.claim38(p,e),c.claim38(p,e),c.claim38(p,e)],[true,true,true,false]);
  c.light44(p,e,1);
  assert.deepEqual([c.cover44(p,e),c.cover44(p,e),c.cover44(p,e),c.cover44(p,e)],[2,2,2,1]);
});

test('Resonancia III concede el extra exclusivamente por dos piezas del mismo encantador',()=>{
  const {c,p}=world({talents:family('enRes')});
  const before=c.effectiveAttr(p,3);
  p.weapon32={k:'enEdge',n:1,owner:p.id};
  assert.equal(c.effectiveAttr(p,3),before+1);
  p.armor32={k:'enLife',n:1,owner:'another'};
  assert.equal(c.effectiveAttr(p,3),before+1);
  p.armor32.owner=p.id;
  assert.equal(c.effectiveAttr(p,3),before+3);
});

test('Retroalimentación III mejora el proyectil adicional hacia otro objetivo',()=>{
  const run=n=>{
    const {c,p,e,e2}=world({weapon:3,learned:{pulse:1},talents:[...family('enRapid',2),...family('enFeedback',n)],rapid33:2});
    c.selected='pulse';assert.equal(c.valid(p,'pulse',e.x,e.y),true);c.act(e.x,e.y);
    return [100-e.hp,100-e2.hp];
  };
  const old=run(2),next=run(3);
  assert.equal(next[0],old[0]);
  assert.ok(next[1]>old[1]);
});

test('Cable III y Arrastre III conservan el rango II y limitan el daño adicional del arrastre',async()=>{
  const {createEnchanterGear}=await import('../../js/systems/enchanter-gear.mjs');
  const p={id:'p0',x:0,y:0},q={id:'p1'},e={id:'e0',hp:100};
  let rank=3,damage=0;
  const context={echoRank:()=>rank,bound38:()=>[p],enemy38:(_e,_t,n)=>n,hook38:()=>e,
    enemyTravel:()=>{},alive:()=>true,battleHit:(_p,_t,n)=>{damage=n;return n},log:()=>{}};
  const gear=createEnchanterGear(context);
  assert.equal(gear.applyHarpoonDamage(e,q,5,false),2);
  assert.equal(gear.applyHarpoonDamage(e,p,5,false),5);
  const path=Array.from({length:5},(_,i)=>({x:i+1,y:0}));
  gear.tow38(p,path);assert.equal(damage,13);
  rank=2;gear.tow38(p,path);assert.equal(damage,10);
  assert.equal(gear.applyHarpoonDamage(e,q,5,false),3);
});

test('Imbuir III penetra tres de protección solo en el primer ataque del turno',()=>{
  const run=n=>{
    const {c,p,e}=world({talents:family('enImbue',n),learned:{enEdge:1},attrs:[10,0,0,0,0,0,0,0,0,10]});
    p.weapon32={owner:p.id,k:'enFocus',n:1,imbue:n};e.armor=5;e.armorDur=100;
    const hit=()=>{const hp=e.hp;c.selected='hit';assert.equal(c.valid(p,'hit',e.x,e.y),true);c.act(e.x,e.y);return hp-e.hp};
    const first=hit(),second=hit();
    c.beginTurn(p);p.actions=5;
    return [first,second,hit()];
  };
  const old=run(2),next=run(3);
  assert.deepEqual(next,[old[0]+1,old[1],old[2]+1]);
});

test('Reserva III sigue recuperando un misil por cada umbral de salud, sin duplicar al recibir más daño',()=>{
  const {c,p}=world({talents:family('enReserve'),learned:{enMissile:1}});
  const hp=c.getStats(p).hp;p.hp=hp;p.saves=0;
  c.damage(p,Math.ceil(hp*.5),Infinity);
  assert.equal(p.reserve39,1);
  assert.equal(c.left39(p),3);
  c.damage(p,Math.max(1,p.hp-Math.floor(hp*.25)),Infinity);
  assert.equal(p.reserve39,2);
  assert.equal(c.left39(p),4);
  c.damage(p,1,Infinity);
  assert.equal(p.reserve39,2);
});

test('Los tres pulsos funcionan sin pistola y gastan una munición y sus costes originales',()=>{
  const {c,p,e}=world({weapon:0,learned:{pulse:1,enIntense:1,enCharged:1},inventory:{knife:2,shuriken:1,stone:0}});
  for(const [k,actions,fv,shuriken,knife] of [['pulse',7,9,0,2],['enIntense',6,7,0,1],['enCharged',4,4,0,0]]){
    c.selected=k;
    assert.equal(c.valid(p,k,e.x,e.y),true,k);
    c.act(e.x,e.y);
    assert.deepEqual([p.actions,p.fv,p.inventory.shuriken,p.inventory.knife],[actions,fv,shuriken,knife],k);
  }
  assert.equal(e.pulseDebt,1);
  c.selected='pulse';c.act(e.x,e.y);
  assert.deepEqual([p.actions,p.fv,p.inventory.stone],[3,3,0]);
});

test('Los pulsos aplican la prioridad de munición, su daño y su alcance; la pistola es una sinergia',()=>{
  const run=(inventory,weapon=0,combatPrefs={})=>{
    const {c,p,e}=world({weapon,learned:{pulse:1},inventory,combatPrefs});
    const def=c.skillDef(p,'pulse'),hp=e.hp;
    c.selected='pulse';assert.equal(c.valid(p,'pulse',e.x,e.y),true);c.act(e.x,e.y);
    return {range:def[2],damage:hp-e.hp,weaponDamage:c.skillPower(p,'pulse'),text:def[4],inventory:p.inventory};
  };
  const stone=run({stone:0}),knife=run({knife:1}),shuriken=run({knife:1,shuriken:1});
  assert.deepEqual([knife.range-stone.range,shuriken.range-stone.range],[1,2]);
  assert.deepEqual([knife.damage-stone.damage,shuriken.damage-stone.damage],[2,4]);
  assert.equal(shuriken.inventory.knife,1);
  assert.equal(shuriken.inventory.shuriken,0);
  const preferred=run({knife:1,shuriken:1},0,{ammo:['throwKnife']});
  assert.match(preferred.text,/Cuchillo/);
  assert.equal(preferred.damage,knife.damage);
  assert.equal(preferred.inventory.shuriken,1);
  const pistol=run({stone:0},3);
  assert.equal(pistol.range-stone.range,1);
  assert.equal((pistol.damage-pistol.weaponDamage)-(stone.damage-stone.weaponDamage),1);
});

test('Tiempo bala sin pistola permite seis pulsos con munición aunque se agote el aura',()=>{
  const {c,p,e}=world({weapon:0,learned:{pulse:1,enTime:1},talents:family('enAlt'),actions:3,fv:3,inventory:{knife:2,stone:0}});
  c.selected='enTime';assert.equal(c.valid(p,'enTime',p.x,p.y),true);c.act(p.x,p.y);
  assert.deepEqual([p.actions,p.fv,p.bullets37,p.auraSpent],[0,0,6,true]);
  for(let i=0;i<6;i++){
    c.selected='pulse';assert.equal(c.valid(p,'pulse',e.x,e.y),true,i);c.act(e.x,e.y);
  }
  assert.deepEqual([p.actions,p.fv,p.bullets37,p.inventory.knife,p.inventory.stone],[0,0,0,0,0]);
  assert.equal(p.altUsed33,undefined);
  assert.equal(c.valid(p,'pulse',e.x,e.y),false);
});

test('Disparo rápido gasta otro proyectil, sin volver a cobrar acción o FV',()=>{
  const {c,p,e,e2}=world({weapon:0,learned:{pulse:1,enIntense:1},talents:family('enRapid'),rapid33:2,inventory:{shuriken:1,knife:1,stone:0}});
  c.selected='pulse';c.act(e.x,e.y);
  assert.deepEqual([p.actions,p.fv,p.inventory.shuriken,p.inventory.knife,p.rapid33],[7,9,0,0,0]);
  assert.ok(e.hp<100&&e2.hp<100);
  assert.equal(p.altUsed33,undefined);
});
