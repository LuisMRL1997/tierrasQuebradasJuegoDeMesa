import test from 'node:test';
import assert from 'node:assert/strict';
import {createCommonQueryLayers} from '../../js/systems/combat-query-layers.mjs';
import {createCombatQueryPipeline} from '../../js/systems/combat-query-pipeline.mjs';
import {createBoardQueries} from '../../js/systems/combat-geometry.mjs';

function fixture(){
  const p={id:'p0',cls:'conjurador',hp:10,x:1,y:1,weapon:0,learned:{summon:1,fireball:2}};
  const q={id:'p1',hp:10,x:2,y:2};
  const e={id:'e0',hp:10,x:4,y:2,range:2,mobility50:2};
  let state={party:[p,q],enemies:[e],fam:[],walls:[]};
  const board=createBoardQueries(()=>state);
  const c={
    ...board,get state(){return state},
    rank:(p,k)=>p.learned?.[k]||0,skillPool:()=>['summon','fireball','unknown'],
    specs:()=>['water','fire'],getStats:()=>({move:3}),WEAP:[[0,0,0]],S:{fireball:[0,0,2]},
    RANGE_RULES:{fireball:{fixed:3,perRank:1},laser:{fixed:4},spiral:{fixed:2}},
    talRank:()=>2,weaponFamily:()=>8,barbarianSkills:[],canRank:()=>true,skillDef:()=>[0,0,2],
    havens31:()=>[],zone31:()=>false,canUseSkill:()=>false,headsOf:()=>[],headRange:()=>2,
    quickFree:()=>true,valid:()=>true,physicalFor:()=>false,freeEchoRest:()=>false,
    evBonus:()=>false,THROW_SKILLS:{},challenged:()=>null,hidden29:()=>false,maskOwner29:()=>false,
    evImmobile:()=>false,freePath:()=>false
  };
  return {p,q,e,c,replaceState:s=>{state=s}};
}

test('repertorio sustituye invocación por familiares en orden de especialización',()=>{
  const {p,c}=fixture();
  const base=createCommonQueryLayers(c);
  assert.deepEqual(base.availableSkills(p),['fireball','familiar_water','familiar_fire']);
  p.cls='arcanista';
  assert.deepEqual(base.availableSkills(p),['summon','fireball']);
});

test('alcance conserva rango elemental, eco, Espiral, arma y transformación',()=>{
  const {p,c}=fixture();
  const base=createCommonQueryLayers(c);
  c.abilityRange=base.equipmentRange(base.abilityRange);
  assert.equal(c.abilityRange(p,'fireball'),4);
  assert.equal(c.abilityRange(p,'echo',3),4);
  assert.equal(c.abilityRange(p,'spiral'),3);
  assert.equal(c.abilityRange(p,'hit'),6);
  p.tiger=true;
  assert.equal(c.abilityRange(p,'hit'),1);
  assert.match(base.rangePreview(p,'fireball'),/Alcance 4.*Nv. 3: 5/);
});

test('movimiento consulta los obstáculos de la partida vigente y las zonas',()=>{
  const {p,q,e,c,replaceState}=fixture();
  const base=createCommonQueryLayers(c);
  assert.equal(base.reachable(p,1).length,7);
  replaceState({party:[p,q],enemies:[e],fam:[],walls:[{x:0,y:0}]});
  assert.equal(base.reachable(p,1).length,6);
  c.havens31=()=>[{}];c.zoneReach31=base.zoneReach31;c.zone31=()=>true;
  assert.deepEqual(base.reachable(e,1),[]);
  assert.ok(base.routes38(p,1,q,false).every(cell=>c.distance(cell,q)===1));
});

test('objetivos respetan burrow, senda espectral, desafíos y señuelos',()=>{
  const {p,q,e,c}=fixture();
  const base=createCommonQueryLayers(c);
  Object.assign(c,{enemyRange:base.enemyRange,enemyMove:base.enemyMove,reachable:base.reachable});
  const target=base.spectralTarget(base.chooseEnemyTarget);
  p.evPath=1;
  assert.equal(target(e,[p,q]),q);
  q.burrow=true;
  assert.equal(target(e,[p,q]),p);
  c.challenged=()=>q;
  assert.equal(target(e,[p,q]),null);
  c.challenged=()=>null;
  const decoy={id:'e1',hp:2,x:3,y:2};
  c.state.enemies.push(decoy);c.maskOwner29=t=>t===decoy;
  assert.equal(target(e,[p,q]),decoy);
});

test('acciones reservadas conservan disponibilidad y no modifican el personaje',()=>{
  const {p,c}=fixture();
  const base=createCommonQueryLayers(c);
  const pending=base.spectralReserved(base.leadershipReserved(base.pendingReserved));
  assert.equal(pending(p),false);
  c.freePath=()=>true;c.canUseSkill=(hero,k)=>k==='evpath';
  const before=structuredClone(p);
  assert.equal(pending(p),true);
  assert.deepEqual(p,before);
  p.hp=0;
  assert.equal(pending(p),false);
});

test('composición captura delegados una vez y los aísla por sesión',()=>{
  const fixtures=[fixture(),fixture()];
  const methods=Object.fromEntries(['stormAvailLayer','availableSkillsLayer','starBookLayer',
    'waterRangeLayer','earthRangeLayer','rangeLayer','abilityRangeLayer','evReachLayer','reachableLayer',
    'stormTargetLayer','chooseEnemyLayer','enemyTargetLayer','evPendingLayer','pendingLayer',
    'distEnemyMoveLayer','evMoveEnemyLayer','enemyMoveLayer','enemyRangeLayer','frostMoveLayer'].map(k=>[k,d=>d]));
  const create=f=>{
    let pipeline;
    const owner={...methods,
      reserveBounce:p=>pipeline.previous.aimPending23(p),
      reserveSpin:p=>pipeline.previous.oldPending25(p),
      pendingReservedLayer:p=>pipeline.previous.pending31(p),
      reserveDevices:p=>pipeline.previous.pending32(p),
      reachableWithHarpoon:(p,n)=>pipeline.previous.reach38(p,n)};
    const names=['waterBaryon','earthBaryon','masteryArcane','familiarsBaryon','echoBorrowing','echoMastery',
      'controlArcane','echoImitation','spectralEther','techniquesEther','rulesArcane','starsArcane',
      'barbarianCombatTalents','barbarianMastery','ritesEther','enchanterDevices','enchanterGear','distortionBaryon','frostBaryon'];
    pipeline=createCombatQueryPipeline(f.c,Object.fromEntries(names.map(k=>[k,owner])),owner);
    return pipeline;
  };
  const [a,b]=fixtures.map(create);
  assert.notEqual(a.previous.reach38,b.previous.reach38);
  assert.equal(a.pendingReserved(fixtures[0].p),false);
  assert.equal(a.enemyMove({...fixtures[0].e,surfSlow:1}),1);
  assert.deepEqual(a.availableSkills(fixtures[0].p),b.availableSkills(fixtures[1].p));
});
