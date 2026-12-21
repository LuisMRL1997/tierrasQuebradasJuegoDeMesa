import test from 'node:test';
import assert from 'node:assert/strict';
import {createBoardQueries,findReachable} from '../../js/systems/combat-geometry.mjs';
import {
  validateBase,validateEnemyRestrictions,validateRelicAction
} from '../../js/systems/combat-targeting.mjs';

function fixture() {
  const p={id:'p0',x:1,y:1,hp:8,actions:1,cls:'barbaro'};
  const e={id:'e0',x:2,y:1,hp:3,max:8};
  const other={id:'e1',x:3,y:1,hp:5,max:8};
  const ally={id:'p1',x:1,y:2,hp:8,cls:'aruspice'};
  const state={phase:'battle',party:[p,ally],enemies:[e,other],fam:[],walls:[{x:0,y:1}]};
  const board=createBoardQueries(()=>state);
  const api={...board,state,evBonus:()=>false,quickFree:()=>false,
    canUseSkill:()=>true,skillDef:(p,k)=>[k,k==='move'?'empty':k==='link'?'ally':'enemy',3,1],
    reachable:(p,max)=>findReachable({...board,havens31:()=>[]},p,max),
    separationLanding:()=>true,coneEnemies:()=>[e],rushCell:()=>true,
    comboReady:()=>true,comboFree:()=>true,getStats:()=>({move:3}),
    near62:(a,b,r)=>board.distance(a,b)<=r,normalThrow:k=>k==='throwStone',
    canUseBeggarCore:()=>true,effectSystem:{hasPendingHourglassMove:()=>true}};
  return {p,e,other,ally,state,api};
}

test('la validación base comprueba fase, acciones, permiso, rango y tipo de objetivo', () => {
  const {p,state,api}=fixture();
  assert.equal(validateBase(api,p,'hit',2,1),true);
  assert.equal(validateBase(api,p,'hit',1,2),false);
  assert.equal(validateBase(api,p,'hit',9,9),false);
  p.actions=0;
  assert.equal(validateBase(api,p,'hit',2,1),false);
  api.evBonus=()=>true;
  assert.equal(validateBase(api,p,'hit',2,1),true);
  state.phase='camp';
  assert.equal(validateBase(api,p,'hit',2,1),false);
  state.phase='battle';
  api.canUseSkill=()=>false;
  assert.equal(validateBase(api,p,'hit',2,1),false);
});

test('movimiento, ejecución y vínculo respetan los requisitos históricos', () => {
  const {p,e,ally,api}=fixture();
  assert.equal(validateBase(api,p,'move',0,1),false);
  assert.equal(validateBase(api,p,'move',0,0),true);
  p.root=true;
  assert.equal(validateBase(api,p,'move',0,0),false);
  assert.equal(validateBase(api,p,'baExecute',2,1),true);
  e.hp=4;
  assert.equal(validateBase(api,p,'baExecute',2,1),false);
  assert.equal(validateBase(api,p,'link',1,1),false);
  assert.equal(validateBase(api,p,'link',1,2),true);
  ally.cls='mistico';
  assert.equal(validateBase(api,p,'link',1,2),false);
});

test('las restricciones enemigas bloquean acciones antes de validar el objetivo', () => {
  const {p,api}=fixture();
  const calls=[];
  const base=(...args)=>{calls.push(args);return true};
  p.stunned62=true;
  assert.equal(validateEnemyRestrictions(api,base,p,'hit',2,1),false);
  delete p.stunned62;
  p.disarm62=true;
  assert.equal(validateEnemyRestrictions(api,base,p,'throwStone',2,1),false);
  delete p.disarm62;
  p.mute62=true;
  assert.equal(validateEnemyRestrictions(api,base,p,'laser',2,1),false);
  assert.equal(validateEnemyRestrictions(api,base,p,'rest',1,1),true);
  delete p.mute62;
  p.prison62=true;
  assert.equal(validateEnemyRestrictions(api,base,p,'move',0,0),false);
  delete p.prison62;
  p.lock62='e0';
  assert.equal(validateEnemyRestrictions(api,base,p,'move',0,0),false);
  assert.deepEqual(calls,[[p,'rest',1,1]]);
});

test('provocación exige el objetivo solo cuando la acción puede alcanzarlo', () => {
  const {p,e,other,api}=fixture();
  p.taunt62=e.id;
  const calls=[];
  const base=(p,k,x,y,extra)=>{calls.push([x,y,extra]);return x===2};
  assert.equal(validateEnemyRestrictions(api,base,p,'hit',other.x,other.y,'arg'),false);
  assert.deepEqual(calls,[[2,1,'arg']]);
  assert.equal(validateEnemyRestrictions(api,(p,k,x)=>x===3,p,'hit',3,1),true);
  e.hp=0;
  assert.equal(validateEnemyRestrictions(api,()=>true,p,'hit',3,1),true);
});

test('la reserva del reloj de arena restaura las acciones incluso si la consulta falla', () => {
  const {p,api}=fixture();
  p.actions=0;
  const before=structuredClone(p);
  assert.equal(validateRelicAction(api,q=>q.actions===1,p,'move',0,0),true);
  assert.deepEqual(p,before);
  assert.throws(()=>validateRelicAction(api,()=>{throw Error('consulta')},p,'move',0,0),/consulta/);
  assert.deepEqual(p,before);
  assert.equal(validateRelicAction(api,()=>false,p,'relicDrain',2,1),true);
  assert.equal(validateRelicAction(api,()=>true,p,'relicDrain',0,0),false);
});
