import test from 'node:test';
import {createRequire} from 'node:module';
import {ENEMY_ARM} from '../../js/data/armor.mjs';
import {createCombatSession} from '../helpers/combat-session.mjs';
import {createJsonArrayDigest} from '../helpers/json-array-digest.mjs';

const require = createRequire(import.meta.url);

test("checks57", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
{
Math.random=()=>0.5;
const assert=require('assert'),rand=Math.random;
let stored;session.localStorage.getItem=()=>stored;session.localStorage.setItem=(k,v)=>stored=v;
session.draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
session.start();session.newEncounter();
const p=session.state.party[0];
function make57(cls,role='centinela',level=5){
 const e={id:'e'+session.state.enemies.length,x:8,y:1+session.state.enemies.length,...session.profile50(role,cls),aberration:true};
 session.generate52(e,level);session.state.enemies.push(e);return e
}
session.state.enemies=[];session.state.walls=[];
const b=make57('barbaro'),c=make57('barbaro','duelista',7),a=make57('arcanista','zahori',10),d=make57('aruspice'),u=make57('evocador'),h=make57('encantador','auxiliar',10);
const before=u.armorDur;session.init57();session.init57();
assert.equal(u.armorDur,before+2);assert.equal(u.resist57,3);assert.equal(session.aura57(),5);
Object.assign(a,{critEvery44:1,cunning:500,weapon57:200,stun:1});
Object.assign(p,{hp:80,saves:2,armor:200,armorDur:9,shield:50});
const fv=a.fv;session.enemies51([a]);assert.equal(a.fv,fv);assert.equal(p.hp,70);assert.equal(p.armorDur,8);assert.equal(p.saves,2);
p.divine31=true;session.start57(a);assert.equal(p.hp,70);delete p.divine31;
c.hp=0;assert.equal(session.aura57(),2);b.fv=0;assert.equal(session.aura57(),0);b.fv=3;assert.equal(session.aura57(),0);
d.hp-=8;b.hp=1;session.start57(d);assert.equal(b.hp,6);b.hp=b.max;session.start57(d);assert.equal(d.hp,d.max-3);
Object.assign(u,{saves:0,offhand:'none',armor:0,protection53:0});assert.equal(session.damage(u,9),6);
session.state.enemies=[h];h.armor=0;h.armorDur=0;const mana=h.fv;session.start57(h);session.start57(h);
assert.equal(h.armor,2);assert.equal(h.armorDur,3);assert.equal(session.attack57(h),h.dmg+5);assert.equal(h.fv,mana);
h.armor=h.armorDur=0;session.start57(h);assert.equal(h.armor,2);assert.equal(h.armorDur,3);
console.log('Fixed missiles, stacked auras, heal, protection, enchantment OK');
for(const [role,[school,name]] of Object.entries(session.specs57)){
 for(const level of [1,2,9,10]){
 session.state.enemies=[];const m=make57('conjurador',role,level);
 session.init57();session.order51();let q=session.state.enemies[1];assert.equal(session.distance(m,q),1);assert.equal(m.school57,school);assert(q.name.startsWith(name));
 assert.equal(q.hp,1+Math.ceil(level/2));assert.equal(q.dmg,1+Math.floor(level/2));assert.equal(session.enemyBudget33(q),1);
 const pos=session.state.timeline51.findIndex(t=>t.id===m.id);assert.equal(session.state.timeline51[pos+1].id,q.id);
 assert(!session.normEnemyCast(q));assert(session.roster50().includes(name));
 m.hp=0;session.release57();assert(!session.alive(q))
 }}
console.log('All 24 pet configurations OK');
Math.random=()=>0.2;
session.state.stage=0;session.newEncounter();Math.random=rand;
assert(session.state.enemies.some(t=>t.pet57));assert(session.validImport(JSON.parse(stored)));const game=session.load();assert.equal(game.enemies.length,2);
session.endTurn();assert(session.state.round===2||session.state.phase!=='battle');
console.log('Campaign spawn, import, persistence and turn OK')
}
 } finally { Math.random = previousRandom; }
});

