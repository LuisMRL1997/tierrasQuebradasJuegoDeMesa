// Ejecutar con node pruebas.cjs en la carpeta del juego.
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'index.html'),'utf8').split('<script>')[1].split('</script>')[0];
const juego=src.slice(0,src.lastIndexOf("$('#rulesBtn').onclick"));
const sim="const nodes={};function stub(){return new Proxy({innerHTML:'',style:{},dataset:{},querySelectorAll:()=>[],querySelector:()=>stub(),classList:{add(){},remove(){},toggle(){}}},{get(o,k){if(k===\"parentNode\"||k===\"parentElement\")return stub();return o[k]??(()=>{})}})}\nconst document={createElement:stub,querySelector:k=>nodes[k]??=stub(),querySelectorAll:()=>[]},window=globalThis,localStorage={getItem:()=>null,setItem(){}};\n";
function probar(fn){
 const test=fn.toString();
 new Function('require',sim+'\n'+juego+'\n'+test.slice(test.indexOf('{')+1,test.lastIndexOf('}')))(require)
}
probar(function checks58() {
{
const assert=require('assert').strict;
let p={id:'p0',name:'P',cls:'encantador',attrs:Array(10).fill(0),talents:[],learned:{pulse:1},weapon:0,level:5,hp:8,actions:10,fv:0,gear:{armor:1,relics:[]},x:1,y:1,inventory:{stone:3},used:{},attacks:0,talTurn:{},pain:{},saves:0,armorDur:1},t={id:'e0',name:'E',hp:10000,max:10000,range:2,x:1,y:2};
state={party:[p],order:['p0'],active:0,phase:'battle',enemies:[t],fam:[],walls:[],airZones:[],geysers:[],log:[],stage:1,round:1};
const F=Math.floor;
function zero(){p.attrs.fill(0)}
for(const cls in C){
 p.cls=cls;
 for(const w of [0,3]){
 p.weapon=w;zero();let b=getStats(p),stone=ammoDamage(p,'throwStone');
 for(let i=0;i<10;i++)for(let n=0;n<=31;n++){
 zero();p.attrs[i]=n;
 let a=getStats(p),u=(j,k)=>i===j?F(n/k):0;
 assert.equal(a.hp-b.hp,2*u(4,1)+u(6,3)+(cls==='conjurador'?u(8,3):0),cls+' '+i+' '+n);
 assert.equal(a.fv-b.fv,u(5,1)+u(3,5));assert.equal(a.regen,u(5,3));assert.equal(a.hpRegen,u(4,5));
 assert.equal(a.dur-b.dur,u(1,5));assert.equal(a.armor,b.armor);assert.equal(p.armorDur,1);
 assert.equal(a.move-b.move,u(1,3)+u(6,4));assert.equal(a.actions-b.actions,u(1,7));assert.equal(a.saves,u(9,10));
 assert.equal(a.crit-b.crit,u(7,1));assert.equal(a.critEvery,Math.max(4,7-u(7,10)));
 if(i!==8){assert.equal(a.dmg-b.dmg,u(6,3)+u(9,2)+(contactBasic(p)?u(0,3):0));assert.equal(ammoDamage(p,'throwStone')-stone,u(6,3)+u(9,2))}
 assert.equal(skill58(p,'pulse'),u(3,2)+u(6,3));assert.equal(skill58(p,'shout'),u(3,3)+u(6,3))
 }
 }
}
console.log('4480 threshold cases');
p.cls='encantador';p.weapon=0;zero();
function hit(k,fn){p.casting=k;p.attacks=0;const hp=t.hp;fn();return hp-t.hp}
function series(){return [hit('hit',()=>hurt(p,t,getStats(p).directBase,0,false)),ammoDamage(p,'throwStone'),hit('pulse',()=>shoot33(p,t,'pulse')),hit('shout',()=>hurt(p,t,2)),hit('maneuver',()=>hurt(p,t,ammoDamage(p,'throwStone',false),0,false,true)),hit('acSing',()=>acHit(p,t,3)),hit('charge',()=>hurt(p,t,physicalBase(p,true),0,false,true)),hit('acStar',()=>star58(p,t)),hit('turret',()=>turret58(p,t,round58(p,'throwStone')+1))]}
const base=series();p.attrs=[0,10,0,12,12,12,12,0,0,12];assert.deepEqual(series().map((v,i)=>v-base[i]),[10,10,10,8,8,8,10,0,0]);
p.hp=2;beginTurn(p);assert.equal(p.hp,4);assert.equal(p.fv,4);p.hp=getStats(p).hp-1;beginTurn(p);assert.equal(p.hp,getStats(p).hp);
p.saves=1;assert.equal(damage(p,10),0);assert.equal(p.saves,0);beginTurn(p);assert.equal(p.saves,0);
p.baOrch=3;assert.equal(getStats(p).fv,16);assert.equal(skill58(p,'pulse'),11);delete p.baOrch;
p.weapon32={master47:10};t.saves=2;t.initiative53=true;t.armor=8;let hp=t.hp;star58(p,t);assert.equal(t.hp,hp-1);assert.equal(t.saves,2);
t.armor=t.saves=0;assert.equal(turret58(p,t,4),4);
console.log('damage, turn, saves, temporary bonuses OK')
}

});
probar(function extra58() {
{
const assert=require('assert').strict;
Math.random=()=>0.5;
draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
start();let q=state.party[0];q.attrs[1]=20;q.attrs[9]=30;q.level=18;
newEncounter();assert.equal(q.saves,3);q.saves=1;q.armorDur=1;
const copy=o=>JSON.parse(JSON.stringify(o));
const x=copy(state);delete x.stats58;
assert(validImport(x));let g=initState(x);assert.equal(g.party[0].saves,2);assert.equal(g.party[0].armorDur,1);
assert(validImport(g));assert.equal(initState(copy(g)).party[0].saves,2);
q.attrs[1]=4;q.attrs[9]=9;q.saves=0;
const cap=getStats(q).dur;
apply41(q,()=>q.master37=5);assert.equal(getStats(q).dur,cap+1);assert.equal(q.armorDur,1);assert.equal(q.saves,0);
apply41(q,()=>q.armor32={k:'enSkill',n:1});assert.equal(q.saves,1);
damage(q,2);assert.equal(q.saves,0);apply41(q,()=>q.armor32={k:'enSkill',n:1});assert.equal(q.saves,0);
q.talents=['baReflex'];assert.equal(getStats(q).saves,2);
console.log('Migración, armadura, Superreflejos y encantamientos OK');
}

});
probar(function checks57() {
{
const assert=require('assert'),rand=Math.random;
let stored;localStorage.getItem=()=>stored;localStorage.setItem=(k,v)=>stored=v;
draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
start();newEncounter();
const p=state.party[0];
function make57(cls,role='centinela',level=5){
 const e={id:'e'+state.enemies.length,x:8,y:1+state.enemies.length,...profile50(role,cls),aberration:true};
 generate52(e,level);state.enemies.push(e);return e
}
state.enemies=[];state.walls=[];
const b=make57('barbaro'),c=make57('barbaro','duelista',7),a=make57('arcanista','zahori',10),d=make57('aruspice'),u=make57('evocador'),h=make57('encantador','auxiliar',10);
const before=u.armorDur;init57();init57();
assert.equal(u.armorDur,before+2);assert.equal(u.resist57,3);assert.equal(aura57(),5);
Object.assign(a,{critEvery44:1,cunning:500,weapon57:200,stun:1});
Object.assign(p,{hp:80,saves:2,armor:200,armorDur:9,shield:50});
const fv=a.fv;enemies51([a]);assert.equal(a.fv,fv);assert.equal(p.hp,70);assert.equal(p.armorDur,8);assert.equal(p.saves,2);
p.divine31=true;start57(a);assert.equal(p.hp,70);delete p.divine31;
c.hp=0;assert.equal(aura57(),2);b.fv=0;assert.equal(aura57(),0);b.fv=3;assert.equal(aura57(),0);
d.hp-=8;b.hp=1;start57(d);assert.equal(b.hp,6);b.hp=b.max;start57(d);assert.equal(d.hp,d.max-3);
Object.assign(u,{saves:0,offhand:'none',armor:0,protection53:0});assert.equal(damage(u,9),6);
state.enemies=[h];h.armor=0;h.armorDur=0;const mana=h.fv;start57(h);start57(h);
assert.equal(h.armor,2);assert.equal(h.armorDur,3);assert.equal(attack57(h),h.dmg+5);assert.equal(h.fv,mana);
h.armor=h.armorDur=0;start57(h);assert.equal(h.armor,2);assert.equal(h.armorDur,3);
console.log('Fixed missiles, stacked auras, heal, protection, enchantment OK');
for(const [role,[school,name]] of Object.entries(specs57)){
 for(const level of [1,2,9,10]){
 state.enemies=[];const m=make57('conjurador',role,level);
 init57();order51();let q=state.enemies[1];assert.equal(distance(m,q),1);assert.equal(m.school57,school);assert(q.name.startsWith(name));
 assert.equal(q.hp,1+Math.ceil(level/2));assert.equal(q.dmg,1+Math.floor(level/2));assert.equal(enemyBudget33(q),1);
 const pos=state.timeline51.findIndex(t=>t.id===m.id);assert.equal(state.timeline51[pos+1].id,q.id);
 assert(!normEnemyCast(q));assert(roster50().includes(name));
 m.hp=0;release57();assert(!alive(q))
 }}
console.log('All 24 pet configurations OK');
Math.random=()=>0.2;
state.stage=0;newEncounter();Math.random=rand;
assert(state.enemies.some(t=>t.pet57));assert(validImport(JSON.parse(stored)));const game=load();assert.equal(game.enemies.length,2);
endTurn();assert(state.round===2||state.phase!=='battle');
console.log('Campaign spawn, import, persistence and turn OK')
}

});
probar(function checksEnemy58() {
{
const assert=require('assert'),rand=Math.random;
let count=0;state={acZones:[],party:[],enemies:[],fam:[]};
for(const role of Object.keys(types50))for(const cls of Object.keys(colors50)){
 if((role==='mistico')!==(cls==='mistico'))continue;
 for(const n of [1,2,3,4,5,7,8,9,10,12,13,16,17,20,21,24,32,100]){
  for(const r of [0,.999999,.14999,.15]){
   Math.random=()=>r;
   const e=profile50(role,cls);
   generate52(e,n);
   assert(valid52(e));assert(strengthUsed(e)<=e.strength);assert(weaponClassOK({cls},e.weapon));
   const dev=role==='devastador',duel=role==='duelista',cent=role==='centinela',host=role==='hostigador',aux=role==='auxiliar',mage=role==='zahori';
   assert.equal(e.hp,Math.round((4+2*n+Math.floor(r*5))*hp52[role]/100)+(cent?2*n:Math.floor(e.versatility53/3)));
   assert.equal(e.maxFV,2+Math.floor(r*(n+1))+(aux?n:0)+Math.floor(e.cunning/5));
   assert.equal(e.agility,n-1+Math.floor(r*4)+(duel?Math.floor(n/2):0));
   assert.equal(e.maxActions,1+Math.floor(e.agility/7)+Number(n>=5&&r<0.15));
   assert.equal(enemyMove(e),(duel?3:2)+Math.floor(e.agility/3)+Math.floor(e.versatility53/4));
   assert.equal(e.saves,Math.floor(e.dex53/10));
   assert.equal(e.strength,Math.floor(r*Math.max(1,n-1))+(dev?n:0));
   assert.equal(e.cunning,Math.floor(r*(n+1))+(mage?n:0));
   assert.equal(e.spell53,aux?Math.floor(n/4):0);
   assert.equal(e.regen53,mage?Math.floor(n/4):aux?Math.floor(n/3):0);
   assert.equal(e.protection53,cent?Math.floor(n/4):0);
   if(host)assert.equal(enemyRange(e),3+Math.floor(n/5));
   const close=e.range===1;
   assert.equal(e.dmg,1+Math.floor((n-1)/2)+scaleArm(WEAP[e.weapon][1]+(offhandItem(e).knifeBonus||0),close)+(close?Math.floor(e.strength/3):0)+(THROW_ITEMS[e.ammo52]?.bonus||0)+((duel?Math.floor(n/3):0)+Math.floor(e.versatility53/3)));
   assert.equal(attack57(e)-attack57(e,true),Math.floor(e.dex53/2));assert.equal(e.armorDur,ARM[e.gear.armor].dur?ARM[e.gear.armor].dur+Math.floor(e.agility/5):0);count++
  }
 }
}
Math.random=rand;
console.log(count,'configuraciones de enemigos OK');
}
});
probar(function accionesFisicas(){
 const assert=require('node:assert/strict');
 render=()=>{};save=()=>{};
 const p={id:'p0',name:'Luis',cls:'encantador',attrs:[0,0,20,0,0,12,0,0,0,0],level:10,weapon:0,gear:{armor:1,relics:[]},hp:14,fv:12,actions:3,attacks:0,talents:[],talTurn:{},inventory:{stone:0},conjured:{},used:{},learned:{pulse:1,enLife:1,enCrit:1},x:1,y:1};
 const a={...p,id:'p1',x:3,attrs:zeroAttrs(),talents:[],cls:'aruspice',learned:{heal:1}};
 const e={id:'e0',name:'E',hp:1000,max:1000,x:1,y:2,range:1};
 state={party:[p,a],order:[p.id,a.id],active:0,phase:'battle',enemies:[e],fam:[],walls:[],airZones:[],geysers:[],log:[],stage:1,round:1};
 const go=(k,t)=>{selected=k;assert(valid(p,k,t.x,t.y),k);act(t.x,t.y)};
 p.actions=3;go('enLife',a);go('enCrit',a);go('enLife',a);
 assert.deepEqual([p.physical59||0,p.drive46||0],[0,0]);
 p.attrs[8]=6;beginTurn(p);p.actions=2;assert.equal(p.drive46,2);go('enCrit',p);assert.equal(p.drive46,2);assert.equal(p.physical59,0);
 beginTurn(p);assert.deepEqual([p.physical59,p.drive46],[1,1]);
 delete a.weapon32;delete a.armor32;delete p.weapon32;p.fv=12;p.actions=3;
 for(const [charges,gain,left] of [[2,0,2],[3,1,0],[5,1,2],[6,2,0],[8,2,2]]){
  p.drive46=0;p.attrs[8]=charges*3;beginTurn(p);
  for(let i=0;i<5;i++){getStats(p);evLabel(p);skillDef(p,'hit')}
  assert.deepEqual([p.physical59,p.drive46,p.actions],[gain,left,getStats(p).actions])
 }
 endTurn();assert.equal(p.physical59,0);assert.equal(p.drive46,2);
 state.active=0;p.actions=3;p.attrs[8]=3;p.talents=['enDrones','enDrones2'];beginTurn(p);
 assert.deepEqual([p.physical59,p.drive46],[3,0]);
 p.actions=3;go('enLife',a);go('enCrit',a);go('enLife',a);
 assert.deepEqual([p.actions,p.physical59,p.drive46],[0,3,0]);
 assert.equal(a.weapon32.master47,1);assert.equal(a.armor32.master47,1);
 assert(!valid(p,'pulse',1,2));assert(!valid(p,'move',0,1));assert(!canUseSkill(p,'rest'));assert(!canUseSkill(p,'repair'));
 p.weapon=WEAP.findIndex(w=>w[2]>1);assert(!valid(p,'hit',1,2));p.weapon=0;
 e.y=9;assert(pendingReserved(p));const attacks=p.attacks;
 collectStones();assert.equal(p.attacks,attacks);assert.equal(p.inventory.stone,5);
 e.y=2;const before=e.hp,expected=ammoDamage(p,'throwStone');go('throwStone',e);
 assert.equal(before-e.hp,expected);assert.equal(p.inventory.stone,4);
 p.actions=1;go('hit',e);assert.equal(p.actions,1);assert.equal(p.physical59,0);go('collectStones',p);assert.equal(p.actions,0);
 Object.assign(p,{cls:'evocador',talents:['evStrike','evStrike2','evStrike3','evLead','evLead2'],learned:{evchill:1},actions:0});
 beginTurn(p);p.actions=0;assert.equal(p.physical59,3);go('move',{x:0,y:1});assert.equal(p.physical59,3);assert(!evBonus(p,'move'));assert(!valid(p,'evchill',e.x,e.y));collectStones();assert.equal(p.physical59,2);
 Object.assign(p,{cls:'mistico',talents:['ecoRest'],learned:{link:1},actions:2,fv:1});beginTurn(p);restAction();restAction();assert.equal(p.physical59,1);collectStones();assert.equal(p.physical59,0);
 Object.assign(p,{cls:'barbaro',talents:['baScavenge','baPower','baPower2','baPower3','baFocus','baFrenzyTal','baFrenzyTal2','baIra'],learned:{berserk:1},actions:2,fv:7,weapon:0});
 beginTurn(p);collectStones();collectStones();assert.equal(p.actions,1);assert.equal(p.physical59,0);assert(!p.talTurn.powerCount&&!p.baFocusCount);
 go('berserk',p);const ira=p.baIraPoints;collectStones();go('throwStone',e);assert.equal(p.baIraPoints,ira);assert.equal(p.physical59,0);
 p.actions=2;go('hit',e);go('hit',e);assert.equal(p.physical59,1);assert.equal(p.actions,0);collectStones();assert.equal(p.physical59,0);assert.equal(p.talTurn.powerCount,3);
 p.cls='mistico';a.cls='encantador';p.talents=['ecoAdapt'];p.talTurn={};p.copyAlly=a.id;p.attrs[8]=15;p.drive46=0;
 establish(p,a);establish(p,a);assert.deepEqual([p.physical59,p.drive46],[0,0]);beginTurn(p);assert.deepEqual([p.physical59,p.drive46],[1,2]);
 delete p.copyAlly;p.cls='barbaro';p.talents=['baCorner','baCorner2','baCorner3','baIra','baFrenzyTal','baFrenzyTal2'];p.hp=2;
 beginTurn(p);assert.equal(p.physical59,3);p.actions=0;
 for(const k of ['throwDisc','throwKnife','throwShuriken']){
  p.inventory[THROW_SKILLS[k]]=1;go(k,e);assert.equal(p.inventory[THROW_SKILLS[k]],0);
 }
 assert.equal(p.physical59,0);assert.equal(p.actions,0);
 console.log('Acciones físicas, Sobremarcha, munición, talentos y fin de turno OK');
});
probar(function migracionFisica(){
 const assert=require('node:assert/strict');
 Math.random=()=>0.5;
 draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
 start();state.party[0].attrs[1]=12;newEncounter();
 const copy=x=>JSON.parse(JSON.stringify(x));
 let old=copy(state);delete old.physicalVersion59;
 const p=old.party[0];Object.assign(p,{baThrows:1,baMelee:2,baThrow:true,talTurn:{powerReady:true}});
 state=null;assert(validImport(old));const game=initState(old);assert.equal(game.party[0].physical59,5);
 assert(validImport(game));assert.equal(initState(copy(game)).party[0].physical59,5);
 const g=copy(game);delete g.physicalVersion59;
 Object.assign(g.party[0],{cls:'encantador',talents:['enDrones'],learned:{pulse:1},drive46:4,bots32:1});
 const enc=initState(g).party[0];assert.deepEqual([enc.physical59,enc.drive46],[2,1]);
 console.log('Migración sin duplicar la reserva OK')
});
probar(function radianciaEnemiga(){
 const assert=require('node:assert/strict');Math.random=()=>.5;
 draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
 start();newEncounter();const p=state.party[0];state.enemies=[];state.walls=[];Object.assign(p,{hp:500,x:1,y:1});p.attrs[4]=100;
 function make(role,n=13){const e={id:'e'+state.enemies.length,x:2,y:1,...profile50(role,'aruspice'),aberration:true};generate52(e,n);state.enemies.push(e);init57();return e}
 for(const role of Object.keys(pools61)){
 for(const n of [1,3,4,6,7,9,10,12,13,16]){
 state.enemies=[];const e=make(role,n),s=e.rad61.skills;
 assert.equal(new Set(s).size,Math.min(5,Math.ceil(n/3))+(role==='hostigador'?1:0));
 assert.ok(!s.includes('scratch')||s.includes('tiger'));
 Math.random=()=>.099;delete e.rad61;learn61(e);Math.random=()=>.5;
 assert.equal(e.rad61.skills.includes(ultimate61[role]),false);
 e.hp-=2;e.fv=0;start57(e);assert.equal(e.hp,e.max-2+Math.min(n,2));assert.equal(e.fv,0);
 order51();e.maxFV=e.fv=50;e.maxActions=3;p.hp=500;enemies51([e]);assert.ok(Number.isFinite(p.hp));
 }
 state.enemies=[];const e=make(role);order51();state.active=0;
 e.fv=100;p.hp=500;
 for(const k of e.rad61.skills){
 assert.ok(S[k]||['deer','knives61'].includes(k),k);
 if(k==='deer')continue;
 const target=['heal','seed','rejuvenate','thorns','herbal'].includes(k)?e:p;
 assert.ok(cast61(e,k,target),k);assert.ok(!cast61(e,k,target));assert.ok(Number.isFinite(p.hp),k)
 }
 start61(e);assert.ok(!cast61(e,ultimate61[role],p));
 }
 console.log('Radiancia enemiga OK · 60 encuentros y seis repertorios')
});
probar(function guardarRadiancia(){
 const assert=require('node:assert/strict');Math.random=()=>.5;
 draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
 start();newEncounter();const e=state.enemies[0];Object.assign(e,profile50('auxiliar','aruspice'),{master57:true,level:13,fv:8,maxFV:8});delete e.rad61;learn61(e);
 assert.ok(cast61(e,'herbal',e));assert.ok(roster50().includes('Herbal'));order51();
 const x=JSON.parse(JSON.stringify(state));assert.ok(validImport(x));assert.deepEqual(initState(x).enemies[0].rad61,e.rad61);
 delete x.enemies[0].rad61;assert.ok(initState(x).enemies[0].rad61);
 console.log('Herbal, ficha y migración de teurgos OK')
});
probar(function escuelas(){
 const assert=require('node:assert/strict');Math.random=()=>.5;
 draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
 start();newEncounter();const clean=JSON.stringify(state);
 function make(role,c,n,x=2){
  const e={id:'e'+state.enemies.length,x,y:1,...profile50(role,c),aberration:true};
  generate52(e,n);state.enemies.push(e);init57();return e
 }
 function setup62(role,c,n){
  state=JSON.parse(clean);state.enemies=[];state.walls=[];state.active=0;
  const p=state.party[0];Object.assign(p,{hp:500,x:1,y:1,armorDur:4});p.attrs[4]=100;
  const e=make(role,c,n);order51();return [e,p]
 }
 let runs=0,casts=0,all=new Set(),done=new Set();
 for(const c of Object.keys(decks62))for(const role of Object.keys(types50).slice(0,6)){
  for(const n of [1,3,4,5,6,7,9,10,12,13,15,20]){
   const [e,p]=setup62(role,c,n),r=e.ai62;
   assert.equal(new Set(r.skills).size,Math.min(5,Math.ceil(n/3)));
   assert(!r.skills.some(isUlt));assert.equal(!!r.rank,n>=5);
   if(role==='zahori'&&c==='encantador')assert.equal(r.skills[0],'pulse');
   const save=JSON.parse(JSON.stringify(state));assert(validImport(save));assert.deepEqual(initState(save).enemies[0].ai62,r);
   for(let j=0;j<3&&alive(p)&&alive(e);j++){
    enemies51([e]);beginHero62(p);endHero62(p);end62(e);assert(Number.isFinite(p.hp)&&Number.isFinite(e.hp)&&e.fv>=0);roster50()
   }
   runs++
  }
  for(const k of setup62(role,c,15)[0].ai62.skills){
   all.add(k);const [e,p]=setup62(role,c,15);const a=make('centinela','aruspice',5,3);
   a.hp=1;e.hp=Math.floor(e.max/2);e.maxFV=e.fv=30;p.attrs[1]=15;p.embedded62=1;
   if(!close62.has(k)&&!['prepare','berserk','baFury'].includes(k))e.x=4;
   if(k==='evraise')a.hp=0;
   if(k==='baExecute')p.hp=2;
   if(k==='evimpact')p.res62=3;
   if(k==='intervene')a.x=2;
   if(k==='acTeleport'&&e.archetype==='hostigador')e.x=2;
   if(k==='evpath')e.x=5;
   order51();start62(e);
   if(k==='evpath'&&e.ghost62){assert(!cast62(e,p,k,{left:5}));start62(e)}
   if(cast62(e,p,k,{left:5,basic:0})){casts++;done.add(k);assert(e.ai62.used.includes(k))}else console.log('faltó',role,k)
   start62(e);end62(e);beginHero62(p);roster50();
   assert(Number.isFinite(p.hp)&&Number.isFinite(e.hp),k)
  }
 }
 const [old]=setup62('centinela','aruspice',15);old.rad61.skills.push('wolf');old.rad61.form='wolf';
 const migrated=initState(JSON.parse(JSON.stringify(state))).enemies[0];assert(!migrated.rad61.skills.some(isUlt)&&!migrated.rad61.form);
 console.log('Perfiles',runs,'lanzamientos',casts,'técnicas',done.size,'pendientes',[...all].filter(k=>!done.has(k)));
 assert.equal(done.size,all.size);assert.equal(casts,120)
});
probar(function turnos62(){
 const assert=require('node:assert/strict');
 let seed=19;Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
 draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
 start();newEncounter();const clean=JSON.stringify(state);
 for(const cls of Object.keys(decks62))for(const role of Object.keys(types50).slice(0,6)){
  state=JSON.parse(clean);state.enemies=[];state.walls=[];state.active=0;
  const p=state.party[0];Object.assign(p,{hp:200,x:1,y:1});p.attrs[4]=100;
  for(let i=0;i<2;i++){
   const e={id:'e'+i,x:3+i,y:1,...profile50(i?'auxiliar':role,cls),aberration:true};
   generate52(e,15);state.enemies.push(e);init57()
  }
  order51();
  for(let i=0;i<4&&state.phase==='battle';i++){
   endTurn();render();if(state.phase==='battle'){assert(validImport(JSON.parse(JSON.stringify(state))),cls+' '+role);assert(Number.isFinite(p.hp))}
  }
 }
 console.log('24 combates con iniciativa, interfaz simulada y guardados OK')
});
probar(function conjuradores63(){
 const assert=require('node:assert/strict');let seed=111;
 Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
 draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
 start();newEncounter();const clean=JSON.stringify(state);
 function setup63(role,n){
  state=JSON.parse(clean);state.enemies=[];state.walls=[];state.active=0;
  const p=state.party[0];Object.assign(p,{hp:200,x:1,y:1,armorDur:4});p.attrs[4]=100;
  const e={id:'e0',x:3,y:1,...profile50(role,'conjurador'),aberration:true};
  generate52(e,n);state.enemies.push(e);init57();order51();return [e,p,state.enemies[1]]
 }
 let runs=0,casts=0;
 for(const [role,[name,cap,ids]] of Object.entries(schools63)){
  for(const n of [1,3,4,5,6,7,9,10,12,13,15,20]){
   const [e,p,pet]=setup63(role,n),r=e.ai62;
   assert.equal(r.skills[0],ids.split(' ')[0]);assert.equal(r.rank,Math.min(cap,Math.floor(n/5)));
   assert.equal(new Set(r.skills).size,Math.min(5,Math.ceil(n/3)));assert(!r.skills.some(isUlt));
   const saved=JSON.parse(JSON.stringify(state));delete saved.enemies[0].ai62;
   assert.equal(initState(saved).enemies[0].ai62.skills[0],r.skills[0]);
   for(let j=0;j<4&&state.phase==='battle';j++){
    endTurn();render();if(state.phase==='battle')assert(validImport(JSON.parse(JSON.stringify(state))),role+' '+n)
   }
   runs++
  }
  for(const k of ids.split(' ')){
   const [e,p,pet]=setup63(role,15);e.fv=e.maxFV=30;
   if(k!=='surf'){p.x=2;p.y=1;if(pet.x===2&&pet.y===1)pet.y=2}
   p.burn62={n:1,left:2};p.marks63=1;p.baReady=k==='purge';
   assert(cast63(e,p,k,{left:3}),k);assert(!cast63(e,p,k,{left:3}));casts++;
   start62(e);beginHero62(p);endHero62(p);assert(Number.isFinite(p.hp));assert(validImport(JSON.parse(JSON.stringify(state))),k)
  }
 }
 for(const n of [1,5,10,15]){
  const [e,p]=setup63('auxiliar',n);e.fv=40;const cap=Math.min(3,1+Math.floor(n/5));
  for(let i=0;i<cap;i++){start62(e);assert(cast63(e,p,'summondemon',{left:1}))}
  start62(e);assert(!cast63(e,p,'summondemon',{left:1}));assert.equal(child63(e,'demon').length,cap);
  assert.equal(child63(e,'demon')[0].dmg,n>=15?2:1);e.hp=0;release57();assert(!state.enemies.some(alive))
 }
 const [e,p]=setup63('devastador',15);e.fv=20;
 for(let i=0;i<3;i++){start62(e);assert.equal(cast63(e,p,'hydrahead',{left:1}),i<2)}
 assert(child63(e,'head').every(a=>enemyMove(a)===0));
 const [m,h,bear]=setup63('centinela',15);assert.equal(guard63(m),2);assert.equal(guard63(bear),2);bear.hp=0;assert.equal(guard63(m),0);
 const [aux,target,monster]=setup63('auxiliar',15);
 const foreign={...monster,id:'eForeign',pet57:'zahori',owner57:'eOther',dmg:15,x:4,y:1};state.enemies.push(foreign);
 assert(cast63(aux,target,'unstablemutation',{left:1}));assert.equal(foreign.dmg,17);
 for(let i=0;i<3;i++)start63(foreign);assert.equal(foreign.dmg,15);
 after62(foreign,target,1);assert.equal(target.burn62.left,2);
 const [hunter,victim,bug]=setup63('hostigador',15);after62(bug,victim,1);assert.equal(victim.venom63.n,3);
 assert(cast63(hunter,victim,'parasite',{left:1}));victim.hp=0;release57();release57();assert.equal(child63(hunter,'bug').length,1);
 const [summoner,tg]=setup63('auxiliar',15);summoner.fv=S.summondemon[3];assert(!cast63(summoner,tg,'summondemon',{left:1}));
 console.log('Zahoríes',runs,'encuentros,',casts,'técnicas, Legión, cabezas y oso OK')
});

