import test from 'node:test';
import assert from 'node:assert/strict';
import {executeAdvancedBase,resolveBase,resolveRelicAction} from '../../js/systems/combat-action-resolution.mjs';

function fixture(selected='move') {
  const p={id:'p0',name:'Ada',cls:'barbaro',x:0,y:0,hp:10,actions:2,bleed61:true};
  const enemy={id:'e0',x:2,y:2,hp:8};
  const calls=[];
  const mark=(name,result)=>(...args)=>{calls.push([name,...args]);return result};
  const api={selected,current:()=>p,valid:mark('valid',true),hook38:()=>false,
    at:()=>enemy,getStats:()=>({directBase:3}),
    spend:(p,k)=>{p.actions--;p.casting=k;calls.push(['spend',k])},
    alive:p=>p.hp>0,failedSummon:mark('failedSummon',false),
    reachable:()=>[{x:2,y:2,d:4}],skillDef:()=>['Mover','empty',4,0],
    distance:()=>2,spectralMove:mark('spectral'),bleed61:mark('bleed'),
    mine62:mark('mine'),log:mark('log'),boilingBlood:mark('blood'),
    applyRadiantBurn:mark('burn'),applyChaos:mark('chaos'),
    check:mark('check',false),endTurn:mark('end'),save:mark('save'),render:mark('render'),
    advancedAct:mark('advanced'),radiantAct:mark('radiant'),contactBasic:()=>true,
    contactSkill:()=>false,relicAttackContext:null
  };
  return {p,enemy,calls,api,names:()=>calls.map(([name])=>name)};
}

test('un objetivo rechazado no gasta recursos, ni ejecuta ni guarda', () => {
  const f=fixture();
  f.api.valid=()=>false;
  const before=structuredClone(f.p);
  resolveBase(f.api,1,1);
  assert.deepEqual(f.p,before);
  assert.deepEqual(f.calls,[]);
  assert.equal(f.api.selected,'move');
});

test('mover respeta el orden de gasto, movimiento, efectos, verificación y guardado', () => {
  const f=fixture();
  resolveBase(f.api,2,2);
  assert.deepEqual([f.p.x,f.p.y],[2,2]);
  assert.equal(f.p.actions,1);
  assert.equal(f.p.casting,null);
  assert.equal(f.calls.find(([k])=>k==='bleed')[2],4);
  assert.deepEqual(f.names(),['valid','spend','spectral','bleed','mine','log',
    'blood','burn','chaos','check','save','render']);
});

test('una invocación fallida conserva sus costes y efectos posteriores sin despachar la habilidad', () => {
  const f=fixture('familiar_fire');
  f.p.cls='conjurador';
  f.api.failedSummon=()=>true;
  resolveBase(f.api,2,2);
  assert.equal(f.p.actions,1);
  assert.deepEqual(f.names(),['valid','spend','blood','burn','chaos','check','save','render']);
});

test('las acciones que terminan turno delegan la persistencia a ese ciclo', () => {
  const f=fixture('bird');
  resolveBase(f.api,2,2);
  assert.equal(f.api.selected,'move');
  assert.deepEqual(f.names(),['valid','spend','radiant','blood','burn','chaos','check','end']);
});

test('el contexto de ataque de reliquias se restaura tras una excepción', () => {
  const f=fixture('hit');
  const previous={old:true};
  f.api.relicAttackContext=previous;
  assert.throws(()=>resolveRelicAction(f.api,()=>{
    assert.deepEqual(f.api.relicAttackContext,{p:f.p,attackKey:'hit',melee:true});
    throw Error('fallo');
  },2,2),/fallo/);
  assert.equal(f.api.relicAttackContext,previous);
});

test('la operación avanzada base conserva el drenaje, la curación y la recuperación de FV',()=>{
  const p={name:'Ada',hp:4,fv:1,castBonus:0};
  const target={name:'Rival',hp:8};
  const calls=[];
  executeAdvancedBase({state:{},alive:unit=>unit.hp>0,distance:()=>1,
    restore:(unit,amount)=>{unit.hp+=amount;calls.push(['restore',unit,amount])},
    presenceHit:(attacker,enemy,amount)=>{enemy.hp-=amount;calls.push(['hit',amount])},
    weaponPower:()=>2,skill58:()=>1,star58:()=>{},hurt:()=>{},damage:()=>{},rank:()=>0,
    cast32:()=>{},echoSource:()=>null,log:message=>calls.push(['log',message])},
  p,'drain',target,0,0,{unarmed:3,hp:10,fv:5});
  assert.equal(target.hp,1);
  assert.equal(p.hp,11);
  assert.equal(p.fv,2);
  assert.deepEqual(calls.map(([name,detail,amount])=>name==='restore'?[name,detail.hp,amount]:[name,detail]),[
    ['hit',7],['restore',11,7],['log','Ada absorbe energía de Rival.']
  ]);
});
