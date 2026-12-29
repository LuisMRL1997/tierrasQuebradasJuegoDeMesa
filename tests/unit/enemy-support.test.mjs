import test from 'node:test';
import assert from 'node:assert/strict';
import {createEnemyUnits} from '../../js/systems/enemy-units.mjs';
import {createEnemyStrikes} from '../../js/systems/enemy-strikes.mjs';
import {createEnemyTurnEffects} from '../../js/systems/enemy-turn-effects.mjs';

function fixture(overrides={}) {
  const calls=[];
  const state={party:[],fam:[],enemies:[],timeline51:[]};
  const context={
    state,alive:p=>Boolean(p&&p.hp>0),distance:(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y)),
    free:()=>true,hidden29:()=>false,immune31:()=>false,evAnchor:()=>false,
    log:message=>calls.push(['log',message]),trait62:(e,name)=>e.ai62?.talent===name?e.ai62.rank:0,
    pick52:items=>items[0],guard44:()=>false,earnIra:p=>calls.push(['ira',p.id]),reactiveIra:p=>calls.push(['reactiveIra',p.id]),
    combatRank:()=>0,secondWind:()=>{},evPreserve:()=>{},earthLastStand:()=>{},
    enforceHerbalLinks:()=>calls.push(['herbal']),calmValue:()=>0,enemyAirWeak:()=>0,fearCut:()=>0,
    interceptAttack:t=>[t,0],territoryIntercept:t=>t,preparedCounter:()=>calls.push(['counter']),
    normEnemyDamage:(e,t,n)=>{calls.push(['damage',n]);t.hp-=n;return n},
    earthRetaliate:()=>calls.push(['earth']),wildSpinesAttack:()=>calls.push(['spines']),
    evOffense:()=>calls.push(['offense']),name61:k=>k,
    damage:(t,n)=>{calls.push(['raw',n]);t.hp-=n;return n},
    recover61:(t,n)=>{if(t)t.hp=Math.min(t.max,t.hp+n)},
    restore:(t,n)=>{const actual=Math.min(t.max-t.hp,n);t.hp+=actual;return actual},
    venom63:(t,e)=>calls.push(['venom',e.id]),burn63:t=>calls.push(['burn',t.id]),
    reachable:a=>[{x:a.x+1,y:a.y}],bleed61:a=>calls.push(['bleed',a.id]),
    ...overrides
  };
  Object.assign(context,createEnemyUnits(context),createEnemyStrikes(context),createEnemyTurnEffects(context));
  return {context,state,calls};
}

test('la selección de unidades distingue combatientes, familiares y objetivos ocultos',()=>{
  const {context,state}=fixture({hidden29:(e,p)=>p.id==='hidden',immune31:p=>p.id==='immune'});
  const e={id:'e0',hp:5};
  state.enemies=[e,{hp:2,plant61:'e0'},{hp:2,stationary62:'e0'},{hp:0}];
  state.party=[{id:'p0',hp:3},{id:'hidden',hp:4},{id:'immune',hp:4},{hp:4,burrow:true}];
  state.fam=[{id:'f0',hp:2},{id:'f1',hp:0}];
  assert.deepEqual(context.foes62(),[e]);
  assert.deepEqual(context.party62(e).map(p=>p.id),['p0','f0']);
});

test('la invocación usa la primera casilla libre y coloca cabezas y demonios detrás del propietario',()=>{
  const {context,state}=fixture({free:(x,y)=>x===4&&y===4});
  const owner={id:'e0',name:'Zahorí',hp:10,x:5,y:5,agility:7,ai62:{talent:'Legión',rank:3}};
  state.enemies=[owner];state.timeline51=[{id:'e0',ag:7},{id:'p0',ag:3}];
  assert.equal(context.spawn63(owner,'demon'),true);
  const demon=state.enemies[1];
  assert.deepEqual([demon.x,demon.y,demon.hp,demon.dmg,demon.agility],[4,4,5,2,7]);
  assert.equal(context.spawn63(owner,'head'),true);
  assert.equal(context.spawn63(owner,'bug'),true);
  assert.deepEqual(state.timeline51.map(t=>t.id),['e0','eMinion1','eMinion2','p0']);
  assert.deepEqual(context.child63(owner,'head').map(t=>t.range),[3]);
  assert.equal(context.owner63(demon),owner);
  owner.hp=0;
  assert.equal(context.owner63(demon),undefined);
});

test('sin espacio o al alcanzar el límite no se genera una invocación',()=>{
  const {context,state}=fixture({free:()=>false});
  const e={id:'e0',x:3,y:3};
  assert.equal(context.spawn63(e,'bug'),false);
  context.free=()=>true;
  state.enemies=Array.from({length:80},()=>({}));
  assert.equal(context.spawn63(e,'head'),false);
  assert.equal(state.enemies.length,80);
});

test('Guardián pétreo protege tanto al dueño como al familiar mientras vive',()=>{
  const {context,state}=fixture();
  const e={id:'e0',hp:6,ai62:{talent:'Guardián pétreo',rank:2}};
  const f={id:'e1',hp:3,pet57:'centinela',owner57:'e0'};
  state.enemies=[e,f];
  assert.equal(context.guard63(e),2);
  assert.equal(context.guard63(f),2);
  f.hp=0;
  assert.equal(context.guard63(e),0);
});

test('los críticos preservan el contador y no avanzan sin daño o al estar inhibidos',()=>{
  const {context}=fixture();
  const e={name:'Enemigo',critEvery44:2,critBonus52:3,precise62:true};
  assert.equal(context.critical52(e,4),4);
  e.inhibit44=true;
  assert.equal(context.critical52(e,4),4);
  assert.equal(e.progress44,1);
  delete e.inhibit44;
  assert.equal(context.critical52(e,0),0);
  assert.equal(context.critical52(e,4),9);
  assert.equal(e.progress44,0);
});

