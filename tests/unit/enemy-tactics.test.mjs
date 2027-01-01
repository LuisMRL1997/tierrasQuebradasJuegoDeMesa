import test from 'node:test';
import assert from 'node:assert/strict';
import { createEnemyAI, chooseBaseEnemyTarget } from '../../js/systems/enemy-ai.mjs';
import { createBoardQueries, findReachable } from '../../js/systems/combat-geometry.mjs';
import { createBarbarianTechniques } from '../../js/systems/barbarian-techniques.mjs';
import { approachCell, interceptedTarget } from '../../js/systems/enemy-turn-targets.mjs';
import { resolveFoeStrike } from '../../js/systems/region-foe-strikes.mjs';
import { isRegionBoss } from '../../js/data/region-foes.mjs';
import { ARM } from '../../js/data/armor.mjs';

function fixture(protect = false, targetHp = 20) {
  const target = { id:'p0',name:'Objetivo',x:2,y:1,hp:targetHp };
  const guard = { id:'p1',name:'Bárbaro',x:2,y:2,hp:20 };
  const enemy = { id:'e0',name:'Enemigo',x:1,y:1,hp:20 };
  const state = { party:[target,guard], fam:[], enemies:[enemy], walls:[], round:1 };
  const hits = [], logs = [];
  const geometry = createBoardQueries(()=>state);
  const noop = ()=>{};
  const deps = {
    ...geometry, reachable:(p,n)=>findReachable({...geometry,havens31:()=>[]},p,n),
    enemyRange:()=>1,enemyMove:()=>1,enemyBudget33:()=>3,
    enemyTravel:(p,q)=>Object.assign(p,{x:q.x,y:q.y}),
    getStats:p=>({hp:p.hp}), chooseEnemyTarget:(e,targets)=>chooseBaseEnemyTarget(e,targets,deps),
    challenged:()=>false,evImmobile:()=>false,immune31:()=>false,evAnchor:()=>false,
    distCount:()=>0,distBoss:()=>false,remove38:(_,n)=>n,
    normInitEnemy:noop,spent57:noop,airEnemyTick:noop,start57:noop,clawEnd:noop,
    evPossessedTurn:()=>false,calmValue:()=>0,enemyAirWeak:()=>0,fearCut:()=>0,
    attack57:()=>3,normEnemyCast:()=>false,territoryIntercept:t=>t,
    normEnemyDamage:(_,t,n)=>{hits.push(t.id);t.hp-=n;return n},
    earthRetaliate:noop,wildSpinesAttack:noop,evOffense:noop,setAttackShieldOwner:noop,
    device62:noop,log:m=>logs.push(m),combatRank:()=>0,hasTalent:()=>protect
  };
  deps.interceptAttack = createBarbarianTechniques({...deps,state}).interceptAttack;
  return {state,target,guard,enemy,hits,logs,deps,run:()=>createEnemyAI({state},deps).runEnemyTurns([enemy])};
}

test('el enemigo usa las acciones restantes contra otro objetivo vivo',()=>{
  const f=fixture(false,3);
  f.run();
  assert.deepEqual(f.hits,['p0','p1','p1']);
});

test('Intervención sin talento desvía exclusivamente un ataque',()=>{
  const f=fixture();
  f.target.baGuard={id:f.guard.id,armor:0};
  f.run();
  assert.deepEqual(f.hits,['p1','p0','p0']);
});

test('Instinto protector provoca durante las acciones restantes, sin persistir al siguiente turno',()=>{
  const f=fixture(true);
  f.target.baGuard={id:f.guard.id,armor:0};
  f.run();
  assert.deepEqual(f.hits,['p1','p1','p1']);
  assert.equal(interceptedTarget(f.enemy),null);
  assert.ok(f.logs.some(m=>m.includes('provocado')));
  f.hits.length=0; f.run();
  assert.deepEqual(f.hits,['p0','p0','p0']);
});

test('Instinto protector no permite ataques fuera de alcance',()=>{
  const f=fixture(true);
  f.guard.x=8;
  f.target.baGuard={id:f.guard.id,armor:0};
  f.run();
  assert.deepEqual(f.hits,['p1','p0','p0']);
});

test('un desvío que no reduce la distancia directa permite bordear un muro',()=>{
  const f=fixture();
  Object.assign(f.enemy,{x:3,y:4});
  Object.assign(f.target,{x:6,y:4});
  f.state.walls=Array.from({length:7},(_,y)=>({x:4,y:y+1}));
  const {distance,free,reachable}=f.deps;
  const cells=reachable(f.enemy,1);
  const next=approachCell(f.enemy,f.target,cells,{distance,free,range:1});
  assert.ok(next);
  assert.equal(next.x,3);
  assert.ok(distance(next,f.target)>=distance(f.enemy,f.target));
});

test('la fauna regional no activa la magia genérica',()=>{
  const f=fixture();
  f.enemy.foeKind='rat';
  f.deps.normEnemyCast=()=>{throw Error('ataque mágico genérico')};
  f.run();
  assert.equal(f.hits.length,3);
});

test('Anclaje impide inmovilización de una técnica regional',()=>{
  const f=fixture();
  f.target.evAnchor=true;
  resolveFoeStrike(f.enemy,f.target,1,{effect:'root'},f.deps);
  assert.equal(f.target.root,undefined);
  delete f.target.evAnchor;
  resolveFoeStrike(f.enemy,f.target,1,{effect:'root'},f.deps);
  assert.equal(f.target.root,2);
});

test('romper armadura ultraligera regional elimina la acción concedida',()=>{
  const f=fixture();
  const armor=ARM.findIndex(a=>a?.actions===1);
  assert.ok(armor>=0);
  Object.assign(f.target,{gear:{armor},armor:1,armorDur:1,actions:3});
  resolveFoeStrike(f.enemy,f.target,1,{effect:'wear'},f.deps);
  assert.deepEqual([f.target.armor,f.target.armorDur,f.target.armorBroken,f.target.actions],[0,0,true,2]);
});

test('los jefes regionales se identifican también en partidas anteriores',()=>{
  assert.ok(isRegionBoss({foeKind:'sewerCrocodile',aberration:true}));
  assert.ok(isRegionBoss({foeKind:'mobster',aberration:true}));
  assert.equal(isRegionBoss({foeKind:'rat'}),false);
});
