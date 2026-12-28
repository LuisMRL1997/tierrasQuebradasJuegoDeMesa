import test from 'node:test';
import assert from 'node:assert/strict';
import {createGameApi} from '../../js/systems/game-session-api.mjs';

function fixture() {
  const calls = [];
  const hero = {id:'p0', hp:10};
  const context = {
    state:null, mode:'setup', selected:'move', creating:false,
    startApp:services=>calls.push(['mount',services]),
    render:()=>calls.push(['render']),
    save:()=>{calls.push(['save']);return true},
    current:()=>hero,
    alive:p=>p?.hp>0,
    skillDef:(p,key)=>key==='move'||key==='hit',
    canUseSkill:(p,key)=>key==='move',
    selectBattleAction:key=>{context.selected=key;calls.push(['select',key])},
    valid:(p,key,x,y)=>{calls.push(['valid',p,key,x,y]);return x===2&&y===3},
    act:(x,y)=>calls.push(['act',x,y]),
    endTurn:()=>calls.push(['endTurn'])
  };
  return {context,calls,hero,api:createGameApi(context)};
}

test('la API mantiene su contrato público congelado y la función de montaje',()=>{
  const {api,context,calls}=fixture();
  assert.ok(Object.isFrozen(api));
  assert.deepEqual(Object.keys(api),[
    'mount','snapshot','status','refresh','save','selectAction','canTarget','act','endTurn'
  ]);
  assert.equal(api.mount,context.startApp);
  api.mount('services');
  api.refresh();
  assert.deepEqual(calls,[['mount','services'],['render']]);
});

test('sin combate no ejecuta acciones, ni siquiera si la pantalla no coincide con la partida',()=>{
  const {api,context,calls}=fixture();
  for(const [state,mode] of [[null,'setup'],[{phase:'camp'},'battle'],[{phase:'battle'},'rules']]){
    context.state=state;
    context.mode=mode;
    assert.equal(api.selectAction('move'),false);
    assert.equal(api.canTarget(2,3),false);
    assert.equal(api.act(2,3),undefined);
    assert.equal(api.endTurn(),undefined);
  }
  assert.deepEqual(calls,[]);
});

test('las consultas y acciones leen la sesión y la selección vigentes',()=>{
  const {api,context,calls,hero}=fixture();
  context.state={phase:'battle',party:[hero]};
  context.mode='battle';
  context.selected='hit';
  assert.equal(api.selectAction('hit'),false);
  assert.equal(api.selectAction(null),false);
  assert.equal(api.selectAction('move'),true);
  assert.equal(api.canTarget(-1,3),false);
  assert.equal(api.canTarget(10,3),false);
  assert.equal(api.canTarget(2.5,3),false);
  assert.equal(api.canTarget(2,3),true);
  api.act(2,3);
  api.endTurn();
  assert.deepEqual(calls,[['select','move'],['valid',hero,'move',2,3],['act',2,3],['endTurn']]);
});

test('guardar y consultar el estado no comparten la instantánea mutable',()=>{
  const {api,context,calls}=fixture();
  assert.equal(api.snapshot(),null);
  assert.equal(api.save(),false);
  context.state={phase:'camp',party:[{hp:10}]};
  context.creating=true;
  const snapshot=api.snapshot();
  snapshot.party[0].hp=0;
  assert.equal(api.snapshot().party[0].hp,10);
  assert.deepEqual(api.status(),{mode:'setup',selected:'move',creating:true});
  assert.equal(api.save(),true);
  assert.deepEqual(calls,[['save']]);
});