test("regression26", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const assert=require('node:assert/strict');
 const hash=require('node:crypto').createHash('sha256');
 const previous=Math.random;
 let seed=2601,calls=0,count=0;
 Math.random=()=>{
  calls++;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 };
 try{
  for(const cls of Object.keys(session.colors50))for(const role of Object.keys(session.types50)){
   if((role==='mistico')!==(cls==='mistico'))continue;
   for(const level of [1,3,4,5,6,7,9,10,12,13,15,20,100]){
    const e={...session.profile50(role,cls),level,master57:cls!=='mistico',fv:3,maxFV:6};
    session.learnEnemySkills(e);
    hash.update(JSON.stringify([calls,e])+'\n');
    count++;
    const loaded=JSON.parse(JSON.stringify(e)),before=calls;
    session.learnEnemySkills(loaded);
    assert.deepEqual(loaded,e);
    assert.equal(calls,before);
   }
  }
 }finally{Math.random=previous}
 assert.equal(count,481);
 assert.equal(calls,1421);
 // Referencia obtenida con el motor 2.5 antes de mover el aprendizaje.
 assert.equal(hash.digest('hex'),'b82a728e5a033279f8cf1b6bd573ee14e9412e3d9e846265751f85b2a99520a1');
 console.log('Fase 2.6: 481 perfiles por nivel, 1421 tiradas y recargas sin nuevos sorteos OK');
 } finally { Math.random = previousRandom; }
});

test("regression25", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const assert=require('node:assert/strict');
 const previous=Math.random;
 const hash=require('node:crypto').createHash('sha256');
 let seed=250041,calls=0,count=0;
 Math.random=()=>{
  calls++;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 };
 // Mismas tiradas que en 2.4. Incluir el consumo acumulado después de cada generación.
 function record(value){hash.update(JSON.stringify([calls,value])+'\n')}
 try{
  for(const role of Object.keys(session.types50))for(const cls of Object.keys(session.colors50)){
   if((role==='mistico')!==(cls==='mistico')){
    assert.throws(()=>session.profile50(role,cls),/Combinación enemiga inválida/);
    continue;
   }
   for(const level of [1,4,5,13,32,100]){
    const e={...session.profile50(role,cls),aberration:level!==13};
    session.generate52(e,level);
    assert(session.valid52(e));
    assert(session.valid52(JSON.parse(JSON.stringify(e))));
    record(e);
    count++;
   }
  }
  for(const stage of [0,1,2,3])for(const size of [2,3,7]){
   session.state={party:[{level:1},{level:stage*4+1}]};
   const group=Array.from({length:size},(_,i)=>({id:'e'+i,name:'Jefe',aberration:i!==0}));
   session.assignEnemies50(group,stage);
   assert(group.every(e=>session.valid52(e)));
   record(group);
  }
 }finally{Math.random=previous}
 assert.equal(count,222);
 assert.equal(calls,2245);
 assert.equal(hash.digest('hex'),'d2b98bb6d636bcc7b5fdbcbc090cc4c9965e400825df068bd429412f9ebd6fab');
 // La fuente explícita debe controlar también el equipo y las tiradas de munición.
 const sample=()=>{
  const e=session.enemyGeneration.profile50('hostigador','arcanista',session.C);
  session.enemyGeneration.generate52(e,13,session.enemyRules,()=>0.72);
  return e;
 };
 try{
  Math.random=()=>{throw Error('Se ignoró la fuente aleatoria inyectada')};
  const e=sample();
  assert.deepEqual(e,sample());
  assert(session.enemyGeneration.valid52(e,session.strengthUsed));
  assert(!session.valid52({...e,ammo52:'inexistente'}));
  assert(!session.valid52({...e,gear:{...e.gear,medallion56:e.strength+1}}));
 }finally{Math.random=previous}
 console.log('Fase 2.5: 222 enemigos y 12 grupos idénticos a 2.4, 2245 tiradas OK');
 } finally { Math.random = previousRandom; }
});