test('el agotamiento de Aura enemiga es persistente durante el encuentro',()=>{
  const {context,state}=fixture();
  const e={enemyClass:'barbaro',master57:true,hp:3,fv:2,level:7};
  state.enemies=[e];
  assert.equal(context.aura57(),3);
  e.fv=0;assert.equal(context.aura57(),0);
  e.fv=5;assert.equal(context.aura57(),0);
  assert.equal(e.spent57,true);
});

test('el impacto preserva la atribución de reliquias y el escudo incluso ante excepción',()=>{
  const {context}=fixture();
  const e={name:'Enemigo',hp:5,cunning:0,dmg:2};
  const t={name:'Héroe',hp:20,evShield:{owner:'new'}};
  const previous={id:'previous'};
  context.relicAttacker=previous;context.evAttackShieldOwner='old';
  context.normEnemyDamage=()=>{
    assert.equal(context.relicAttacker,e);
    assert.equal(context.evAttackShieldOwner,'new');
    throw Error('fallo');
  };
  assert.throws(()=>context.hit62(e,t,2,true),/fallo/);
  assert.equal(context.evAttackShieldOwner,'old');
  assert.equal(context.relicAttacker,previous);
  context.normEnemyDamage=()=>{throw Error('radiancia')};
  assert.throws(()=>context.impact61(e,t,'scratch',3,true),/radiancia/);
  assert.equal(context.evAttackShieldOwner,null);
});

test('un contraataque preparado evita la resolución normal del impacto',()=>{
  const {context,calls}=fixture();
  const e={hp:5},t={hp:6,baReady:true};
  assert.equal(context.hit62(e,t,4),0);
  assert.deepEqual(calls,[['counter']]);
  assert.equal(t.hp,6);
});

test('los efectos posteriores al golpe conservan sangrado, desgaste y detonaciones',()=>{
  const {context,calls}=fixture();
  const e={id:'e0',hp:5,x:1,y:1,edge62:true,blunt62:true,archetype:'hostigador',
    ai62:{skills:['acEmbed'],talent:'Proyectiles de cristal',rank:2}};
  const t={id:'p0',hp:20,x:2,y:1,armor:2,armorDur:1,crystal62:2};
  context.after62(e,t,1);
  assert.deepEqual([t.bleed61,t.armor,t.armorDur,t.embedded62,t.crystal62,t.hp],[2,0,0,1,0,11]);
  assert.equal(t.armorBroken,true);
  assert.ok(calls.some(c=>c[0]==='raw'&&c[1]===9));
});

test('Lluvia de estrellas tira una vez por misil y deteriora la armadura una vez por objetivo',()=>{
  const {context,state}=fixture();
  const e={name:'Arcanista',level:4};
  const p={id:'p0',name:'Uno',hp:20,armor:2,armorDur:3};
  state.party=[p];
  let picks=0;
  context.pick52=items=>{picks++;return items[0]};
  context.stars57(e);
  assert.deepEqual([p.hp,p.armorDur,picks],[16,2,4]);
  context.immune31=()=>true;
  context.stars57(e);
  assert.equal(picks,4);
});

test('Imbuir conserva mejora, reparación y ausencia de tiradas cuando no hay ranuras',()=>{
  const {context,state}=fixture();
  const e={name:'Encantador',level:7,hp:10,stats52:true,armor:1,armorDur:4,durCap57:4};
  state.enemies=[e];let picks=0;
  context.pick52=items=>{picks++;return items[0]};
  context.enchant57(e);context.enchant57(e);
  assert.deepEqual([e.weapon57,e.coat57,e.armor,e.armorDur],[4,2,3,6]);
  e.armorDur=3;e.armor=0;
  context.enchant57(e);
  assert.deepEqual([e.armor,e.armorDur,picks],[3,5,2]);
});

test('Deformidad y los dispositivos conservan su mantenimiento de turno',()=>{
  const {context,state}=fixture();
  const e={id:'e0',hp:9,max:9,dmg:4,enemyClass:'conjurador',archetype:'auxiliar',fv:1,mutate63:1,rock63:1};
  const d1={owner57:'e0',kind63:'demon',hp:2},d2={owner57:'e0',kind63:'demon',hp:2};
  state.enemies=[e,d1,d2];
  context.start63(e);
  assert.deepEqual([e.hp,e.max,e.dmg,d1.hp,d2.hp],[7,7,2,2,0]);
  assert.equal(e.rock63,undefined);
  const p={id:'p0',hp:10,x:2,y:1};state.party=[p];
  const station={id:'e1',hp:5,x:1,y:1,stationary62:'e0',device62:{ammo:1,power:3}};
  context.device62(station);
  assert.equal(p.hp,7);
  assert.equal(station.hp,0);
  assert.equal(station.device62,undefined);
});

test('las minas se eliminan antes de resolver el daño y el desplazamiento aplica hemorragia',()=>{
  const {context,state,calls}=fixture();
  const p={id:'p0',hp:10,x:1,y:1},e={id:'e0',hp:5,x:3,y:1,
    ai62:{mine:{x:2,y:1,trigger:0,radius:1,power:2}}};
  state.party=[p];state.enemies=[e];
  context.hit62=(owner,target,n)=>{
    assert.equal(owner.ai62.mine,undefined);
    target.hp-=n;
  };
  context.step62(p,e,false,1);
  assert.deepEqual([p.x,p.y,p.hp],[2,1,8]);
  assert.deepEqual(calls,[['bleed','p0']]);
});
