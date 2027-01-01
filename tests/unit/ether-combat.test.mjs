import test from 'node:test';
import assert from 'node:assert/strict';
import * as ether from '../../js/systems/ether-combat.mjs';

function fixture(overrides = {}) {
  const calls = [];
  const c = {
    state: {phase:'battle', round:1, party:[], enemies:[], fam:[]},
    alive: p => !!p && p.hp > 0,
    distance: (a,b) => Math.max(Math.abs(a.x-b.x), Math.abs(a.y-b.y)),
    log: () => {},
    evRank: (p,k) => p?.talents?.includes(k+'3') ? 3 : p?.talents?.includes(k+'2') ? 2 : p?.talents?.includes(k) ? 1 : 0,
    hasTalent: (p,k) => !!p?.talents?.includes(k),
    evOwner: id => c.state.party.find(p=>p.id===id),
    evMap: (t,k) => t[k]??={},
    getStats: () => ({hp:20,fv:12,critEvery:4}),
    area58: () => 1,
    effectiveAttr: () => 8,
    adapted: p => p?.adapted,
    damage: (p,n) => {p.hp-=n; return n;},
    evTick: (p,n,label) => {calls.push([label,n]);p.hp-=n;return n;},
    evMist: (p,t,n) => calls.push(['mist',p.id,t.id,n]),
    ...overrides
  };
  return {c,calls};
}
const hero = (props={}) => ({id:'p0',cls:'evocador',name:'Hechicero',level:5,hp:20,fv:4,x:0,y:0,talents:[],...props});

test('escudo reemplaza, repara hasta su máximo y se rompe por impacto',()=>{
  const {c}=fixture(), p=hero(), t=hero({id:'p1'});
  const s=ether.createEtherProtection(c);
  s.evShieldSet(p,t,3,2);
  assert.deepEqual(s.evShieldAbsorb(t,5),{v:2,broken:null});
  s.evShieldSet(p,t,9,8,true);
  assert.deepEqual(t.evShield,{owner:p.id,prot:3,dur:2,max:2});
  s.evShieldAbsorb(t,1);
  assert.deepEqual(s.evShieldAbsorb(t,4),{v:1,broken:{owner:p.id,prot:3,dur:0,max:2}});
  assert.equal(t.evShield,undefined);
});

test('daño periódico no desgasta el escudo y restaura el contexto aun si falla',()=>{
  const normContext={key:'old'};
  const {c}=fixture({evPeriodic:false,wildPeriodic:false,normContext});
  const s=ether.createEtherProtection(c), p=hero();
  s.evShieldSet(p,p,3,2);
  c.damage=()=>{
    assert.equal(c.evPeriodic,true);
    assert.equal(c.wildPeriodic,true);
    assert.equal(c.normContext,null);
    assert.deepEqual(s.evShieldAbsorb(p,4),{v:4,broken:null});
    throw Error('fallo');
  };
  assert.throws(()=>s.evTick(p,3,'prueba'),/fallo/);
  assert.equal(p.evShield.dur,2);
  assert.equal(c.evPeriodic,false);
  assert.equal(c.wildPeriodic,false);
  assert.equal(c.normContext,normContext);
});

test('Preservación es de un uso y no reanima al sacrificado',()=>{
  const {c}=fixture(), p=hero({talents:['evFortitude2']}), t=hero({hp:0,fv:1,evPreserve:{owner:p.id}});
  c.state.party=[p,t];
  const s=ether.createEtherProtection(c);
  s.evPreserve(t);
  assert.equal(t.hp,5);assert.equal(t.fv,2);assert.equal(t.evPreserve,undefined);
  Object.assign(t,{hp:0,fallen31:true,evPreserve:{owner:p.id}});
  s.evPreserve(t);
  assert.equal(t.hp,0);
});

test('Resonancia pertenece a su lanzador y el contador adicional tiene techo',()=>{
  const {c,calls}=fixture(), p=hero({talents:['evPersist2','evProtect2']}), q=hero({id:'p1'}), t=hero({hp:100});
  const r=ether.createEtherResonance(c);
  r.evRes(p,t,2);
  for(let i=0;i<8;i++)r.evRes(p,t,2,0,true);
  r.evRes(q,t,1);
  assert.deepEqual(t.evRes,{p0:{damage:8,count:5},p1:{damage:2,count:1}});
  assert.equal(r.evDetonate(t,q.id),true);
  assert.equal(t.evRes.p1,undefined);
  assert.equal(t.evRes.p0.count,5);
  assert.deepEqual(calls,[['Resonancia',2]]);
});

