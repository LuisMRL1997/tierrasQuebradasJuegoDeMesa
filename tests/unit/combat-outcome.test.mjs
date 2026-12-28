import test from 'node:test';
import assert from 'node:assert/strict';
import {createCombatOutcome} from '../../js/systems/combat-outcome.mjs';
import {createBaryonDistortion} from '../../js/systems/baryon-distortion.mjs';
import {createBaryonWild} from '../../js/systems/baryon-wild.mjs';
import {createBaryonTempest} from '../../js/systems/baryon-tempest.mjs';
import {createEtherTechniques} from '../../js/systems/ether-techniques.mjs';
import {createEchoTurns} from '../../js/systems/echo-turns.mjs';

const alive = p => Boolean(p && p.hp > 0);
const before = ['aura','echo','ether','tempest','distortion','wild','herbal'];
function fixture(overrides={}) {
  const calls=[];
  const state={phase:'battle',stage:0,encounterId:3,gold:10,
    party:[{id:'p0',hp:5,level:2,coins:2},{id:'p1',hp:0,level:2,coins:1}],
    enemies:[{id:'e0',hp:0}],fam:[]};
  const context={state};
  const deps={
    MAPS:[{reward:25},{reward:41}],alive,log:message=>calls.push(['log',message]),
    spawn63:(owner,kind)=>calls.push(['spawn',owner.id,kind]),
    enforceHerbalLinks:()=>calls.push('herbal'),
    advancePartyLevel:party=>{calls.push('level');for(const p of party)p.level++},
    syncPartyAura:()=>calls.push('aura'),
    reconcileEcho:()=>calls.push('echo'),
    clearEchoAfterResult:()=>calls.push('echo-post'),
    cleanupEther:()=>calls.push('ether'),
    cleanupTempest:()=>calls.push('tempest'),
    cleanupDistortion:()=>calls.push('distortion'),
    restoreDistortionAfterResult:done=>calls.push(['distortion-post',done]),
    cleanupWild:()=>calls.push('wild'),
    awardCombatReward:id=>calls.push(['reward',id]),
    equippedRelicDefs:p=>p.coins,
    relicGoldBonusCount:count=>count,
    emitRelicEvent:(name,payload)=>calls.push([name,payload.p.id,payload.victory]),
    updateTraitChoices:()=>calls.push('traits'),
    save:()=>{calls.push('save');return true},
    ...overrides
  };
  return {state,context,calls,system:createCombatOutcome(context,deps)};
}

test('la victoria conserva el orden de limpieza, subida, botín, evento y guardado',()=>{
  const {system,state,calls}=fixture();
  assert.equal(system.check(),true);
  assert.equal(state.phase,'victory');
  assert.deepEqual(state.resolvedEncounters,[3]);
  assert.equal(state.gold,42);
  assert.deepEqual(state.party.map(p=>p.level),[3,3]);
  assert.deepEqual(calls,[
    ...before,'level',['log','Encuentro superado. El grupo sube de nivel y recibe 25 monedas.'],
    ['distortion-post',true],'echo-post',['reward',3],
    ['log','Moneda del Mercenario: +7 monedas.'],['combat_end','p0',true],'traits','save'
  ]);
});

test('la victoria del último mapa completa la campaña',()=>{
  const {system,state}=fixture();
  state.stage=1;
  assert.equal(system.check(),true);
  assert.equal(state.phase,'won');
  assert.equal(state.gold,63);
});

test('la derrota tiene prioridad si ambos bandos han caído',()=>{
  const {system,state,calls}=fixture();
  state.party[0].hp=0;
  assert.equal(system.check(),true);
  assert.equal(state.phase,'lost');
  assert.equal(state.gold,10);
  assert.deepEqual(state.party.map(p=>p.level),[2,2]);
  assert.deepEqual(calls,[...before,['log','El grupo ha caído.'],['distortion-post',true],'echo-post','save']);
});

test('un encuentro activo limpia estados pero no concede ni guarda resultados',()=>{
  const {system,state,calls}=fixture();
  state.enemies[0].hp=1;
  assert.equal(system.check(),false);
  assert.equal(state.phase,'battle');
  assert.deepEqual(state.resolvedEncounters,[]);
  assert.deepEqual(calls,[...before,['distortion-post',false],'echo-post']);
});

test('las tres marcas de práctica omiten botín y evento, pero mantienen nivel y rasgos',()=>{
  for(const key of ['practice','isPractice','training']){
    const {system,state,calls}=fixture();
    state[key]=true;
    assert.equal(system.check(),true);
    assert.deepEqual(state.party.map(p=>p.level),[3,3]);
    assert.equal(state.gold,35);
    assert.ok(calls.includes('traits'));
    assert.equal(calls.at(-1),'save');
    assert.ok(!calls.some(c=>Array.isArray(c)&&['reward','combat_end'].includes(c[0])));
  }
});

