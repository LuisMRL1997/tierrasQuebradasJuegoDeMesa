import test from 'node:test';
import assert from 'node:assert/strict';
import * as radianceCombat from '../../js/systems/radiance-combat.mjs';

function fixture(overrides={}) {
  const calls=[];
  const context={
    state:{phase:'battle',round:1,party:[],fam:[],enemies:[],log:[]},
    alive:p=>!!p&&p.hp>0,
    rank:(p,k)=>p.learned?.[k]||0,
    hasTalent:(p,k)=>p.talents?.includes(k),
    getStats:p=>({hp:20,fv:8,move:p.wolf?7:3}),
    effectiveAttr:()=>6,
    adapted:()=>null,
    distance:(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y)),
    restore:(p,n)=>{const h=Math.min(n,20-p.hp);p.hp+=h;return h;},
    log:message=>calls.push(message),
    immune31:()=>false,
    evPreserve:()=>{},
    evAnchor:()=>false,
    evImmobile:()=>false,
    free:()=>true,
    bleed61:(p,n)=>calls.push(['bleed',p.id,n]),
    enemyTravel:(p,q,n)=>{Object.assign(p,q);calls.push(['travel',p.id,n]);},
    woundTick:(t,n,label)=>{t.hp-=n;calls.push([label,n]);},
    hurt:(p,t,n)=>{t.hp-=n;return n;},
    presenceHit:(p,t,n)=>{t.hp-=n;return n;},
    directHeal:(p,t,n)=>{calls.push(['heal',p.id,t.id,n]);t.hp+=n;},
    priorValidRadiant:()=>true,
    at:()=>null,
    S:{bloodPrice:['','','','','Sacrificio'],heal:['','','','','Sanación']},
    ...overrides
  };
  for(const create of Object.values(radianceCombat))Object.assign(context,create(context));
  const hero={id:'p0',name:'Ada',cls:'aruspice',hp:12,fv:3,level:3,x:1,y:1,learned:{},talents:[]};
  const enemy={id:'e0',name:'Rival',hp:15,max:20,x:5,y:1};
  context.state.party.push(hero);
  context.state.enemies.push(enemy);
  return {context,calls,hero,enemy};
}

test('la Maestría usa alcance sin transformaciones y los menores PS actuales',()=>{
  const {context:c,hero:p}=fixture();
  const a={id:'p1',name:'Luz',hp:6,x:2,y:1},b={id:'p2',name:'Rui',hp:1,x:8,y:1};
  c.state.party.push(a,b);
  p.wolf=true;
  assert.equal(c.masteryRange(p),4);
  assert.equal(c.masteryStart(p),2);
  assert.equal(a.hp,8);
  assert.equal(b.hp,1);
});

test('la Maestría se hereda mediante Adaptación, no por cualquier clase',()=>{
  const {context:c,hero:p}=fixture();
  p.cls='mistico';
  assert.equal(c.masteryHeal(p),0);
  c.adapted=()=> 'aruspice';
  assert.equal(c.masteryHeal(p),2);
});

test('Sufrimiento de Heridas y efectos no letales respetan el último PS',()=>{
  const {context:c,hero:p,enemy:t}=fixture({skill58:()=>0,weaponPower:()=>0});
  p.learned.wounds=1;
  p.pain={[t.id]:30};
  c.radiantAct(p,'wounds',t);
  assert.equal(t.hp,1);
  assert.equal(p.pain[t.id],30);
  c.immune31=()=>true;
  assert.equal(c.nonlethal(t,9),0);
});

test('Sacrificio cuesta tres PS y la bonificación desaparece en formas animales',()=>{
  const {context:c,hero:p}=fixture();
  p.learned.bloodPrice=3;
  c.radiantAct(p,'bloodPrice',p);
  assert.deepEqual([p.hp,p.bloodPower,p.used.bloodPrice],[9,4,true]);
  assert.equal(c.sacrificeBonus(p),4);
  p.tiger=true;
  assert.equal(c.sacrificeBonus(p),0);
});

test('la adaptación gratuita respeta una vez por forma o una sola transformación',()=>{
  const {context:c,hero:p}=fixture();
  p.talents=['adaptation'];
  assert.equal(c.adaptationFree(p,'bird'),true);
  p.adapted=['tiger'];
  assert.equal(c.adaptationFree(p,'bird'),false);
  p.talents=['adaptation2'];
  assert.equal(c.adaptationFree(p,'bird'),true);
  assert.equal(c.adaptationFree(p,'tiger'),false);
  assert.equal(c.adaptationFree(p,'heal'),false);
});

test('Enredadera atrae a ambos y conserva la hemorragia por cada casilla',()=>{
  const {context:c,calls,hero:p,enemy:t}=fixture();
  c.pullVines(p,t);
  assert.deepEqual([p.x,t.x],[3,4]);
  assert.deepEqual(calls,[['bleed','p0',1],['bleed','p0',1],['travel','e0',1]]);
});

test('Enredadera mueve solo al objetivo si el lanzador está anclado',()=>{
  const {context:c,hero:p,enemy:t}=fixture();
  p.root=1;
  c.pullVines(p,t);
  assert.deepEqual([p.x,t.x],[1,2]);
});

test('Zarza ardiente consume las parras en rango I y conserva las de rango II',()=>{
  const {context:c,calls,hero:p,enemy:t}=fixture();
  p.talents=['burnBriar'];
  t.bindingVines={[p.id]:2};
  c.igniteVines(p,t);
  assert.equal(t.hp,12);
  assert.equal(t.bindingVines[p.id],undefined);
  assert.deepEqual(t.briarFire[p.id],{turns:2,power:3});
  t.bindingVines[p.id]=2;
  p.talents=['burnBriar2'];
  c.igniteVines(p,t);
  assert.equal(t.hp,12);
  assert.equal(t.bindingVines[p.id],2);
  assert.equal(calls.length,2);
});