test("checksEnemy58", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
{
const assert=require('assert'),rand=Math.random;
let count=0;session.state={acZones:[],party:[],enemies:[],fam:[]};
for(const role of Object.keys(session.types50))for(const cls of Object.keys(session.colors50)){
 if((role==='mistico')!==(cls==='mistico'))continue;
 for(const n of [1,2,3,4,5,7,8,9,10,12,13,16,17,20,21,24,32,100]){
  for(const r of [0,.999999,.14999,.15]){
   Math.random=()=>r;
   const e=session.profile50(role,cls);
   session.generate52(e,n);
   assert(session.valid52(e));assert(session.strengthUsed(e)<=e.strength);assert(session.weaponClassOK({cls},e.weapon));
   const dev=role==='devastador',duel=role==='duelista',cent=role==='centinela',host=role==='hostigador',aux=role==='auxiliar',mage=role==='zahori';
   assert.equal(e.hp,Math.round((4+2*n+Math.floor(r*5))*session.hp52[role]/100)+(cent?2*n:Math.floor(e.versatility53/3)));
   assert.equal(e.maxFV,2+Math.floor(r*(n+1))+(aux?n:0)+Math.floor(e.cunning/5));
   assert.equal(e.agility,n-1+Math.floor(r*4)+(duel?Math.floor(n/2):0));
   assert.equal(e.maxActions,1+Math.floor(e.agility/7)+Number(n>=5&&r<0.15));
   assert.equal(session.enemyMove(e),(duel?3:2)+Math.floor(e.agility/3)+Math.floor(e.versatility53/4));
   assert.equal(e.saves,Math.floor(e.dex53/10));
   assert.equal(e.strength,Math.floor(r*Math.max(1,n-1))+(dev?n:0));
   assert.equal(e.cunning,Math.floor(r*(n+1))+(mage?n:0));
   assert.equal(e.spell53,aux?Math.floor(n/4):0);
   assert.equal(e.regen53,mage?Math.floor(n/4):aux?Math.floor(n/3):0);
   assert.equal(e.protection53,cent?Math.floor(n/4):0);
   if(host)assert.equal(session.enemyRange(e),3+Math.floor(n/5));
   const close=e.range===1;
   assert.equal(e.dmg,1+Math.floor((n-1)/2)+session.scaleArm(session.WEAP[e.weapon][1]+(session.offhandItem(e).knifeBonus||0)+Math.floor(e.strength/3),close)+(session.THROW_ITEMS[e.ammo52]?.bonus||0)+((duel?Math.floor(n/3):0)+Math.floor(e.versatility53/3)));
   assert.equal(session.attack57(e)-session.attack57(e,true),Math.floor(e.dex53/2));assert.equal(e.armorDur,ENEMY_ARM[e.gear.armor].dur?ENEMY_ARM[e.gear.armor].dur+Math.floor(e.agility/5):0);count++
  }
 }
}
Math.random=rand;
console.log(count,'configuraciones de enemigos OK');
}
 } finally { Math.random = previousRandom; }
});

test("radianciaEnemiga", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const assert=require('node:assert/strict');Math.random=()=>.5;
 session.draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
 session.start();session.newEncounter();const p=session.state.party[0];session.state.enemies=[];session.state.walls=[];Object.assign(p,{hp:500,x:1,y:1});p.attrs[4]=100;
 function make(role,n=13){const e={id:'e'+session.state.enemies.length,x:2,y:1,...session.profile50(role,'aruspice'),aberration:true};session.generate52(e,n);session.state.enemies.push(e);session.init57();return e}
 const ultimate61={centinela:'wolf',devastador:'bloodcorrupt',duelista:'wolf',hostigador:'bloodcorrupt',zahori:'corona',auxiliar:'corona'};
 for(const role of Object.keys(session.pools61)){
 for(const n of [1,3,4,6,7,9,10,12,13,16]){
 session.state.enemies=[];const e=make(role,n),s=e.rad61.skills;
 assert.equal(new Set(s).size,Math.min(5,Math.ceil(n/3))+(role==='hostigador'?1:0));
 assert.ok(!s.includes('scratch')||s.includes('tiger'));
 Math.random=()=>.099;delete e.rad61;session.enemyRepertoires.learnRadiance(e);Math.random=()=>.5;
 assert.equal(e.rad61.skills.includes(ultimate61[role]),false);
 e.hp-=2;e.fv=0;session.start57(e);assert.equal(e.hp,e.max-2+Math.min(n,2));assert.equal(e.fv,0);
 session.order51();e.maxFV=e.fv=50;e.maxActions=3;p.hp=500;session.enemies51([e]);assert.ok(Number.isFinite(p.hp));
 }
 session.state.enemies=[];const e=make(role);session.order51();session.state.active=0;
 e.fv=100;p.hp=500;
 for(const k of e.rad61.skills){
 assert.ok(session.S[k]||['deer','knives61'].includes(k),k);
 if(k==='deer')continue;
 const target=['heal','seed','rejuvenate','thorns','herbal'].includes(k)?e:p;
 assert.ok(session.cast61(e,k,target),k);assert.ok(!session.cast61(e,k,target));assert.ok(Number.isFinite(p.hp),k)
 }
 session.start61(e);assert.ok(!session.cast61(e,ultimate61[role],p));
 }
 console.log('Radiancia enemiga OK · 60 encuentros y seis repertorios')
 } finally { Math.random = previousRandom; }
});