test('la resolución repetida no limpia, concede ni guarda de nuevo',()=>{
  const {system,state,calls}=fixture();
  system.check();
  const snapshot=structuredClone(state);
  calls.length=0;
  assert.equal(system.check(),true);
  state.phase='battle';
  assert.equal(system.check(),true);
  state.phase='victory';
  assert.deepEqual(state,snapshot);
  assert.deepEqual(calls,[]);
});

test('sin partida y fuera de batalla respeta los retornos históricos',()=>{
  const {system,context,calls}=fixture();
  for(const phase of ['victory','won','lost','camp','setup']){
    context.state={phase};
    assert.equal(system.check(),['victory','won','lost'].includes(phase));
  }
  context.state=null;
  assert.equal(system.check(),false);
  assert.deepEqual(calls,[]);
});

test('el identificador heredado es 1 y las consultas usan la nueva partida',()=>{
  const {context,state,system}=fixture();
  context.state=structuredClone(state);
  delete context.state.encounterId;
  assert.equal(system.check(),true);
  assert.deepEqual(context.state.resolvedEncounters,[1]);
  assert.equal(state.phase,'battle');
  assert.equal(state.resolvedEncounters,undefined);
});

test('los parásitos se resuelven antes de retirar unidades huérfanas',()=>{
  const {system,state,calls}=fixture();
  state.party[1].parasite63={id:'e1'};
  state.enemies.push(
    {id:'e1',hp:2,stationary62:'e0'},
    {id:'e2',hp:2,plant61:'e1'},
    {id:'e3',hp:2,spines61:'e1',owner57:'e2',name:'Familiar'},
    {id:'e4',hp:2,spines61:'e4'}
  );
  system.releaseOrphanedUnits();
  assert.deepEqual(calls,[['spawn','e1','bug'],['log','Familiar desaparece al caer su zahorí.']]);
  assert.deepEqual(state.enemies.map(e=>e.hp),[0,0,0,0,2]);
  assert.equal(state.party[1].parasite63,undefined);
  assert.equal(state.enemies[3].spines61,undefined);
  assert.equal(state.enemies[4].spines61,'e4');
  system.releaseOrphanedUnits();
  assert.equal(calls.length,2);
});

test('las limpiezas de Éter, Tempestad y Salvaje respetan sus invocaciones',()=>{
  const dead={id:'p0',hp:0};
  const context={alive,state:{phase:'battle',party:[dead],enemies:[{id:'e0',hp:0}],fam:[
    {owner:'p0',hp:2,evWall:true},{owner:'p0',hp:2,evSkeleton:true},
    {owner:'p0',hp:2,manual:true},{owner:'p0',hp:2,manual:true,herbal:true},
    {owner:'p0',hp:2,spider:true},{owner:'p0',hp:2}
  ]}};
  createEtherTechniques(context).cleanupEther();
  createBaryonTempest(context).cleanupTempest();
  createBaryonWild(context).cleanupWild();
  assert.deepEqual(context.state.fam.map(f=>f.hp),[0,0,0,2,0,2]);
  assert.equal(context.state.enemies[0].wildDeathDone,true);
});

test('Deformidad restaura al aliado transformado antes de declarar victoria',()=>{
  const ally={id:'p1',hp:0,distHostile:'e0',name:'Luz'};
  const foe={id:'e0',hp:4,distFormer:'p1',x:3,y:7};
  const context={state:{phase:'battle',party:[{id:'p0',hp:5},ally],enemies:[foe],fam:[]},
    alive,log(){},getStats:()=>({hp:3})};
  const rules=createBaryonDistortion(context);
  rules.cleanupDistortion();
  assert.equal(ally.hp,3);
  assert.deepEqual([ally.x,ally.y],[3,7]);
  assert.equal(ally.distHostile,undefined);
  assert.equal(foe.hp,0);
  assert.equal(foe.distConverted,true);
  rules.restoreDistortionAfterResult(true);
  assert.equal(ally.hp,3);
});

test('Eco reconcilia préstamo, Resonancia y vínculos antes del resultado',()=>{
  const calls=[];
  const context={state:{phase:'battle',party:[{id:'p0'}]},
    ecoRestore:()=>calls.push('restore'),resolveResonance:()=>calls.push('resonance'),
    checkLinks:()=>calls.push('links'),ecoClear:p=>calls.push(p.id)};
  const rules=createEchoTurns(context);
  rules.reconcileEcho();
  rules.clearEchoAfterResult();
  assert.deepEqual(calls,['restore','resonance','links']);
  context.state.phase='lost';
  rules.clearEchoAfterResult();
  assert.equal(calls.at(-1),'p0');
});