test('Herbal exige Voluntad disponible sin consumirla y se marchita una sola vez',()=>{
  const {context:c,hero:p}=fixture();
  p.learned.herbal=2;
  c.radiantAct(p,'herbal',null,2,1);
  const f=c.activeHerbal(p);
  assert.equal(f.hp,4);
  p.fv=1;
  assert.equal(c.maintainHerbal(p),0);
  assert.equal(p.fv,1);
  p.fv=0;
  assert.equal(c.maintainHerbal(p),1);
  assert.equal(f.hp,0);
  assert.equal(c.maintainHerbal(p),0);
});

test('la distancia del vínculo de Herbal ignora transformación y consulta la campaña vigente',()=>{
  const {context:c,hero:p}=fixture();
  p.wolf=true;
  p.learned.herbal=2;
  assert.equal(c.herbalLimit(p),6);
  c.radiantAct(p,'herbal',null,8,1);
  const f=c.activeHerbal(p);
  c.enforceHerbalLinks();
  assert.equal(f.hp,0);
  c.state={phase:'battle',fam:[],party:[p],log:[]};
  assert.equal(c.activeHerbal(p),undefined);
});

test('Fotosíntesis restaura a distancia uno y se detiene al máximo de FV',()=>{
  const {context:c,hero:p}=fixture();
  p.talents=['photosynthesis'];
  c.radiantAct(p,'herbal',null,2,1);
  assert.equal(c.photosynthesisStart(p),1);
  p.fv=8;
  assert.equal(c.photosynthesisStart(p),0);
  p.fv=1;p.x=5;
  assert.equal(c.photosynthesisStart(p),0);
});

test('Última flor cura a los aliados cercanos exactamente una vez',()=>{
  const {context:c,hero:p}=fixture();
  p.talents=['lastflower2'];
  const f={id:'fherbp0',owner:p.id,herbal:true,hp:0,x:2,y:1};
  assert.equal(c.lastFlower(f),4);
  assert.equal(p.hp,16);
  assert.equal(c.lastFlower(f),0);
  assert.equal(p.hp,16);
});

test('Territorio salvaje limita las intercepciones por ronda',()=>{
  const {context:c,hero:p}=fixture();
  p.talents=['territory'];p.bear=true;
  const f={owner:p.id,herbal:true,hp:4,x:2,y:1};
  assert.equal(c.territoryIntercept(f),p);
  assert.equal(c.territoryIntercept(f),f);
  c.state.round++;
  assert.equal(c.territoryIntercept(f),p);
});

test('Purificación restaura el contexto del lanzamiento incluso tras un fallo',()=>{
  const {context:c,hero:p,enemy:t}=fixture();
  p.talents=['holyjudgment'];p.learned={spiral:1,expiation:1};p.castBonus=3;p.casting='spiral';
  c.hurt=()=>{assert.equal(p.casting,'expiation');assert.equal(p.castBonus,0);throw Error('fallo');};
  assert.throws(()=>c.holyJudgment(p,t),/fallo/);
  assert.deepEqual([p.casting,p.castBonus,p.judgmentUsed,t.expiated],['spiral',3,true,true]);
});

test('el sobreesfuerzo acumula sufrimiento por cada unidad en su orden histórico',()=>{
  const {context:c,hero:p}=fixture();
  p.hp=20;p.burnDue=1;p.burnUnits=2;
  assert.equal(c.applyRadiantBurn(p),9);
  assert.deepEqual([p.hp,p.burnPain,p.burnCasts,p.burnDue,p.burnUnits],[11,2,2,0,0]);
});

test('Masoquismo II convierte los dos primeros sobreesfuerzos y el tercero es letal',()=>{
  const {context:c,hero:p}=fixture();
  p.talents=['masochism2'];p.burnDue=1;p.burnUnits=3;
  assert.match(c.burnText(p,3),/muerte instantánea/);
  assert.equal(c.applyRadiantBurn(p),21);
  assert.deepEqual([p.hp,p.burnPain,p.burnCasts],[0,7,3]);
});

test('Furia pierde su efecto si el enemigo no tiene aliados vivos',()=>{
  const {context:c,enemy:t}=fixture();
  t.fury=true;
  c.furyTurn(t);
  assert.equal(t.fury,false);
});

test('Licantropía activa ambas formas y conserva el plazo de dos turnos',()=>{
  const {context:c,hero:p}=fixture();
  c.ultimateAct(p,'wolf');
  assert.deepEqual([p.ultUsed,p.wolf,p.tiger,p.bear,p.wolfTurns,p.subtle],[true,true,true,true,2,false]);
});

test('Maestría reevalúa cada PS, sortea empates y nunca revive ni excede el máximo',()=>{
  const {context:c,hero:p}=fixture();
  p.hp=20;
  const a={id:'p1',name:'A',hp:5,x:2,y:1},b={id:'p2',name:'B',hp:5,x:2,y:2},
    dead={id:'p3',name:'C',hp:0,x:1,y:2};
  c.state.party.push(a,b,dead);
  assert.equal(c.masteryStart(p),2);
  assert.deepEqual([a.hp,b.hp,dead.hp],[6,6,0]);
  a.hp=19;b.hp=20;
  assert.equal(c.masteryStart(p),1);
  assert.equal(a.hp,20);
});