test("escuelas", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const assert=require('node:assert/strict');Math.random=()=>.5;
 session.draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
 session.start();session.newEncounter();const clean=JSON.stringify(session.state);
 function make(role,c,n,x=2){
  const e={id:'e'+session.state.enemies.length,x,y:1,...session.profile50(role,c),aberration:true};
  session.generate52(e,n);session.state.enemies.push(e);session.init57();return e
 }
 function setup62(role,c,n){
  session.state=JSON.parse(clean);session.state.enemies=[];session.state.walls=[];session.state.active=0;
  const p=session.state.party[0];Object.assign(p,{hp:500,x:1,y:1,armorDur:4});p.attrs[4]=100;
  const e=make(role,c,n);session.order51();return [e,p]
 }
 let runs=0,casts=0,all=new Set(),done=new Set();
 for(const c of Object.keys(session.decks62))for(const role of Object.keys(session.types50).slice(0,6)){
  for(const n of [1,3,4,5,6,7,9,10,12,13,15,20]){
   const [e,p]=setup62(role,c,n),r=e.ai62;
   assert.equal(new Set(r.skills).size,Math.min(5,Math.ceil(n/3)));
   assert(!r.skills.some(session.isUlt));assert.equal(!!r.rank,n>=5);
   if(role==='zahori'&&c==='encantador')assert.equal(r.skills[0],'pulse');
   const save=JSON.parse(JSON.stringify(session.state));assert(session.validImport(save));assert.deepEqual(session.initState(save).enemies[0].ai62,r);
   for(let j=0;j<3&&session.alive(p)&&session.alive(e);j++){
    session.enemies51([e]);session.beginHero62(p);session.endHero62(p);session.end62(e);assert(Number.isFinite(p.hp)&&Number.isFinite(e.hp)&&e.fv>=0);session.roster50()
   }
   runs++
  }
  for(const k of setup62(role,c,15)[0].ai62.skills){
   all.add(k);const [e,p]=setup62(role,c,15);const a=make('centinela','aruspice',5,3);
   a.hp=1;e.hp=Math.floor(e.max/2);e.maxFV=e.fv=30;p.attrs[1]=15;p.embedded62=1;
   if(!session.close62.has(k)&&!['prepare','berserk','baFury'].includes(k))e.x=4;
   if(k==='evraise')a.hp=0;
   if(k==='baExecute')p.hp=2;
   if(k==='evimpact')p.res62=3;
   if(k==='intervene')a.x=2;
   if(k==='acTeleport'&&e.archetype==='hostigador')e.x=2;
   if(k==='evpath')e.x=5;
   session.order51();session.start62(e);
   if(k==='evpath'&&e.ghost62){assert(!session.cast62(e,p,k,{left:5}));session.start62(e)}
   if(session.cast62(e,p,k,{left:5,basic:0})){casts++;done.add(k);assert(e.ai62.used.includes(k))}else console.log('faltó',role,k)
   session.start62(e);session.end62(e);session.beginHero62(p);session.roster50();
   assert(Number.isFinite(p.hp)&&Number.isFinite(e.hp),k)
  }
 }
 const [old]=setup62('centinela','aruspice',15);old.rad61.skills.push('wolf');old.rad61.form='wolf';
 const migrated=session.initState(JSON.parse(JSON.stringify(session.state))).enemies[0];assert(!migrated.rad61.skills.some(session.isUlt)&&!migrated.rad61.form);
 console.log('Perfiles',runs,'lanzamientos',casts,'técnicas',done.size,'pendientes',[...all].filter(k=>!done.has(k)));
 assert.equal(done.size,all.size);assert.equal(casts,120)
 } finally { Math.random = previousRandom; }
});