test('represalias mantienen el orden de marchitar, resonancia, mortificar y desgarrar',()=>{
  const {c,calls}=fixture(), p=hero(), e=hero({id:'e0',wither31:{p0:{loads:2}},evRes:{p0:{count:1,damage:2}},evMortify:{p0:{hits:0,damage:3}},evTear:{p0:{damage:4}}});
  c.state.party=[p];
  ether.createEtherResonance(c).evOffense(e,p);
  assert.deepEqual(calls,[['mist','p0','e0',2],['Resonancia',2],['Mortificar',3],['Desgarro espiritual',4]]);
  assert.equal(e.hp,11);
});

test('cada cinco cargas de Entumecimiento generan cinco acciones de deuda',()=>{
  const {c}=fixture({beginEvocationTurn:p=>{p.actions=2;}});
  const p=hero({actions:2}), s=ether.createEtherMastery(c);
  s.evOverexert(p,6);
  assert.deepEqual([p.evNumbLoads,p.evActionDebt,p.actions,p.evFrozenTurn],[1,3,0,true]);
  s.beginEvocationControlTurn(c.beginEvocationTurn,p);
  assert.deepEqual([p.evActionDebt,p.actions,p.evFrozenTurn],[1,0,true]);
  s.beginEvocationControlTurn(c.beginEvocationTurn,p);
  assert.deepEqual([p.evActionDebt,p.actions,p.evFrozenTurn],[0,1,false]);
});

test('Resonancia innata carga por impacto confirmado, no por daño, y detona solo al cerrar el turno',()=>{
  const {c,calls}=fixture(), s=ether.createEtherMastery(c), p=hero(), e=hero({id:'e0',x:1}), far=hero({id:'e1',x:4});
  c.state.party=[p];c.state.enemies=[e,far];
  const layer=s.ev107EnemyDamageLayer((e,t,n)=>{if(c.evImpact&&!t.dodged)c.evImpact.hit=true;return n===99?0:n;});
  layer(e,p,3,false);layer(e,p,99,true);
  p.dodged=true;layer(e,p,3,false);p.dodged=false;
  layer(e,p,0,false);assert.equal(p.evInnate,2);
  assert.deepEqual(calls,[]);
  assert.equal(s.releaseTurn(p),true);
  assert.deepEqual(calls,[['Resonancia innata',4]]);
  assert.equal(p.evInnate,undefined);assert.equal(s.releaseTurn(p),false);
  assert.equal(e.hp,16);assert.equal(far.hp,20);
  assert.equal(c.evImpact,undefined);
});

test('Escudo, refuerzo y Resonancia propia son independientes; rotura detona una vez',()=>{
  const {c,calls}=fixture(), p=hero(), t=hero({id:'p1',cls:'barbaro',armorDur:2}), e=hero({id:'e0',x:1,hp:100});
  c.state.party=[p,t];c.state.enemies=[e];
  const protection=ether.createEtherProtection(c), mastery=ether.createEtherMastery(c);
  protection.evShieldSet(p,t,5,2);
  assert.equal(protection.evArmorSet(p,t,1,1),true);
  assert.equal(protection.evArmorSet(p,t,1,1),false);
  const layer=mastery.ev107EnemyDamageLayer((e,target,n)=>{
    c.evImpact.hit=true;
    protection.evShieldAbsorb(target,n);
    return 0;
  });
  layer(e,t,1,false);
  assert.equal(t.evShield.resonance,1);assert.equal(t.evArmor.resonance,1);
  layer(e,t,1,true);
  assert.equal(t.evShield,undefined);
  assert.deepEqual(calls,[['Resonancia del escudo',4]]);
  assert.equal(mastery.releaseTurn(p),false);
  assert.equal(mastery.releaseTurn(t),true);
  assert.deepEqual(calls,[['Resonancia del escudo',4],['Resonancia del refuerzo',4]]);
  assert.equal(t.evArmor.resonance,undefined);
});

test('cadáveres consumidos y sacrificados quedan excluidos de nigromancia',()=>{
  const {c}=fixture(), n=ether.createEtherNecromancy(c);
  const a=hero({id:'e0',hp:0,evCorpseUsed:true}), b=hero({id:'e1',hp:0,fallen31:true}), d=hero({id:'e2',hp:0});
  c.state.enemies=[a,b,d];
  assert.equal(n.evCorpse('evraise',0,0),d);
  d.distHostile=true;
  assert.equal(n.evCorpse('evraise',0,0),undefined);
});

