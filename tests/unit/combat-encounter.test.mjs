import test from 'node:test';
import assert from 'node:assert/strict';
import {createEncounterSystem,createEncounterEnemies} from '../../js/systems/combat-encounter.mjs';
import {createEchoTurns} from '../../js/systems/echo-turns.mjs';
import {createArcaneTurns} from '../../js/systems/arcane-turns.mjs';
import {createBaryonWild} from '../../js/systems/baryon-wild.mjs';
import {MAPS} from '../../js/data/maps.mjs';
import {C,S} from '../../js/data/catalogs.mjs';
import {FAMILIARS,MASTERY_LABELS} from '../../js/data/enemy-repertoires.mjs';

function fixture(stage=0, size=2) {
  const calls=[];
  const party=Array.from({length:size},(_,i)=>({
    id:'p'+i,level:3,hp:0,learned:{strike:1},gear:{armor:1},
    xp:12,inventory:{stone:2},auraSpent:true,foo62:1,foo63:2,
    guard44:1,baReady:true,conjured:{stone:1},waterLashes:3
  }));
  const state={party,phase:'camp',stage,nextEncounterId:7,fam:[{}],enemies:[{}],
    walls:[{}],grenades34:[{}],mines32:[{}],airZones:[{}],geysers:[{}],round:8};
  const context={state,selected:'strike',
    getStats(p){
      calls.push('stats:'+p.id);
      assert.equal(p.hp,1);
      return {hp:20,fv:8,actions:3,armor:2,dur:4,saves:1};
    },
    normInitEnemy(e,stage){calls.push('norm:'+e.id);assert.equal(stage,context.state.stage)},
    log(){calls.push('log')}
  };
  const names=['resetEcho','resetArcane','resetEtherMastery','resetEther','resetTempest',
    'resetDistortion','resetNormality','resetWild'];
  const deps={
    MAPS,resetRelicEffects(p){assert.equal(p,context.state.party);calls.push('relic')},
    emitRelicEvent(event,{p}){
      assert.equal(event,'start_combat');assert.equal(p,context.state.party[0]);calls.push('event');
    },
    ...Object.fromEntries(names.map(name=>[name,()=>calls.push(name)])),
    refillAmmo(p){calls.push('ammo:'+p.id)},
    resetEarth(p){assert.equal(context.state.phase,'camp');calls.push('earth:'+p.id)},
    reset45(p){assert.equal(context.state.phase,'battle');assert.equal(context.state.round,1);calls.push('forge:'+p.id)},
    assignEnemies50(enemies){assert.equal(enemies,context.state.enemies);calls.push('assign')},
    init57(){calls.push('init')},
    order51(){calls.push('order');context.state.order=context.state.party.map(p=>p.id)},
    spectralStart(){assert.equal(context.selected,'move');calls.push('spectral')},
    advance51(i){assert.equal(i,0);calls.push('advance')}
  };
  return {context,state,party,calls,names,system:createEncounterSystem(context,deps)};
}

test('el encuentro conserva la secuencia completa de reinicios y primer turno',()=>{
  const {system,calls,names,state}=fixture();
  system.newEncounter();
  assert.deepEqual(calls,[
    'relic','event',...names,'ammo:p0','ammo:p1','earth:p0','earth:p1',
    'forge:p0','forge:p1',...Array(6).fill('stats:p0'),...Array(6).fill('stats:p1'),
    'assign',...state.enemies.map(e=>'norm:'+e.id),'init','order','log','spectral','advance'
  ]);
});

test('reinicia estados de combate sin eliminar progresion ni inventario',()=>{
  const {system,party,state}=fixture();
  system.newEncounter();
  for(const p of party){
    for(const k of ['auraSpent','foo62','foo63','guard44','baReady'])assert.equal(Object.hasOwn(p,k),false,k);
    assert.deepEqual(p.learned,{strike:1});
    assert.deepEqual(p.gear,{armor:1});
    assert.deepEqual(p.inventory,{stone:2});
    assert.equal(p.xp,12);
    assert.deepEqual(p.conjured,{});
    assert.equal(p.waterLashes,0);
    assert.equal(p.hp,20);
    assert.equal(p.fv,8);
    assert.equal(p.actions,3);
  }
  for(const field of ['fam','grenades34','mines32','airZones','geysers'])assert.deepEqual(state[field],[]);
  assert.equal(state.headSerial,0);
});

test('posiciones y muros se construyen sin modificar el mapa',()=>{
  const {system,party,state}=fixture(1,3);
  const old=structuredClone(MAPS[1].walls);
  system.newEncounter();
  assert.deepEqual(party.map(p=>[p.x,p.y]),[[1,2],[1,4],[1,6]]);
  assert.deepEqual(state.walls,old.map(([x,y])=>({x,y,ttl:999})));
  state.walls[0].ttl--;
  assert.deepEqual(MAPS[1].walls,old);
});

test('los cinco mapas conservan cantidad, jefe y alcance iniciales',()=>{
  for(let stage=0;stage<5;stage++){
    const {system,state}=fixture(stage,4);
    system.newEncounter();
    assert.equal(state.enemies.length,MAPS[stage].count+1);
    const [first,second]=state.enemies;
    assert.equal(first.hp,MAPS[stage].hp+(stage>=2?5:0));
    assert.equal(first.aberration,stage<2);
    assert.equal(first.armor,Math.min(stage,2));
    assert.equal(second.range,stage>=1?3:1);
    assert.equal(first.id,'e0');
  }
});