test("turnos62", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const assert=require('node:assert/strict');
 let seed=19;Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
 session.draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
 session.start();session.newEncounter();const clean=JSON.stringify(session.state);
 for(const cls of Object.keys(session.decks62))for(const role of Object.keys(session.types50).slice(0,6)){
  session.state=JSON.parse(clean);session.state.enemies=[];session.state.walls=[];session.state.active=0;
  const p=session.state.party[0];Object.assign(p,{hp:200,x:1,y:1});p.attrs[4]=100;
  for(let i=0;i<2;i++){
   const e={id:'e'+i,x:3+i,y:1,...session.profile50(i?'auxiliar':role,cls),aberration:true};
   session.generate52(e,15);session.state.enemies.push(e);session.init57()
  }
  session.order51();
  for(let i=0;i<4&&session.state.phase==='battle';i++){
   session.endTurn();session.render();if(session.state.phase==='battle'){assert(session.validImport(JSON.parse(JSON.stringify(session.state))),cls+' '+role);assert(Number.isFinite(p.hp))}
  }
 }
 console.log('24 combates con iniciativa, interfaz simulada y guardados OK')
 } finally { Math.random = previousRandom; }
});

test("conjuradores63", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const assert=require('node:assert/strict');let seed=111;
 Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
 session.draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
 session.start();session.newEncounter();const clean=JSON.stringify(session.state);
 function setup63(role,n){
  session.state=JSON.parse(clean);session.state.enemies=[];session.state.walls=[];session.state.active=0;
  const p=session.state.party[0];Object.assign(p,{hp:200,x:1,y:1,armorDur:4});p.attrs[4]=100;
  const e={id:'e0',x:3,y:1,...session.profile50(role,'conjurador'),aberration:true};
  session.generate52(e,n);session.state.enemies.push(e);session.init57();session.order51();return [e,p,session.state.enemies[1]]
 }
 let runs=0,casts=0;
 for(const [role,{talent:name,cap,skills:ids}] of Object.entries(session.schools63)){
  for(const n of [1,3,4,5,6,7,9,10,12,13,15,20]){
   const [e,p,pet]=setup63(role,n),r=e.ai62;
   assert.equal(r.skills[0],ids[0]);assert.equal(r.rank,Math.min(cap,Math.floor(n/5)));
   assert.equal(new Set(r.skills).size,Math.min(5,Math.ceil(n/3)));assert(!r.skills.some(session.isUlt));
   const saved=JSON.parse(JSON.stringify(session.state));delete saved.enemies[0].ai62;
   assert.equal(session.initState(saved).enemies[0].ai62.skills[0],r.skills[0]);
   for(let j=0;j<4&&session.state.phase==='battle';j++){
    session.endTurn();session.render();if(session.state.phase==='battle')assert(session.validImport(JSON.parse(JSON.stringify(session.state))),role+' '+n)
   }
   runs++
  }
  for(const k of ids){
   const [e,p,pet]=setup63(role,15);e.fv=e.maxFV=30;
   if(k!=='surf'){p.x=2;p.y=1;if(pet.x===2&&pet.y===1)pet.y=2}
   p.burn62={n:1,left:2};p.marks63=1;p.baReady=k==='purge';
   assert(session.cast63(e,p,k,{left:3}),k);assert(!session.cast63(e,p,k,{left:3}));casts++;
   session.start62(e);session.beginHero62(p);session.endHero62(p);assert(Number.isFinite(p.hp));assert(session.validImport(JSON.parse(JSON.stringify(session.state))),k)
  }
 }
 for(const n of [1,5,10,15]){
  const [e,p]=setup63('auxiliar',n);e.fv=40;const cap=Math.min(3,1+Math.floor(n/5));
  for(let i=0;i<cap;i++){session.start62(e);assert(session.cast63(e,p,'summondemon',{left:1}))}
  session.start62(e);assert(!session.cast63(e,p,'summondemon',{left:1}));assert.equal(session.child63(e,'demon').length,cap);
  assert.equal(session.child63(e,'demon')[0].dmg,n>=15?2:1);e.hp=0;session.release57();assert(!session.state.enemies.some(session.alive))
 }
 const [e,p]=setup63('devastador',15);e.fv=20;
 for(let i=0;i<3;i++){session.start62(e);assert.equal(session.cast63(e,p,'hydrahead',{left:1}),i<2)}
 assert(session.child63(e,'head').every(a=>session.enemyMove(a)===0));
 const [m,h,bear]=setup63('centinela',15);assert.equal(session.guard63(m),2);assert.equal(session.guard63(bear),2);bear.hp=0;assert.equal(session.guard63(m),0);
 const [aux,target,monster]=setup63('auxiliar',15);
 const foreign={...monster,id:'eForeign',pet57:'zahori',owner57:'eOther',dmg:15,x:4,y:1};session.state.enemies.push(foreign);
 assert(session.cast63(aux,target,'unstablemutation',{left:1}));assert.equal(foreign.dmg,17);
 for(let i=0;i<3;i++)session.start63(foreign);assert.equal(foreign.dmg,15);
 session.after62(foreign,target,1);assert.equal(target.burn62.left,2);
 const [hunter,victim,bug]=setup63('hostigador',15);session.after62(bug,victim,1);assert.equal(victim.venom63.n,3);
 assert(session.cast63(hunter,victim,'parasite',{left:1}));victim.hp=0;session.release57();session.release57();assert.equal(session.child63(hunter,'bug').length,1);
 const [summoner,tg]=setup63('auxiliar',15);summoner.fv=session.S.summondemon[3];assert(!session.cast63(summoner,tg,'summondemon',{left:1}));
 console.log('Zahoríes',runs,'encuentros,',casts,'técnicas, Legión, cabezas y oso OK')
 } finally { Math.random = previousRandom; }
});