probar(function nombres64(){
 const assert=require('node:assert/strict');
 assert.equal(C.conjurador.name,'Zahorí');
 assert.equal(profile50('zahori','conjurador').name,'Taumaturgo Zahorí');
 for(const cls of Object.keys(colors50).filter(k=>k!=='mistico'))assert.equal(profile50('zahori',cls).name,'Taumaturgo '+C[cls].name);
 const game={enemies:[{...profile50('zahori','conjurador'),name:'Jefe · Zahorí conjurador'},{...profile50('centinela','conjurador'),name:'Centinela conjurador'},{...profile50('zahori','arcanista'),name:'Zahorí arcanista'},{...profile50('zahori','evocador'),name:'Ada'}]};
 refreshNames64(refreshNames64(game));
 assert.deepEqual(game.enemies.map(e=>e.name),['Jefe · Taumaturgo Zahorí','Centinela Zahorí','Taumaturgo Arcanista','Ada']);
 assert.equal(C.evocador.name,'Hechicero');
 const oldNames={enemies:[{...profile50('zahori','evocador'),name:'Jefe · Hechicero Evocador'},{...profile50('zahori','conjurador'),name:'Hechicero Zahorí'},{...profile50('duelista','evocador'),name:'Duelista evocador'},{...profile50('zahori','evocador'),name:'Zahorí evocador'}]};
 refreshNames64(refreshNames64(oldNames));
 assert.deepEqual(oldNames.enemies.map(e=>e.name),['Jefe · Taumaturgo Hechicero','Taumaturgo Zahorí','Duelista Hechicero','Taumaturgo Hechicero']);
 assert.equal(C.aruspice.name,'Teurgo');
 for(const role of Object.keys(types50).filter(k=>k!=='mistico')){
  const e=profile50(role,'aruspice');
  assert.equal(e.name,types50[role][0]+' Teurgo');
  for(const old of role==='zahori'?['Zahorí','Hechicero','Taumaturgo']:[types50[role][0]]){
   const g={enemies:[{...e,name:'Jefe · '+old+' arúspice'}]};
   assert.equal(refreshNames64(refreshNames64(g)).enemies[0].name,'Jefe · '+e.name)
  }
 }
 console.log('Nombres y migración OK')
});