test('los esqueletos se consultan en la partida vigente y solo cuentan los propios vivos',()=>{
  const {c}=fixture({distId:prefix=>prefix+'1'}), p=hero(), n=ether.createEtherNecromancy(c);
  const f=n.evSpawn(p,1,1,{evSkeleton:true,hp:2});
  assert.deepEqual(n.evSkeletons(p),[f]);
  c.state={...c.state,fam:[{...f,owner:'p2'},{...f,hp:0}]};
  assert.deepEqual(n.evSkeletons(p),[]);
});

test('Senda atraviesa enemigos, aplica miedo y consume Materialización una sola vez',()=>{
  const {c,calls}=fixture(), p=hero({talents:['evFrost','evFear2','evMaterial2']}), e=hero({id:'e0',x:1});
  c.state.party=[p];c.state.enemies=[e];
  c.at=(x,y)=>x===1&&y===0?e:null;
  c.presenceHit=(p,t,n)=>{t.hp-=n;return n;};
  const s=ether.createEtherSpectral(c);
  s.grantPath(p,p);s.spectralMove(p,2,0);
  assert.equal(p.evPath,undefined);assert.equal(e.hp,17);
  assert.deepEqual(calls,[['mist','p0','e0',1]]);
  assert.equal(e.spFearMove,true);
  assert.equal(s.fearCut(e),1);assert.equal(s.fearCut(e),0);
  assert.equal(s.spectralStrike(p,e,'hit'),8);
  assert.equal(s.spectralStrike(p,e,'hit'),0);
});

test('Santuario usa la protección mayor y Sacrificio final elimina efectos y reanimación',()=>{
  const {c}=fixture({S:{evHaven:['Santuario'],evFinal:['Sacrificio final']},normEffectOptions:()=>[]});
  const p=hero({evPreserve:{owner:'p1'}}), t=hero({id:'p1',root:3,evRes:{},evFrozenTurn:true});
  c.state.party=[p,t];
  const r=ether.createEtherRites(c);
  r.cast31(p,'evHaven',null,0,0,2);r.cast31(t,'evHaven',null,1,1,4);
  assert.equal(r.zone31(p),4);
  r.cast31(p,'evFinal',t,0,0,1);
  assert.equal(t.root,0);assert.equal(t.evRes,undefined);assert.equal(t.evFrozenTurn,undefined);assert.equal(t.final31,2);
  assert.equal(p.hp,0);assert.equal(p.fallen31,true);assert.equal(p.evCorpseUsed,true);assert.equal(p.evPreserve,undefined);
});

test('Proyectil gemelo usa la primera munición disponible en alcance y restaura el contexto',()=>{
  const ctx={old:true}, {c,calls}=fixture({normContext:ctx,EV_TWIN_AMMO:['knife','stone'],wildAmmoCount:()=>1,ammoRange:(p,k)=>k==='knife'?1:4,ammoDamage:()=>5,distDamageCut:()=>2,normEnemy:()=>true});
  c.wildConsume=(p,k)=>calls.push(k);c.wildAmmoName=k=>k;
  c.presenceHit=(p,t,n)=>{assert.equal(c.normContext,null);calls.push(n);return n;};
  const p=hero({talents:['evTwin']}), t=hero({x:3});
  ether.createEtherTechniques(c).evTwinShot(p,t);
  assert.deepEqual(calls,['stone',3]);
  assert.equal(c.normContext,ctx);
});


test('Fortaleza espiritual III conserva FV y añade dos PS sin superar máximos',()=>{
  const {c}=fixture(), p=hero({talents:['evFortitude3']}), t=hero({id:'p1',hp:0,fv:11,evPreserve:{owner:p.id}});
  c.state.party=[p,t];
  ether.createEtherProtection(c).evPreserve(t);
  assert.equal(t.hp,7);
  assert.equal(t.fv,12);
  assert.equal(t.evPreserve,undefined);
});

test('Resonancia persistente y protectora III respetan el techo de cinco detonaciones',()=>{
  const {c,calls}=fixture(), p=hero({talents:['evPersist3','evProtect3']}), t=hero({id:'e0',hp:100});
  const r=ether.createEtherResonance(c);
  r.evRes(p,t,2);
  assert.deepEqual(t.evRes.p0,{damage:10,count:4});
  r.evRes(p,t,2,4);
  assert.equal(t.evRes.p0.count,5);
  for(let i=0;i<5;i++)assert.equal(r.evDetonate(t,p.id),true);
  assert.equal(r.evDetonate(t,p.id),false);
  assert.equal(calls.length,5);
});