test('el identificador de encuentro respeta el contador y la carga sin contador',()=>{
  const {system,state,context}=fixture();
  system.newEncounter();
  assert.equal(state.encounterId,7);
  assert.equal(state.nextEncounterId,8);
  context.state=fixture().state;
  context.state.nextEncounterId=8;
  system.newEncounter();
  assert.equal(context.state.encounterId,8);
  context.state=fixture().state;
  delete context.state.nextEncounterId;
  system.newEncounter();
  assert.equal(context.state.encounterId,1);
  assert.equal(Object.hasOwn(context.state,'nextEncounterId'),false);
  assert.equal(state.encounterId,7);
});

function enemiesFixture(enemies,free=()=>false){
  const state={party:[{id:'p0',level:5,ag:6},{id:'p1',level:7,ag:4,agile:true}],enemies};
  const context={state,S,free,distance:(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y),
    effectiveAttr:p=>p.ag,hasTalent:(p,k)=>k==='agile'&&p.agile};
  return {state,context,system:createEncounterEnemies(context,{C,enemyRules:{},isUlt:()=>false,
    specs57:FAMILIARS,labels57:MASTERY_LABELS})};
}

test('la iniciativa estable conserva empates, propietarios y exclusiones',()=>{
  const e=[{id:'e0',agility:6},{id:'pet',owner57:'e0',agility:99},
    {id:'plant',plant61:true,agility:20},{id:'turret',stationary62:true,agility:20}];
  const {system,state}=enemiesFixture(e);
  state.legacy51=true;
  system.order51();
  assert.deepEqual(state.timeline51.map(t=>[t.id,t.ag]),[['p0',6],['p1',6],['e0',6],['pet',6]]);
  assert.deepEqual(state.order,['p0','p1']);
  assert.equal(Object.hasOwn(state,'legacy51'),false);
});

test('las tiradas de iniciativa consultan el nivel vigente y conservan la existente',()=>{
  const {system,context,state}=enemiesFixture([{id:'e0',agility:2},{id:'e1'}]);
  const saved=Math.random;let rolls=0;
  Math.random=()=>{rolls++;return 0.25};
  try{
    system.order51();
    assert.equal(state.enemies[0].agility,2);
    assert.equal(state.enemies[1].agility,7);
    assert.equal(rolls,1);
    context.state={party:[{level:2}]};
    assert.equal(system.roll51(),2);
    const summoned=system.summon53();
    assert.equal(summoned.agility,2);
    assert.equal(summoned.maxActions,1);
    assert.equal(rolls,3);
  }finally{Math.random=saved}
});

test('el familiar enemigo usa la casilla libre empatada a mayor x y la iniciativa del dueño',()=>{
  const e={id:'e0',enemyClass:'conjurador',archetype:'duelista',level:1,agility:4,
    armor:1,armorDur:2,x:5,y:5};
  const {system,state}=enemiesFixture([e],(x,y)=>y===5&&(x===4||x===6));
  system.init57();
  const pet=state.enemies[1];
  assert.equal(pet.x,6);
  assert.equal(pet.owner57,e.id);
  assert.equal(pet.agility,4);
  assert.deepEqual([pet.hp,pet.max,pet.maxActions],[2,2,1]);
  assert.equal(e.master57,true);
  system.init57();
  assert.equal(state.enemies.length,2);
});

test('un conjurador sin casillas libres no genera familiar duplicado después',()=>{
  const e={id:'e0',enemyClass:'conjurador',archetype:'duelista',level:1,armor:1,armorDur:2};
  const {system,state,context}=enemiesFixture([e]);
  system.init57();
  assert.equal(state.enemies.length,1);
  assert.equal(e.master57,true);
  context.free=()=>true;
  system.init57();
  assert.equal(state.enemies.length,1);
});

test('la maestría de Éter aumenta resistencia y durabilidad una sola vez',()=>{
  const e={id:'e0',enemyClass:'evocador',archetype:'duelista',level:5,armor:2,armorDur:3};
  const {system}=enemiesFixture([e]);
  system.init57();
  assert.deepEqual([e.resist57,e.armorDur,e.durCap57,e.armorCap57],[3,5,5,2]);
  system.init57();
  assert.equal(e.armorDur,5);
});

test('los reinicios reales de Eco, Arcano y Salvaje conservan sus efectos',()=>{
  const p={copyAlly:'p1',ecoAfter29:true,ecoStars:5,acHaste:{},acStarted:true,level:5};
  const context={state:{party:[p],acZones:[{}],wildSpiderSerial:3},
    acOmni:{},wildChoice:'old',wildSupplyChoice:'old',ecoClear(q){assert.equal(q,p);assert.equal(q.copyAlly,undefined)}};
  createEchoTurns(context).resetEchoEncounter();
  createArcaneTurns(context).resetArcaneEncounter();
  createBaryonWild(context).resetWildEncounter();
  assert.equal(p.ecoStars,0);
  assert.equal(p.ecoAfter29,undefined);
  assert.equal(p.acHaste,undefined);
  assert.equal(p.acStarted,undefined);
  assert.equal(p.level,5);
  assert.deepEqual(context.state.acZones,[]);
  assert.equal(context.acOmni,null);
  assert.equal(context.state.wildSpiderSerial,0);
  assert.equal(context.wildChoice,null);
  assert.equal(context.wildSupplyChoice,null);
});