test("equivalenciaIA31", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const crypto=require('node:crypto');
 let seed=1931;
 let randomCalls=0;
 const rolls=[];
 const snapshots=createJsonArrayDigest();
 const unchanged=createJsonArrayDigest();
 const withoutRage=(k,v)=>["baIraPoints","baIraReactiveUsed"].includes(k)?undefined:v;

 Math.random=()=>{
  seed=seed*16807%2147483647;
  randomCalls++;
  const value=seed/2147483647;
  rolls.push(value);
  return value
 };

 session.draft=[{
  name:'Lucas',
  cls:'barbaro',
  attrs:[5,0,0,0,0,0,0,0,0,0],
  level:1,
  portrait:1,
  weapon:0,
  gear:{armor:1},
  offhand:'none',
  learned:{charge:1},
  talents:['baIra']
 }];

 session.start();
 session.newEncounter();
 const clean=JSON.stringify(session.state);

 const classes=[
  ...new Set([
   'aruspice',
   ...Object.keys(session.decks62),
   'conjurador'
  ])
 ];

 for(const cls of classes){
  for(const role of Object.keys(session.types50).slice(0,6)){
   for(const level of [1,5,10,15,20]){
    session.state=JSON.parse(clean);
    session.state.enemies=[];
    session.state.walls=[];
    session.state.active=0;

    const p=session.state.party[0];
    Object.assign(p,{hp:500,x:1,y:1});
    p.attrs[4]=100;

    for(let i=0;i<2;i++){
     const e={
      id:'e'+i,
      x:3+i,
      y:1,
      ...session.profile50(i?'auxiliar':role,cls),
      aberration:true
     };
     session.generate52(e,level);
     session.state.enemies.push(e);
     session.init57()
    }

    session.order51();

    for(let turn=0;turn<4&&session.state.phase==='battle';turn++){
     const before=randomCalls;
     session.endTurn();

     const snapshot={
      cls,role,level,turn,
      randomCalls:randomCalls-before,
      state:session.state
     };
     // La serialización ocurre antes del turno siguiente; no se conserva un clon por estado.
     snapshots.append(JSON.stringify(snapshot));
     unchanged.append(JSON.stringify(snapshot,withoutRage))
    }
   }
  }
 }

 const hash=value=>crypto
  .createHash('sha256')
  .update(JSON.stringify(value))
  .digest('hex');
const assert=require('node:assert/strict');

// Nueva referencia: los enemigos pueden rodear unidades cuando no hay una casilla más cercana.
// Comparada con la base: primera divergencia en la Bestia del caos, nivel 1, sin cambios de tiradas.
// Se excluyen los campos de Ira.
assert.equal(unchanged.finish(),"d125fdd63a3f9f2acedfaf754ada315909b19b6242cc882d7665838c2002f215");
assert.equal(snapshots.count,711);
assert.equal(randomCalls,6487);

assert.equal(
 hash(rolls),
 'bca4431c19c6f2be2a53841af9e57c1636959e3e7471bd1367bd1b958312c9b2'
);

assert.equal(
 snapshots.finish(),
 '34eddd5cb7a2e66834e96ca7345767b4ac1d63c98e68c615fd6c3069fdea2bb7'
);

console.log('Fase 3.1: IA enemiga, 711 estados (salvo Ira) y 6487 tiradas: referencia de progresión OK');
 } finally { Math.random = previousRandom; }
});

