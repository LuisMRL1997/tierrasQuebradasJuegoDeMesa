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

test('las serpientes buscan una armadura rota antes que un objetivo protegido', () => {
  const f = fixture();
  Object.assign(f.enemy, { foeKind: 'serpent', venomous: true });
  Object.assign(f.target, { armor: 1, armorDur: 3 });
  f.guard.armorBroken = true;
  f.run();
  assert.equal(f.hits[0], f.guard.id);
  assert.equal(f.guard.snakeVenom, true);
});

test('las ratas rodean la presa aprovechando un lado distinto de la manada', () => {
  const f = fixture();
  Object.assign(f.enemy, { foeKind: 'rat', x: 2, y: 4 });
  Object.assign(f.target, { x: 3, y: 2 });
  Object.assign(f.guard, { x: 9, y: 9 });
  const other = { id: 'e1', foeKind: 'rat', hp: 3, x: 2, y: 2 };
  f.state.enemies.push(other);
  f.deps.enemyMove = () => 2;
  f.run();
  assert.equal(f.hits[0], f.target.id);
  assert.equal(f.deps.distance(f.enemy, f.target), 1);
  assert.equal(f.deps.distance(f.enemy, other), 2);
});

test('los malandros apoyan a otro humano que amenaza a un objetivo alcanzable', () => {
  const f = fixture();
  f.enemy.foeKind = 'thug';
  f.state.enemies.push({ id: 'e1', foeKind: 'knifer', hp: 5, x: 3, y: 3 });
  f.run();
  assert.equal(f.hits[0], f.guard.id);
});

test('el navajero explota la debilidad y el matón busca desgastar protección', () => {
  const knife = fixture();
  knife.enemy.foeKind = 'knifer';
  knife.guard.hp = 3;
  knife.run();
  assert.equal(knife.hits[0], knife.guard.id);
  const bruiser = fixture();
  bruiser.enemy.foeKind = 'bruiser';
  Object.assign(bruiser.guard, { armor: 1, armorDur: 3 });
  bruiser.run();
  assert.equal(bruiser.hits[0], bruiser.guard.id);
});

test('el cocodrilo prefiere una presa inmovilizada cercana sin abandonar otra presa por una lejana', () => {
  const near = fixture();
  near.enemy.foeKind = 'sewerCrocodile';
  near.guard.root = 1;
  near.run();
  assert.equal(near.hits[0], near.guard.id);
  const far = fixture();
  far.enemy.foeKind = 'sewerCrocodile';
  Object.assign(far.guard, { x: 4, y: 2, root: 1 });
  far.deps.enemyMove = () => 3;
  far.run();
  assert.equal(far.hits[0], far.target.id);
});

test('los atacantes regionales a distancia retroceden sin perder el alcance, salvo provocación o inmovilización', () => {
  for (const kind of ['burglar', 'mobster']) {
    for (const blocked of ['none', 'challenge', 'root']) {
      const f = fixture();
      f.enemy.foeKind = kind;
      f.deps.enemyRange = () => 3;
      f.deps.enemyMove = () => 2;
      if (blocked === 'challenge') f.deps.challenged = () => f.target;
      if (blocked === 'root') f.enemy.root = 1;
      f.run();
      const distance = f.deps.distance(f.enemy, f.target);
      assert.ok(f.hits.length > 0);
      if (blocked === 'none') assert.ok(distance >= 2 && distance <= 3, kind);
      else assert.equal(distance, 1, blocked);
    }
  }
});

test('la personalidad no anula la provocación ni permite perseguir un objetivo inalcanzable', () => {
  const f = fixture();
  f.enemy.foeKind = 'serpent';
  f.target.armorBroken = true;
  f.guard.taunt = 1;
  f.run();
  assert.equal(f.hits[0], f.guard.id);
  const distant = fixture();
  distant.enemy.foeKind = 'serpent';
  Object.assign(distant.guard, { x: 9, y: 9, armorBroken: true });
  distant.run();
  assert.equal(distant.hits[0], distant.target.id);
});

test('el Príncipe Rata y sus ratas aprovechan la presión del grupo, no la de familiares aliados al jugador', () => {
  for (const foeKind of ['rat', 'ratPrince']) {
    const f = fixture();
    f.enemy.foeKind = foeKind;
    f.state.enemies.push({ id: 'e1', foeKind: 'rat', hp: 3, x: 3, y: 3 });
    f.run();
    assert.equal(f.hits[0], f.guard.id);
  }
  const allied = fixture();
  allied.enemy.foeKind = 'rat';
  allied.state.fam.push({ id: 'fRat-p1', foeKind: 'rat', owner: 'p1', hp: 3, x: 3, y: 3 });
  allied.run();
  assert.equal(allied.hits[0], allied.target.id);
});

test('si no hay una casilla de retirada válida, el ladrón permanece y ataca', () => {
  const f = fixture();
  f.enemy.foeKind = 'burglar';
  f.deps.enemyRange = () => 3;
  f.deps.reachable = () => [];
  f.run();
  assert.equal(f.hits[0], f.target.id);
  assert.deepEqual([f.enemy.x, f.enemy.y], [1, 1]);
});

test('los tiradores se detienen a distancia útil al acercarse a su objetivo', () => {
  const f = fixture();
  f.enemy.foeKind = 'burglar';
  Object.assign(f.target, { x: 5, y: 1 });
  Object.assign(f.guard, { x: 9, y: 9 });
  f.deps.enemyRange = () => 3;
  f.deps.enemyMove = () => 3;
  f.run();
  assert.equal(f.hits[0], f.target.id);
  assert.equal(f.deps.distance(f.enemy, f.target), 3);
});

test('el Príncipe Rata no abandona una presa cercana solo porque otra rata presiona lejos', () => {
  const f = fixture();
  f.enemy.foeKind = 'ratPrince';
  Object.assign(f.guard, { x: 4, y: 2 });
  f.state.enemies.push({ id: 'e1', foeKind: 'rat', hp: 3, x: 5, y: 2 });
  f.deps.enemyMove = () => 3;
  f.run();
  assert.equal(f.hits[0], f.target.id);
});

test('el jefe mafioso desempata entre presas igualmente presionadas por vulnerabilidad', () => {
  const f = fixture();
  f.enemy.foeKind = 'mobster';
  f.guard.hp = 5;
  f.deps.enemyRange = () => 3;
  f.run();
  assert.equal(f.hits[0], f.guard.id);
});
