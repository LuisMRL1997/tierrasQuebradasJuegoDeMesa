import test from 'node:test';
import assert from 'node:assert/strict';
import * as baryon from '../../js/systems/baryon-combat.mjs';

const hero=(school,...talents)=>({cls:'conjurador',id:'p0',name:'Zoe',level:4,hp:10,talents:[school,...talents]});
const context=()=>({
  hasTalent:(p,k)=>p?.talents?.includes(k)||false,
  alive:p=>!!p&&p.hp>0,
  log(){},
  rank:()=>1,
  getStats:()=>({move:3}),
  distance:(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y)),
  markCount:p=>p.distortionMarks||0
});

test('Barión calcula riesgo acumulado y consume los chequeos una vez',()=>{
  const rules=baryon.createBaryonRules(context());
  const p={chaosLoads:3,chaosDue:2};
  assert.equal(rules.chaosChance(p),40);
  assert.equal(rules.chaosRisk(p,2),70);
  assert.deepEqual(rules.chaosChecks(p),[20,30]);
  assert.equal(p.chaosDue,0);
  assert.deepEqual(rules.chaosChecks(p),[]);
});

test('Fuego aplica Ignición crítica por fuente y conserva el rango',()=>{
  const c=context(), burns=[];
  c.putFireBurn=(...a)=>burns.push(a);
  const fire=baryon.createBaryonFire(c);
  const p={...hero('fire','ignitionFire','ignitionFire2'),casting:'fireball'};
  const t={id:'e0',hp:5};
  fire.fireCritical(p,t);
  assert.deepEqual(burns,[[t,'ignition','p0',6,1]]);
  assert.equal(fire.fireRank(hero('air','ignitionFire2'),'ignitionFire'),0);
});

test('Aire rompe definitivamente las zonas fuera del vínculo',()=>{
  const c=context(), p={...hero('air'),x:0,y:0};
  c.state={phase:'battle',party:[p],airZones:[
    {owner:'p0',x:3,y:3,rank:1},{owner:'p0',x:9,y:9,rank:1}
  ],log:[]};
  const air=baryon.createBaryonAir(c);
  air.enforceAirZones();
  assert.equal(c.state.airZones.length,1);
  assert.equal(c.state.log.length,1);
  p.hp=0;
  air.enforceAirZones();
  assert.equal(c.state.airZones.length,0);
});

test('Agua mantiene bonificación por impactos sucesivos y consume la marca',()=>{
  const water=baryon.createBaryonWater(context());
  const p={...hero('water','waterFlow','waterCritical','waterCritical2'),casting:'waterlash'};
  const t={id:'e0',waterWake:{p0:2}};
  assert.deepEqual(water.waterBonus(p,t,false),{bonus:2,ignore:0});
  assert.deepEqual(t.waterWake,{});
  assert.deepEqual(water.waterBonus(p,t,true),{bonus:8,ignore:Infinity});
  assert.deepEqual(water.waterBonus(p,t,false),{bonus:0,ignore:0});
});

test('Tierra permite una sola última resistencia del familiar',()=>{
  const c=context(), p=hero('earth','earthLast');
  c.state={party:[p]};
  const earth=baryon.createBaryonEarth(c);
  const f={owner:p.id,element:'earth',hp:0};
  earth.earthLastStand(f);
  assert.equal(f.hp,1);
  f.hp=0;
  earth.earthLastStand(f);
  assert.equal(f.hp,0);
});

test('Salvaje limita el veneno independientemente para cada fuente',()=>{
  const wild=baryon.createBaryonWild(context());
  const p=hero('wild','wildToxic','wildToxic2'), t={hp:10};
  const q={...hero('wild'),id:'p1'};
  wild.wildPoisonAdd(p,t,8);
  wild.wildPoisonAdd(q,t,8);
  assert.deepEqual(t.wildPoison,{p0:{count:4,ticks:0,power:2},p1:{count:3,ticks:0,power:1}});
  assert.equal(wild.wildPoisonTotal(t),7);
});

test('Normalidad drena FV solo una vez por turno',()=>{
  const c=context();
  c.spent57=()=>false;
  const norm=baryon.createBaryonNormality(c);
  const p=hero('normality','normErosion'),t={fv:3};
  norm.normDrain(p,t);
  norm.normDrain(p,t);
  assert.equal(t.fv,2);
  p.talTurn={};
  norm.normDrain(p,t);
  assert.equal(t.fv,1);
});

test('Disformidad conserva oposición y penalizaciones por fuente',()=>{
  const c=context(),p=hero('distortion','distDegeneration','distDegeneration2');
  c.state={party:[p]};
  const dist=baryon.createBaryonDistortion(c);
  const t={distortionMarks:2,distSources:['p0','p0']};
  assert.equal(dist.distOpposed(p,'normality'),true);
  assert.equal(dist.distDamageCut(t),2);
  assert.equal(dist.distMoveCut(t),2);
  assert.equal(dist.distCount({distortionMarks:9}),5);
});

test('familiares mantienen prioridad y acciones de Hidra',()=>{
  const c=context(),p={...hero('water'),fv:1,headChosen:'fHead'};
  c.waterRank=()=>0;
  const main={id:'fMain',element:'water',owner:p.id,hp:5};
  const head={id:'fHead',owner:p.id,hydraHead:true,hp:5};
  c.state={phase:'battle',fam:[head,main]};
  const fam=baryon.createBaryonFamiliars(c);
  assert.equal(fam.maintainConjurations(p),1);
  assert.equal(main.hp,5);
  assert.equal(head.hp,0);
  assert.equal(p.headChosen,null);
  assert.equal(fam.petRemaining(p,main),2);
  fam.petSpend(p,main);
  assert.equal(fam.petCanMove(p,main),false);
  fam.petSpend(p,main);
  assert.equal(main.acted,true);
});

test('Tempestad usa el coste máximo elemental y respeta Confluencia',()=>{
  const c=context();
  c.CJ_SPEC={fire:{skill:'fireball'},water:{skill:'waterlash'}};
  c.specs=()=>['fire','water'];
  c.freeElement=(p,k)=>['fireball','waterlash'].includes(k);
  c.rankedFVCost=(p,k)=>k==='waterlash'?3:1;
  c.normMax=()=>2;
  const storm=baryon.createBaryonTempest(c);
  const p=hero('fire','water','stormFlow');
  assert.equal(storm.stormBreathCost(p),5);
  assert.equal(storm.stormCombo(p,'waterArmLash'),true);
  p.talTurn={stormCombos:2};
  assert.equal(storm.stormCombo(p,'waterArmLash'),false);
});