test("equivalenciaTurnos32", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const crypto=require('node:crypto');
 const originalRandom=Math.random;
 let seed=1932;
 let randomCalls=0;
 const rolls=[];
 const snapshots=createJsonArrayDigest();
 const unchanged=createJsonArrayDigest();
 const withoutRage=(k,v)=>["baIraPoints","baIraReactiveUsed"].includes(k)?undefined:v;

 Math.random=()=>{
  seed=seed*16807%2147483647;
  randomCalls++;
  const value=seed/2147483647;
  rolls.push(value);
  return value
 };

 try{
  const classes=Object.keys(session.C);

  for(const size of [1,2,3,4]){
   for(const level of [1,5,10,20]){
    for(let offset=0;offset<classes.length;offset++){
     session.draft=Array.from({length:size},(_,i)=>({
      name:'Heroe '+(i+1),
      cls:'barbaro',
      attrs:[5,0,0,0,0,0,0,0,0,0],
      level,
      portrait:1,
      weapon:0,
      gear:{armor:1},
      offhand:'none',
      learned:{charge:1},
      talents:['baIra']
     }));

     session.start();
     if(!session.state||session.state.phase!=='camp'){
      throw new Error('No se pudo inicializar el grupo')
     }

     session.state.party.forEach((p,i)=>{
      p.cls=classes[(offset+i)%classes.length];
      p.level=level;
      if(p.cls!=='barbaro'){
       p.learned={};
       p.talents=[]
      }
     });

     session.newEncounter();

     if(session.state.phase!=='battle')continue;

     const clean=JSON.stringify(session.state);

     for(const scenario of ['normal','empate','caido','heredado']){
      session.state=JSON.parse(clean);

      if(scenario==='empate'){
       for(const p of session.state.party)p.attrs[1]=0;
       for(const e of session.state.enemies)e.agility=0
      }

      if(scenario==='caido'&&size>1){
       session.state.party[size-1].hp=0
      }

      session.order51();

      if(scenario==='heredado'){
       delete session.state.timeline51;
       session.state.legacy51=true
      }

      session.state.active=session.state.order.findIndex(id=>
       session.alive(session.state.party.find(p=>p.id===id))
      );

      for(let turn=0;turn<8&&session.state.phase==='battle';turn++){
       const before=randomCalls;
       const actor=session.current()?.id;

       session.endTurn();

       const snapshot={
        size,level,offset,scenario,turn,actor,
        randomCalls:randomCalls-before,
        state:session.state
       };
       snapshots.append(JSON.stringify(snapshot));
       if(!snapshot.state.party.some(p=>p.cls==='evocador')){
        unchanged.append(JSON.stringify(snapshot,withoutRage))
       }
      }
     }
    }
   }
  }

  const hash=value=>crypto.createHash('sha256')
   .update(JSON.stringify(value)).digest('hex');

  const assert=require('node:assert/strict');
  // Referencia tras reorientar acciones cuando cae el objetivo: comparada con la base,
  // la primera divergencia es el Teurgo que mata a Heroe 1 y lanza Enredadera a Heroe 2.
  // Las rondas y tiradas posteriores varían por las nuevas decisiones.
  assert.equal(unchanged.finish(),"e4009b535f63f3e2a8d2958b4fc22e74f1624d68eef68aefbbc68adcc6077b41");
  assert.equal(snapshots.count,1104);
  assert.equal(randomCalls,5055);
  assert.equal(hash(rolls),'0dd2a08f4ff3e978da23194d5e90ba0b6439fdbcbc3f071b9d092a1f70e8a38b');
  assert.equal(snapshots.finish(),'79ad90829dcf7ab770daef25a9caca807d1ce499ab0360e25f89d024032eab4d');
  console.log('Fase 3.2: turnos, 1104 estados y 5055 tiradas: referencia de progresión OK');
 }finally{
  Math.random=originalRandom
 }
 } finally { Math.random = previousRandom; }
});
