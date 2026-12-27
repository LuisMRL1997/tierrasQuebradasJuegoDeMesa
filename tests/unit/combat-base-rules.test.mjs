import test from 'node:test';
import assert from 'node:assert/strict';
import {extraActionBonus,payExtraAction} from '../../js/systems/combat-action-cost.mjs';
import {canUseBaseSkill} from '../../js/systems/combat-targeting.mjs';
import {resolveWoundTick} from '../../js/systems/combat-periodic.mjs';
import {travelEnemy} from '../../js/systems/combat-geometry.mjs';
import {automaticAllies} from '../../js/systems/combat-turns.mjs';

test('la reserva física tiene prioridad y la acción ordinaria se gasta después',()=>{
  const p={actions:2,physical59:1};
  const context={free44:()=>false,free37:()=>false,physicalFor:p=>p.physical59,
    spendPhysical:p=>p.physical59>0&&!!p.physical59--,ossFree31:()=>false,freeShout:()=>false,
    freeEchoRest:()=>false,evRank:()=>0};
  context.evBonus=(...args)=>extraActionBonus(context,...args);
  assert.equal(context.evBonus(p,'hit'),1);
  payExtraAction(context,p,'hit');
  assert.equal(p.actions,2);
  assert.equal(p.physical59,0);
  payExtraAction(context,p,'hit');
  assert.equal(p.actions,1);
});

test('la validación base preserva formas, definitivas y exclusividad de Herbal',()=>{
  const p={id:'p0',level:5,hp:3,wolf:true};
  const context={isUlt:k=>k==='ultimate',BA25:['ultimate'],EN37:[],rank:()=>1,
    activeHerbal:()=>false,state:{fam:[]},alive:p=>p.hp>0};
  assert.equal(canUseBaseSkill(context,p,'scratch'),true);
  assert.equal(canUseBaseSkill(context,p,'bloodPrice'),false);
  assert.equal(canUseBaseSkill(context,p,'ultimate'),false);
  delete p.wolf;
  assert.equal(canUseBaseSkill(context,p,'herbal'),true);
  context.state.fam.push({herbal:true,owner:p.id,hp:1});
  assert.equal(canUseBaseSkill(context,p,'herbal'),false);
});

test('la hemorragia restaura todas las marcas aun si el daño falla',()=>{
  const mark={}, context={echoRealTarget:mark,normContext:mark,echoAttacker:mark,wildPeriodic:false,
    alive:()=>true,log:()=>assert.fail('no debe registrar daño fallido')};
  const enemy={name:'E'};
  context.damage=()=>{
    assert.equal(context.echoRealTarget,enemy);
    assert.equal(context.normContext,null);
    assert.equal(context.echoAttacker,null);
    assert.equal(context.wildPeriodic,true);
    throw Error('fallo');
  };
  assert.throws(()=>resolveWoundTick(context,enemy,2,'Hemorragia'),/fallo/);
  assert.deepEqual([context.echoRealTarget,context.normContext,context.echoAttacker,context.wildPeriodic],[mark,mark,mark,false]);
});

test('una mina letal corta el recorrido antes de aplicar la hemorragia',()=>{
  const enemy={id:'e0',x:0,y:0,hp:2,bleedTurns:1};
  const calls=[];
  const context={bound38:()=>[],distance:()=>2,state:{mines32:[{}]},
    route32:()=>[{x:1,y:0},{x:2,y:0}],trigger32:e=>{calls.push(e.x);e.hp=0},
    alive:e=>e.hp>0,woundTick:()=>assert.fail('no hay hemorragia tras muerte')};
  travelEnemy(context,enemy,{x:2,y:0});
  assert.equal(enemy.x,1);
  assert.deepEqual(calls,[1]);
});

test('los familiares automáticos actúan tras las auras y omiten los manuales',()=>{
  const calls=[], enemy={id:'e0',name:'E',x:3,y:0,hp:5};
  const f={name:'F',x:0,y:0,dmg:2,hp:1};
  automaticAllies({state:{fam:[{manual:true,hp:1},f],enemies:[enemy]},
    syncPartyAura:()=>calls.push('aura'),fireTurrets32:()=>calls.push('turret'),
    alive:p=>p.hp>0,onActor:p=>calls.push(p.name),distance:(a,b)=>Math.abs(a.x-b.x),
    reachable:()=>[{x:1,y:0}],damage:(e,n)=>{e.hp-=n;return n},log:s=>calls.push(s)});
  assert.equal(f.x,1);
  assert.equal(enemy.hp,3);
  assert.deepEqual(calls,['aura','turret','F','F inflige 2 a E.']);
});
