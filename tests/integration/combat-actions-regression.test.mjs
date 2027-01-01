import test from 'node:test';
import {createRequire} from 'node:module';
import {SIGN} from '../../js/data/class-catalog.mjs';
import {createCombatSession} from '../helpers/combat-session.mjs';

const require = createRequire(import.meta.url);

test("descripcionesAuxiliares22", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const assert=require('node:assert/strict');
 session.render=()=>{};session.save=()=>true;
 function world(cls,extra={}){
  const p={id:'p0',name:'Ada',cls,attrs:session.zeroAttrs(),level:10,weapon:0,hp:100,fv:20,actions:5,attacks:0,
   armor:0,armorDur:0,gear:{armor:1,relics:[]},talents:[],learned:{},inventory:{stone:0,knife:0,shuriken:0,disc:0,tomahawk:0},
   conjured:{},used:{},talTurn:{},pain:{},saves:0,x:1,y:1,...extra};
  const e={id:'e0',name:'E0',hp:10000,max:10000,x:2,y:1,range:1,armor:0,armorDur:0,stun:0,root:0};
  const e2={id:'e1',name:'E1',hp:10000,max:10000,x:4,y:1,range:1,armor:0,armorDur:0,stun:0,root:0};
  session.state={party:[p],order:['p0'],active:0,phase:'battle',enemies:[e,e2],fam:[],walls:[],log:[],
   stage:0,round:1,airZones:[],geysers:[],acZones:[]};
  session.acOmni=null;session.selected='move';
  return {p,e,e2};
 }
 const descs={
  enTime:'3 acciones. Requiere Disparo de pulsos. Seis disparos normales sin acción ni FV durante este turno; consumen munición, incluso si agotas el Aura.',
  enSuit:'3 acciones. 15 + nivel en PS propios, 3 de protección, +5 Fuerza, +3 al golpe cuerpo a cuerpo y −2 de movimiento (mínimo 1). Permite Eyección.',
  enMaster:'3 acciones. +5 Agilidad, Versatilidad y Aguante para ti o un compañero hasta el final del combate. Conserva los demás encantamientos.',
  enEject:'1 acción. Salta hasta 4 casillas y destruye el exotraje. Daño igual a tu nivel a enemigos adyacentes al punto de partida.'
 };
 {
  const {p}=world('encantador');
  for(const [k,text] of Object.entries(descs)){
   assert.equal(session.skillDescription(p,k,1),text,k+' debe mostrar su descripción correcta');
   assert.equal(session.skillDef(p,k)[4],text,k+' debe conservar su descripción en skillDef');
  }
  const arc=world('arcanista').p;
  assert.equal(session.skillDescription(arc,'acOmniNext',1),'Elige el siguiente enemigo o termina la secuencia.');
  assert.equal(session.skillDescription(arc,'acUbiSwap',1),'Intercambia gratuitamente la posición con una copia.');
  assert.equal(session.skillDef(arc,'acOmniNext')[4],'Elige el siguiente enemigo o termina la secuencia.');
  assert.equal(session.skillDef(arc,'acUbiSwap')[4],'Intercambia gratuitamente la posición con una copia.');
 }
 {
  const levels={aruspice:20,conjurador:20,evocador:20,arcanista:20,barbaro:20,encantador:20};
  for(const [cls,level] of Object.entries(levels)){
   const {p}=world(cls);
   const html=session.wisdomUI(p,'p0',false);
   assert.ok(html.includes('Definitivas: nivel '+level),cls+' debe indicar nivel '+level+' para sus definitivas');
   const ults=session.C[cls].skills.filter(k=>session.ULT.includes(k));
   for(const k of ults){
    const base={...p,level:19,learned:cls==='encantador'&&k==='enTime'?{pulse:1}:{}};
    assert.equal(session.canRank(base,k),false,cls+' no debe permitir aprender '+k+' en nivel 19');
    const top={...base,level:20};
    assert.equal(session.canRank(top,k),true,cls+' debe permitir aprender '+k+' en nivel 20');
   }
  }
  assert.match(session.wisdomUI(world('mistico').p,'p0',false),/Vínculo e Imitar cuestan 1 PA/);
  assert.doesNotMatch(session.wisdomUI(world('mistico').p,'p0',false),/Definitivas: nivel/);
  const {p}=world('encantador',{learned:{enSuit:1},level:19});
  assert.equal(session.canUseSkill(p,'enSuit'),false,'las definitivas del encantador no están disponibles en nivel 19');
  p.level=20;p.actions=3;
  assert.equal(session.canUseSkill(p,'enSuit'),true,'las definitivas del encantador están disponibles en nivel 20');
 }
 {
  const {p,e}=world('arcanista',{level:5,learned:{},attrs:session.zeroAttrs().map((v,i)=>i===8?3:v),actions:2,fv:5});
  p.acStars=1; // Una reserva histórica no autoriza la habilidad.
  assert.equal(session.acStarCount(p),1);
  assert.ok(!session.canUseSkill(p,'acStar'));
  assert.ok(session.canUseSkill(p,'hit'));

 }
 {
  const {p,e,e2}=world('arcanista',{level:20,learned:{acOmni:1},actions:3,fv:10});
  session.selected='acOmni';
  assert.ok(session.valid(p,'acOmni',e.x,e.y));
  const hp=e.hp;
  session.act(e.x,e.y);
  assert.ok(e.hp<hp,'Omnicorte debe dañar al primer objetivo');
  assert.equal(session.selected,'acOmniNext','tras Omnicorte debe quedar seleccionada la continuación auxiliar');
  assert.equal(session.acOmni.left,4);
  const actions=p.actions,fv=p.fv,hp2=e2.hp;
  assert.ok(session.valid(p,'acOmniNext',e2.x,e2.y));
  session.act(e2.x,e2.y);
  assert.ok(e2.hp<hp2,'Continuar Omnicorte debe dañar al siguiente objetivo');
  assert.equal(session.acOmni.left,3);
  assert.equal(p.actions,actions,'Continuar Omnicorte no consume acción');
  assert.equal(p.fv,fv,'Continuar Omnicorte no consume FV');
 }
 {
  const {p,e}=world('arcanista',{level:20,learned:{acUbi:1},actions:3,fv:10});
  session.selected='acUbi';
  assert.ok(session.valid(p,'acUbi',2,2));
  session.act(2,2);
  const copies=session.state.fam.filter(f=>f.acUbi&&f.owner===p.id&&session.alive(f));
  assert.equal(copies.length,5,'Ubicuidad debe crear cinco reflejos');
  const copy=copies[0],px=p.x,py=p.y,cx=copy.x,cy=copy.y;
  session.selected='acUbiSwap';
  assert.ok(session.valid(p,'acUbiSwap',cx,cy));
  const actions=p.actions,fv=p.fv;
  session.act(cx,cy);
  assert.deepEqual([p.x,p.y,copy.x,copy.y],[cx,cy,px,py],'Intercambiar reflejo debe permutar las posiciones');
  assert.equal(p.acUsed.ubiSwap,1);
  assert.equal(p.actions,actions,'Intercambiar reflejo no consume acción');
  assert.equal(p.fv,fv,'Intercambiar reflejo no consume FV');
  assert.ok(!session.valid(p,'acUbiSwap',copy.x,copy.y),'solo se permite un intercambio por turno');
  assert.ok(Object.hasOwn(session.S,'acStar')&&Object.hasOwn(session.S,'acOmniNext')&&Object.hasOwn(session.S,'acUbiSwap'));
 }
 {
  const {p,e}=world('encantador',{level:20,learned:{enSuit:1,enEject:1},actions:4,fv:20});
  session.selected='enSuit';
  assert.ok(session.valid(p,'enSuit',p.x,p.y));
  session.act(p.x,p.y);
  assert.deepEqual(p.suit37,{hp:35,max:35});
  assert.equal(p.ultUsed,true,'Exotraje debe marcar la definitiva como usada');
  assert.equal(p.actions,1,'Exotraje consume 3 acciones');
  const hp=e.hp;
  session.selected='enEject';
  assert.ok(session.valid(p,'enEject',1,4));
  session.act(1,4);
  assert.equal(p.suit37,undefined,'Eyección destruye el exotraje');
  assert.deepEqual([p.x,p.y],[1,4]);
  assert.equal(hp-e.hp,20,'Eyección inflige el nivel a los enemigos adyacentes al origen');
  assert.equal(p.actions,0);
 }
 {
  const {p,e}=world('barbaro',{learned:{baClamor:1,baRage:2,baFrenzyCombat:1,baFrenzyWar:1,baFrenzyChallenge:1},actions:6,fv:10,baIraPoints:0});
  session.selected='baClamor';
  assert.ok(session.valid(p,'baClamor',e.x,e.y));
  session.act(e.x,e.y);
  assert.equal(p.baIraPoints,1,'Clamor genera Ira sin Ira I');
  assert.equal(p.fv,9,'Clamor cuesta 1 FV');
  const weaponBonus=session.getStats(p).weaponDamage;
  session.selected='baRage';
  assert.ok(session.valid(p,'baRage',p.x,p.y));
  session.act(p.x,p.y);
  assert.equal(p.baIraPoints,2,'Rabia genera Ira sin Ira I');
  assert.equal(p.baRageDamage,3,'Rabia II concede +3 al daño con armas');
  assert.equal(session.getStats(p).weaponDamage,weaponBonus+3,'el bono entra una sola vez en la contribución del arma');
  session.selected='baFrenzyCombat';
  assert.ok(!session.valid(p,'baFrenzyCombat',p.x,p.y),'dos puntos no alcanzan para activar el Frenesí');
  p.baIraPoints=6;
  assert.ok(session.valid(p,'baFrenzyCombat',p.x,p.y));
  session.act(p.x,p.y);
  assert.deepEqual([p.baIraPoints,p.baRageDamage,p.baFrenzyState.consumed,p.baFrenzyState.dexterity],[0,0,6,4]);
  assert.equal(session.effectiveAttr(p,9),p.attrs[9]+4,'Frenesí de combate modifica Destreza temporalmente');
  delete p.used.baRage;
  session.selected='baRage';
  assert.ok(!session.valid(p,'baRage',p.x,p.y),'Rabia no coexiste con un Frenesí');
  p.baIraPoints=5;
  session.selected='baFrenzyWar';
  assert.ok(session.valid(p,'baFrenzyWar',p.x,p.y));
  session.act(p.x,p.y);
  assert.deepEqual([p.baIraPoints,p.baFrenzyState.type,p.baFurySpent,p.baFuryBoost],[0,'baFrenzyWar',false,true]);
  p.baIraPoints=6;
  session.selected='baFrenzyChallenge';
  assert.ok(session.valid(p,'baFrenzyChallenge',p.x,p.y));
  session.act(p.x,p.y);
  assert.deepEqual([p.baIraPoints,p.baFrenzyState.protection,session.getStats(p).reduction],[0,2,2]);
  session.selected='hit';
  assert.ok(session.valid(p,'hit',e.x,e.y));
  session.act(e.x,e.y);
  assert.equal(e.baChallenge.id,p.id,'el primer impacto directo provoca al objetivo');
  session.beginTurn(p);
  assert.equal(p.baFrenzyState.turns,1);
  session.beginTurn(p);
  assert.equal(p.baFrenzyState,undefined,'el Frenesí termina al completar el siguiente turno propio');
 }
 {
  const {p,e,e2}=world('barbaro',{level:20,learned:{baClamor:1,baRage:2,baFrenzyCombat:1,baFrenzyWar:1,baFrenzyChallenge:1,baFury:1,baShock:1,shout:1,stampede:1},actions:8,fv:12,baIraPoints:6});
  e.dmg=0;e2.dmg=0;e2.x=p.x+1;e2.y=p.y+1;
  for(const k of ['baClamor','baRage','baFrenzyCombat','baFrenzyWar','baFrenzyChallenge']){
   assert.ok(session.skillPool(p).includes(k),k+' debe ser aprendible en el repertorio del Bárbaro');
  }
  assert.equal(session.rankedFVCost(p,'baFrenzyCombat'),0);
  assert.equal(session.rankedFVCost(p,'baFrenzyWar'),0);
  assert.equal(session.rankedFVCost(p,'baFrenzyChallenge'),0);
  assert.equal(session.rankedFVCost(p,'baClamor'),1);
  assert.equal(session.rankedFVCost(p,'baRage'),1);
  assert.ok(!/mitad de salud|poca salud/i.test(SIGN.barbaro),'SIGN.barbaro no debe mencionar poca salud');
  // Rabia termina al finalizar el turno propio.
  session.selected='baRage';
  session.act(p.x,p.y);
  assert.equal(p.baRageDamage,3);
  session.endTurn();
  assert.equal(p.baRageDamage,undefined,'Rabia debe terminar al final del turno propio');
  // Frenesí de guerra bonifica los gritos ofensivos (+1) sin duplicarlo sobre Furia (+3).
  p.actions=8;p.fv=12;p.baIraPoints=5;p.used={};p.ultUsed=false;session.state.phase='battle';session.state.active=0;
  p.baFurySpent=true;
  session.selected='baFrenzyWar';
  session.act(p.x,p.y);
  assert.equal(p.baFurySpent,false);
  assert.equal(p.baFuryBoost,true);
  let before=e.hp;
  session.selected='baClamor';
  session.act(e.x,e.y);
  assert.equal(before-e.hp,3+session.skillPower(p,'baClamor'),'Clamor recibe +1 de Frenesí de guerra');
  before=e.hp;
  session.selected='baShock';
  session.act(e.x,e.y);
  assert.equal(before-e.hp,3+session.skillPower(p,'baShock'),'Conmocionar recibe +1 de Frenesí de guerra');
  before=e.hp;
  session.selected='stampede';
  session.act(p.x,p.y);
  assert.equal(before-e.hp,4+session.skillPower(p,'stampede'),'Estampida recibe +1 de Frenesí de guerra');
  p.ultUsed=false;
  before=e.hp;
  session.selected='baFury';
  session.act(p.x,p.y);
  assert.equal(before-e.hp,7+session.skillPower(p,'baFury'),'Furia recibe +3 de baFuryBoost sin duplicar el +1 de Frenesí de guerra');
  // Frenesí de desafío no se activa por áreas indirectas ni al cambiar de Frenesí.
  p.actions=8;p.fv=12;p.baIraPoints=6;p.used={};delete p.baFrenzyProvoked;delete e.baChallenge;delete e2.baChallenge;
  session.selected='baFrenzyChallenge';
  session.act(p.x,p.y);
  session.selected='shout';
  session.act(e.x,e.y);
  assert.equal(e.baChallenge,undefined,'shout en área no provoca');
  assert.equal(e2.baChallenge,undefined);
  session.selected='hit';
  session.act(e.x,e.y);
  assert.equal(e.baChallenge?.id,p.id,'primer impacto directo provoca');
  p.baIraPoints=6;delete p.used.baFrenzyCombat;delete p.used.baFrenzyChallenge;
  session.selected='baFrenzyCombat';
  session.act(p.x,p.y);
  session.selected='baFrenzyChallenge';
  session.act(p.x,p.y);
  session.selected='hit';
  session.act(e2.x,e2.y);
  assert.equal(e2.baChallenge,undefined,'cambiar de Frenesí no reinicia la provocación del turno');
 }
 console.log('Descripciones de definitivas, Eyección y acciones auxiliares arcanas OK');
 } finally { Math.random = previousRandom; }
});

test("checks58", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
{
const assert=require('assert').strict;
let p={id:'p0',name:'P',cls:'encantador',attrs:Array(10).fill(0),talents:[],learned:{pulse:1},weapon:0,level:5,hp:8,actions:10,fv:0,gear:{armor:1,relics:[]},x:1,y:1,inventory:{stone:3},used:{},attacks:0,talTurn:{},pain:{},saves:0,armorDur:1},t={id:'e0',name:'E',hp:10000,max:10000,range:2,x:1,y:2};
session.state={party:[p],order:['p0'],active:0,phase:'battle',enemies:[t],fam:[],walls:[],airZones:[],geysers:[],log:[],stage:1,round:1};
const F=Math.floor;
function zero(){p.attrs.fill(0)}
for(const cls in session.C){
 p.cls=cls;
 for(const w of [0,3]){
 p.weapon=w;zero();let b=session.getStats(p),stone=session.ammoDamage(p,'throwStone');
 for(let i=0;i<10;i++)for(let n=0;n<=31;n++){
 zero();p.attrs[i]=n;
 let a=session.getStats(p),u=(j,k)=>i===j?F(n/k):0;
 assert.equal(a.hp-b.hp,2*u(4,1)+2*u(6,3)+(cls==='conjurador'?u(8,3):0),cls+' '+i+' '+n);
 assert.equal(a.fv-b.fv,u(5,1)+u(2,5)+u(6,4));assert.equal(a.regen,u(5,3));assert.equal(a.hpRegen,u(4,5));
 assert.equal(a.dur-b.dur,u(1,3)+(cls==='evocador'?u(8,3):0));assert.equal(a.armor-b.armor,cls==='evocador'?u(8,3):0);assert.equal(p.armorDur,1);
 assert.equal(a.move-b.move,u(1,5));assert.equal(a.actions-b.actions,u(1,7));assert.equal(a.saves,u(9,10));assert.equal(a.penetration,u(3,4));
 assert.equal(a.crit-b.crit,u(7,1));assert.equal(a.critEvery,Math.max(4,7-u(7,10)));
 if(i!==8){const periciaDamage=i===9?session.scaleArm(session.basicWeaponPower(p)+F(n/2),session.contactBasic(p))-session.scaleArm(session.basicWeaponPower(p),session.contactBasic(p)):0,periciaAmmo=i===9?session.scaleArm(session.WEAP[p.weapon][1]+F(n/2),false)-session.scaleArm(session.WEAP[p.weapon][1],false):0;assert.equal(a.dmg-b.dmg,u(6,3)+periciaDamage,`${cls} ${w} ${i} ${n} daño básico`);assert.equal(session.ammoDamage(p,'throwStone')-stone,u(6,3)+periciaAmmo,`${cls} ${w} ${i} ${n} arrojadiza`)}
 const sacrifice=cls==='aruspice'?Math.floor(Math.max(0,a.hp-p.hp)/5):0;
 assert.equal(session.skill58(p,'pulse'),u(3,2)+u(6,3)+sacrifice);assert.equal(session.skill58(p,'shout'),u(3,3)+u(6,3)+sacrifice)
 }
 }
}
console.log('4480 threshold cases');
p.cls='encantador';p.weapon=0;zero();
function hit(k,fn){p.casting=k;p.attacks=0;const hp=t.hp;fn();return hp-t.hp}
function series(){return [hit('hit',()=>session.hurt(p,t,session.getStats(p).directBase,0,false)),session.ammoDamage(p,'throwStone'),hit('pulse',()=>session.shoot33(p,t,'pulse')),hit('shout',()=>session.hurt(p,t,2)),hit('maneuver',()=>session.hurt(p,t,session.ammoDamage(p,'throwStone',false,true),0,false,true)),hit('acSing',()=>session.acHit(p,t,3)),hit('charge',()=>session.hurt(p,t,session.getStats(p).unarmed+2,0,false,true)),hit('acStar',()=>session.star58(p,t)),hit('turret',()=>session.turret58(p,t,session.round58(p,'throwStone')+1))]}
const base=series();p.attrs=[0,10,0,12,12,12,12,0,0,12];assert.deepEqual(series().map((v,i)=>v-base[i]),[10,7,13,10,9,10,16,0,0]);
p.hp=2;session.beginTurn(p);assert.equal(p.hp,4);assert.equal(p.fv,4);p.hp=session.getStats(p).hp-1;session.beginTurn(p);assert.equal(p.hp,session.getStats(p).hp);
p.saves=1;assert.equal(session.damage(p,10),0);assert.equal(p.saves,0);session.beginTurn(p);assert.equal(p.saves,0);
p.baOrch=3;assert.equal(session.getStats(p).fv,16);assert.equal(session.skill58(p,'pulse'),11);delete p.baOrch;
p.weapon32={master47:10};t.saves=2;t.initiative53=true;t.armor=8;let hp=t.hp;session.star58(p,t);assert.equal(t.hp,hp-1);assert.equal(t.saves,2);
t.armor=t.saves=0;assert.equal(session.turret58(p,t,4),4);
console.log('damage, turn, saves, temporary bonuses OK')
}
 } finally { Math.random = previousRandom; }
});

test("extra58", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
{
const assert=require('assert').strict;
Math.random=()=>0.5;
session.draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
session.start();let q=session.state.party[0];q.attrs[1]=20;q.attrs[9]=30;q.level=18;
session.newEncounter();assert.equal(q.saves,3);q.saves=1;q.armorDur=1;
const copy=o=>JSON.parse(JSON.stringify(o));
const x=copy(session.state);delete x.stats58;
assert(session.validImport(x));let g=session.initState(x);assert.equal(g.party[0].saves,2);assert.equal(g.party[0].armorDur,1);
assert(session.validImport(g));assert.equal(session.initState(copy(g)).party[0].saves,2);
q.attrs[1]=4;q.attrs[9]=9;q.saves=0;
const cap=session.getStats(q).dur;
session.apply41(q,()=>q.master37=5);assert.equal(session.getStats(q).dur,cap+2);assert.equal(q.armorDur,1);assert.equal(q.saves,0);
session.apply41(q,()=>q.armor32={k:'enSkill',n:1});assert.equal(q.saves,1);
session.damage(q,2);assert.equal(q.saves,0);session.apply41(q,()=>q.armor32={k:'enSkill',n:1});assert.equal(q.saves,0);
q.talents=['baReflex'];assert.equal(session.getStats(q).saves,2);
console.log('Migración, armadura, Superreflejos y encantamientos OK');
}
 } finally { Math.random = previousRandom; }
});

test("accionesFisicas", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const assert=require('node:assert/strict');
 session.render=()=>{};session.save=()=>{};
 const p={id:'p0',name:'Luis',cls:'encantador',attrs:[0,0,20,0,0,12,0,0,0,0],level:10,weapon:0,gear:{armor:1,relics:[]},hp:14,fv:12,actions:3,attacks:0,talents:[],talTurn:{},inventory:{stone:0},conjured:{},used:{},learned:{pulse:1,enLife:1,enCrit:1},x:1,y:1};
 const a={...p,id:'p1',x:3,attrs:session.zeroAttrs(),talents:[],cls:'aruspice',learned:{heal:1}};
 const e={id:'e0',name:'E',hp:1000,max:1000,x:1,y:2,range:1};
 session.state={party:[p,a],order:[p.id,a.id],active:0,phase:'battle',enemies:[e],fam:[],walls:[],airZones:[],geysers:[],log:[],stage:1,round:1};
 const go=(k,t)=>{session.selected=k;assert(session.valid(p,k,t.x,t.y),k);session.act(t.x,t.y)};
 p.actions=3;go('enLife',a);go('enCrit',a);go('enLife',a);
 assert.deepEqual([p.physical59||0,p.drive46||0],[0,0]);
 p.attrs[8]=6;session.beginTurn(p);p.actions=2;assert.equal(p.drive46,2);go('enCrit',p);assert.equal(p.drive46,2);assert.equal(p.physical59,0);
 session.beginTurn(p);assert.deepEqual([p.physical59,p.drive46],[1,1]);
 delete a.weapon32;delete a.armor32;delete p.weapon32;p.fv=12;p.actions=3;
 for(const [charges,gain,left] of [[2,0,2],[3,1,0],[5,1,2],[6,2,0],[8,2,2]]){
  p.drive46=0;p.attrs[8]=charges*3;session.beginTurn(p);
  for(let i=0;i<5;i++){session.getStats(p);session.evLabel(p);session.skillDef(p,'hit')}
  assert.deepEqual([p.physical59,p.drive46,p.actions],[gain,left,session.getStats(p).actions])
 }
 session.endTurn();assert.equal(p.physical59,0);assert.equal(p.drive46,2);
 session.state.active=0;p.actions=3;p.attrs[8]=3;p.talents=['enDrones','enDrones2'];session.beginTurn(p);
 assert.deepEqual([p.physical59,p.drive46],[3,0]);
 p.actions=3;go('enLife',a);go('enCrit',a);go('enLife',a);
 assert.deepEqual([p.actions,p.physical59,p.drive46],[0,3,0]);
 assert.equal(a.weapon32.master47,1);assert.equal(a.armor32.master47,1);
 assert(!session.valid(p,'pulse',1,2));assert(!session.valid(p,'move',0,1));assert(!session.canUseSkill(p,'rest'));assert(!session.canUseSkill(p,'repair'));
 p.weapon=session.WEAP.findIndex(w=>w[2]>1);assert(!session.valid(p,'hit',1,2));p.weapon=0;
 e.y=9;assert(!session.pendingReserved(p),'sin objetivo al alcance no queda acción reservada');
 e.y=2;const before=e.hp,expected=session.ammoDamage(p,'throwStone');go('throwStone',e);
 assert.equal(before-e.hp,expected);assert.equal(p.inventory.stone,0,'la piedra no se recoge ni se gasta');go('throwStone',e);
 p.actions=1;go('hit',e);assert.equal(p.actions,1);assert.equal(p.physical59,0);go('throwStone',e);assert.equal(p.actions,0);
 Object.assign(p,{cls:'evocador',talents:['evStrike','evStrike2','evStrike3','evLead','evLead2'],learned:{evchill:1},actions:0});
 session.beginTurn(p);p.actions=0;assert.equal(p.physical59,3);go('move',{x:0,y:1});assert.equal(p.physical59,3);assert(!session.evBonus(p,'move'));assert(!session.valid(p,'evchill',e.x,e.y));go('throwStone',e);assert.equal(p.physical59,2);
 Object.assign(p,{cls:'mistico',talents:['ecoRest'],learned:{link:1},actions:2,fv:1});session.beginTurn(p);session.restAction();session.restAction();assert.equal(p.physical59,1);go('throwStone',e);assert.equal(p.physical59,0);
 Object.assign(p,{cls:'barbaro',talents:['baScavenge','baPower','baPower2','baPower3','baFocus','baFrenzyTal','baFrenzyTal2','baIra'],learned:{berserk:1},actions:2,fv:7,weapon:0});
 session.state.round++;session.beginTurn(p);assert.deepEqual([p.actions,p.physical59,p.inventory.knife],[2,1,1],'Rebuscar prepara un cuchillo y una acción física');assert(!p.talTurn.powerCount&&!p.baFocusCount);go('throwStone',e);p.actions=1;p.physical59=0;
 go('berserk',p);const ira=p.baIraPoints;go('throwStone',e);assert.equal(p.baIraPoints,ira);assert.equal(p.physical59,1);
 p.actions=2;p.physical59=0;go('hit',e);go('hit',e);assert.equal(p.physical59,0);assert.equal(p.actions,1,'el primer golpe gasta la acción física pendiente');assert.equal(p.talTurn.powerCount,3);
 p.cls='mistico';a.cls='encantador';p.talents=['ecoAdapt'];p.talTurn={};p.copyAlly=a.id;p.attrs[8]=15;p.drive46=0;
 session.establish(p,a);session.establish(p,a);assert.deepEqual([p.physical59,p.drive46],[0,0]);session.beginTurn(p);assert.deepEqual([p.physical59,p.drive46],[1,2]);
 delete p.copyAlly;p.cls='barbaro';p.talents=['baCorner','baCorner2','baCorner3','baIra','baFrenzyTal','baFrenzyTal2'];p.hp=2;
 session.beginTurn(p);assert.equal(p.physical59,0);p.actions=0;
 assert.equal(p.physical59,0);assert.equal(p.actions,0);
 console.log('Acciones físicas, Sobremarcha, munición, talentos y fin de turno OK');
 } finally { Math.random = previousRandom; }
});

test("activacionesReliquia65", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const assert=require('node:assert/strict'),rand=Math.random;
 Math.random=()=>0;
 session.draft=[{name:'Ada',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
 session.start();
 const p=session.state.party[0];p.x=1;p.y=1;p.attrs[5]=5;p.fv=0;
 const star=session.addRelic('starFragment');assert(session.equipRelic(p,star.id));
 const heart=session.addRelic('heart');assert(session.equipRelic(p,heart.id));
 const core=session.addRelic('beggarCore');assert(session.equipRelic(p,core.id));
 session.state.phase='battle';
 const target={id:'e0',name:'Objetivo',hp:5,max:5,x:2,y:1};
 session.state.enemies=[target];p.relicBattle={};session.emitRelicEvent('start_turn',{p});
 assert.equal(target.hp,4);

 p.hp=Math.floor(session.getStats(p).hp/2)+1;p.fv=0;
 session.damage(p,2);assert.equal(p.fv,2);session.damage(p,1);assert.equal(p.fv,2);

 target.hp=5;p.hp=session.getStats(p).hp-2;p.relicBattle={};
 const actions=p.actions,fv=p.fv;assert(session.canUseBeggarCore(p));session.spend(p,'relicDrain');session.advancedAct(p,'relicDrain',target,target.x,target.y);
 assert.equal(target.hp,4);assert.equal(p.hp,session.getStats(p).hp-1);assert(!session.canUseBeggarCore(p));
 assert.equal(p.actions,actions);assert.equal(p.fv,fv);
 Math.random=rand;
 console.log('Activaciones de turno, combate y robo de PS OK')
 } finally { Math.random = previousRandom; }
});

test("regresionesReliquias2026", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const assert=require('node:assert/strict');
 session.render=()=>{};session.save=()=>true;
 function game(keys=[],options={}){
  const p={id:'p0',name:'Ada',cls:options.cls||'barbaro',attrs:options.attrs||session.zeroAttrs(),level:2,hp:6,fv:12,actions:4,attacks:0,weapon:0,armor:0,armorDur:0,gear:{armor:0,relics:[]},talents:[],learned:{charge:1,baShock:1,shout:1,prepare:1},inventory:{stone:1,knife:1},used:{},talTurn:{},pain:{},saves:0,x:1,y:1,relicBattle:{},relicTurn:{}};
  const relicInventory=keys.map((key,i)=>({id:'test-relic-'+i,key}));
  p.gear.relics=relicInventory.map(r=>r.id);
  const target={id:'e0',name:'Objetivo',hp:10000,max:10000,range:1,x:2,y:1,armor:0};
  session.state={party:[p],order:['p0'],active:0,phase:'battle',practice:true,enemies:[target],fam:[],walls:[],airZones:[],geysers:[],log:[],stage:0,round:1,relicInventory,progressionVersion:1,traits:[]};
  return {p,target}
 }
 {
  const {p,target}=game(['starFragment','predatorFang','crackedHourglass']);
  const before=target.hp;
  session.emitRelicEvent('start_turn',{p});
  assert.equal(before-target.hp,1,'tres reliquias asociadas a inicio de turno no deben triplicar el efecto');
  assert.equal(p.relicBattle.hourglassMove,1);
 }
 {
  const {p,target}=game(['boneDagger','predatorFang','raiderClaw']);
  p.hp=1;
  const firstBase=session.getStats(p).directBase,beforeFirst=target.hp,hpBefore=p.hp;
  session.selected='hit';assert(session.valid(p,'hit',target.x,target.y));session.act(target.x,target.y);
  assert.equal(beforeFirst-target.hp,firstBase+3,'cada efecto de ataque debe aplicarse una sola vez aunque compartan evento');
  assert.equal(p.hp,hpBefore+2,'los dos efectos de robo/sanación consumen sus activaciones una vez');
  assert.equal(p.actions,3,'el ataque consume una acción');
  const secondBase=session.getStats(p).directBase,beforeSecond=target.hp;
  session.selected='hit';assert(session.valid(p,'hit',target.x,target.y));session.act(target.x,target.y);
  assert.equal(beforeSecond-target.hp,secondBase,'los efectos limitados por turno o combate no se duplican en el siguiente golpe');
 }
 {
  const {p}=game(['heart']);
  assert.equal(session.getStats(p).hp,6);
  p.hp=4;p.fv=0;
  session.damage(p,1);assert.equal(p.hp,3);assert.equal(p.fv,0,'estar exactamente al 50 % no activa el corazón');
  session.damage(p,1);assert.equal(p.hp,2);assert.equal(p.fv,2,'cruzar estrictamente bajo el 50 % recupera 2 FV');
  session.damage(p,1);assert.equal(p.hp,1);assert.equal(p.fv,2,'solo se activa una vez por combate');
  const legacy=game(['heart']).p;legacy.hp=4;legacy.fv=0;legacy.heartUsed=true;
  session.damage(legacy,2);assert.equal(legacy.hp,2);assert.equal(legacy.fv,0,'se respeta heartUsed de partidas antiguas');
 }
 {
  const {p,target}=game(['heart','heartShadow']);
  const attacker={id:'e9',name:'Atacante',hp:10,max:10,armor:0};
  p.hp=4;p.fv=0;
  session.normEnemyDamage(attacker,p,2,false);
  assert.equal(attacker.hp,9,'Corazón de la Penumbra drena solo 1 PS');
  assert.equal(p.fv,2,'Corazón Estancado se activa al cruzar el umbral incluso si la otra reliquia sana');
  assert.equal(p.hp,3,'la curación de Penumbra se aplica una sola vez');
 }
 {
  const {p}=game(['serenityStone']);
  p.attrs[5]=6;p.fv=0;p.actions=4;
  const baseRest=session.restValue(p);
  session.restAction();assert.equal(p.fv,baseRest+2,'el descanso concede el bono adicional una vez');
  session.restAction();assert.equal(p.fv,baseRest*2+2,'el segundo descanso no duplica el efecto limitado');
  assert(p.relicBattle.serenityStone);
 }
 {
  const {p,target}=game(['persistenceRing']);
  p.hp=1;session.damage(p,1);assert.equal(p.hp,1,'el daño letal consume la salvación y deja 1 PS');
  p.hp=1;session.damage(p,1);assert.equal(p.hp,0,'la salvación letal no se repite en el mismo combate');
  assert(p.relicBattle.persistenceRing);
  const duel=game(['duelistBracer']);duel.target.hp=1;duel.p.actions=4;
  session.selected='hit';assert(session.valid(duel.p,'hit',duel.target.x,duel.target.y));session.act(duel.target.x,duel.target.y);
  assert.equal(duel.target.hp,0);assert.equal(duel.p.physical59,1,'la derrota concede una sola acción física');
  session.emitRelicEvent('enemy_defeated',{p:duel.p,target:duel.target});
  assert.equal(duel.p.physical59,1);
 }
 {
  const {p,target}=game(['ancientBlood']);
  assert.equal(session.getStats(p).hp,12);
  p.hp=3;
  const above=session.getStats(p),aboveAmmo=session.ammoDamage(p,'throwStone'),aboveSkill=session.skill58(p,'baShock');
  assert.equal(above.general,0,'el 25 % exacto no activa el vial');
  p.hp=2;
  const low=session.getStats(p);
  assert.equal(low.general,above.general+1);
  assert.equal(low.dmg,above.dmg+1);
  assert.equal(low.directBase,above.directBase+1);
  assert.equal(session.general58(p),1);
  assert.equal(session.skill58(p,'baShock'),aboveSkill+1);
  assert.equal(session.ammoDamage(p,'throwStone'),aboveAmmo+1);

  function attack(key,x=target.x,y=target.y){
   p.actions=4;p.attacks=0;session.selected=key;
   const before=target.hp;assert(session.valid(p,key,x,y),key+' debe ser válido');
   session.act(x,y);return before-target.hp
  }
  p.hp=2;p.weapon=0;target.x=2;target.y=1;
  const melee=session.getStats(p).directBase;
  assert.equal(attack('hit'),melee,'el golpe cuerpo a cuerpo inflige el daño general del vial');
  p.weapon=session.WEAP.findIndex(w=>w[2]!==1&&session.canWeapon(p,session.WEAP.indexOf(w)));
  assert(p.weapon>=0);
  const ranged=session.getStats(p).directBase;
  assert.equal(attack('hit'),ranged,'el golpe básico a distancia incorpora el vial');
  p.weapon=0;p.inventory.stone=1;
  const thrown=session.ammoDamage(p,'throwStone');
  assert.equal(attack('throwStone'),thrown,'la piedra inflige el bono sin gastarse');
  assert.equal(p.inventory.stone,1);
  p.fv=12;p.learned={baShock:1,shout:1};p.actions=4;target.x=2;target.y=1;
  const single=2+session.skill58(p,'baShock')+session.skillPower(p,'baShock');
  assert.equal(attack('baShock'),single,'la habilidad individual aplica el daño general efectivo');
  p.learned.shout=1;p.actions=4;target.x=3;target.y=1;
  const area=2+session.skill58(p,'shout')+session.skillPower(p,'shout');
  assert.equal(attack('shout',2,1),area,'la habilidad de área aplica el daño general efectivo');

  p.hp=3;assert.equal(session.getStats(p).general,0,'el 25 % exacto no recibe el bono');
  session.damage(p,1);assert.equal(p.hp,2);assert.equal(session.getStats(p).general,1,'perder PS bajo el umbral activa el bono');
  session.restore(p,1);assert.equal(p.hp,3);assert.equal(session.getStats(p).general,0,'recuperar PS por encima del umbral elimina el bono');
  session.damage(p,1);assert.equal(p.hp,2);assert.equal(session.getStats(p).general,1,'el bono vuelve al perder PS durante el combate');
  const fixedShot=session.ammoDamage(p,'throwStone',false)+2;
  let turretBefore=target.hp;session.turret58(p,target,fixedShot);const turretLow=turretBefore-target.hp;
  p.hp=3;turretBefore=target.hp;session.turret58(p,target,fixedShot);const turretHigh=turretBefore-target.hp;
  assert.equal(turretLow,turretHigh,'el daño real de torreta no recibe el bono del vial');
  const desc=session.skillDef(p,'hit')[4];
  assert(desc.includes('arma (incluye Pericia)')&&!desc.includes('Fuerza +0'),desc);
 }
 {
  const {p,target}=game(['destinyFeather']);
  p.actions=2;p.inventory.stone=0;session.selected='hit';
  session.act(8,8);
  assert.equal(p.attacks,0);assert(!p.relicBattle.firstAttack,'una casilla inválida no avanza críticos');
  session.selected='prepare';assert(session.valid(p,'prepare',p.x,p.y));session.act(p.x,p.y);
  assert.equal(p.attacks,0);assert(!p.relicBattle.firstAttack,'una habilidad de apoyo no activa la pluma');
  p.actions=0;session.selected='throwStone';assert(!session.valid(p,'throwStone',target.x,target.y));
  session.act(target.x,target.y);assert.equal(p.attacks,0);assert(!p.relicBattle.firstAttack,'sin acciones y munición no se consume la pluma');
  p.actions=2;p.inventory.stone=1;session.selected='throwStone';
  const before=target.hp;assert(session.valid(p,'throwStone',target.x,target.y));session.act(target.x,target.y);
  assert.equal(p.inventory.stone,1);assert(target.hp<before);
  assert.equal(p.attacks,2);assert(p.relicBattle.firstAttack,'el primer ataque arrojadizo válido avanza el crítico y activa la pluma');
 }
 {
  let {p}=game(['crackedHourglass']);
  p.actions=0;session.emitRelicEvent('start_turn',{p});
  assert(session.valid(p,'move',1,2));session.act(1,2);
  assert.deepEqual([p.x,p.y,p.actions,p.relicBattle.hourglassMove],[1,2,0,0],'el movimiento reservado no consume acciones normales');

  ({p}=game(['crackedHourglass']));
  const ally={...p,id:'p1',name:'Aliado',x:1,y:3,gear:{armor:0,relics:[]},relicBattle:{},relicTurn:{}};
  session.state.party.push(ally);session.state.order.push('p1');
  session.emitRelicEvent('start_turn',{p});assert.equal(p.relicBattle.hourglassMove,1);
  session.endTurn();
  assert.equal(p.relicBattle.hourglassMove,0,'la reserva no usada caduca al terminar el primer turno');
  session.state.active=0;p.actions=0;
  assert(!session.valid(p,'move',1,2),'el movimiento adicional no se conserva para el siguiente turno');
 }
 console.log('Regresiones 2026: eventos, corazón, vial, pluma, reloj y Fuerza OK');
 } finally { Math.random = previousRandom; }
});

test("arcanistaTaquionesYHabilidadesNuevas", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const assert=require('node:assert/strict');
 session.render=()=>{};session.save=()=>true;
 const newSkills=['acSleep','acPhotonGeyser','acTransfusion','acStrangle','acDrainForce','acDrainWill','acAbyssDevour','acDrainSoul','acSingularCut','acGravityPull','acPetrify','acTimeRewind'];
 function setup(extra={},enemyExtra={}){
  const p={id:'p0',name:'Ena',cls:'arcanista',attrs:[0,0,0,4,2,16,0,0,0,0],level:20,weapon:0,hp:10,fv:20,actions:10,attacks:0,
   armor:0,armorDur:0,gear:{armor:1,relics:[]},offhand:'none',talents:[],learned:{},inventory:{stone:0,knife:0},
   conjured:{},used:{},talTurn:{},pain:{},saves:0,x:1,y:1,acTachions:0,acOverload:0,...extra};
  const e={id:'e0',name:'Enemigo',hp:100,max:100,dmg:2,maxActions:3,fv:2,maxFV:2,x:2,y:1,range:1,armor:0,armorDur:0,stun:0,root:0,corrupt:0,...enemyExtra};
  session.state={party:[p],order:['p0'],active:0,phase:'battle',enemies:[e],fam:[],walls:[],log:[],
   stage:0,round:1,airZones:[],geysers:[],acZones:[],gold:0,books:{},relicInventory:[],nextRelicId:1,encounterId:1,
   resolvedEncounters:[],rewardedEncounters:{},stock:{armor:[],relic:['none'],weapons:[]}};
  session.acOmni=null;session.selected='move';
  return {p,e};
 }
 // 1. Todas las habilidades nuevas están en el repertorio aprendible del Arcanista.
 {
  const {p}=setup();
  const pool=session.skillPool(p);
  for(const k of newSkills){
   assert.ok(pool.includes(k),k+' debe estar en skillPool del Arcanista');
   p.learned[k]=3;
   assert.ok(session.skillDescription(p,k,3).includes(session.rankedFVCost(p,k,3)+' FV'),k+' muestra su coste de rango III');
   assert.equal(session.skillDef(p,k)[4],session.skillDescription(p,k,3),k+' comparte descripción de combate y aprendizaje');
  }
  assert.equal(session.rankedFVCost(p,'acPhotonGeyser',3),1);
 }
 // 2. Consumidoras requieren taquiones y descuentan exactamente su coste.
 {
  const {p,e}=setup({acTachions:5,learned:{acPhotonGeyser:1,acTransfusion:1,acStrangle:1,acDrainSoul:1,acSingularCut:1,acGravityPull:1,acSheep:1,acClone:1,acHole:1,acPetrify:1,acTimeRewind:1}});
  e.x=1;e.y=2;
  // Polimorfia (1), Reflejo exacto (1), Agujero negro (2)
  session.selected='acSheep';assert.ok(session.valid(p,'acSheep',e.x,e.y));session.act(e.x,e.y);
  assert.equal(p.acTachions,4,'Polimorfia consume 1 taquión');
  session.selected='acClone';assert.ok(session.valid(p,'acClone',2,1));session.act(2,1);
  assert.equal(p.acTachions,3,'Reflejo exacto consume 1 taquión');
  session.selected='acHole';assert.ok(session.valid(p,'acHole',3,3));session.act(3,3);
  assert.equal(p.acTachions,1,'Agujero negro consume 2 taquiones y no genera');
  assert.equal(p.acOverload,0);
  // Corte singular solo cuerpo a cuerpo (alcance 1), crítico garantizado.
  p.ultUsed=false;p.acTachions=5;
  e.x=3;e.y=1;
  assert.ok(!session.valid(p,'acSingularCut',e.x,e.y),'Corte singular no alcanza distancia >1');
  e.x=2;e.y=1;
  const beforeCut=e.hp;
  session.selected='acSingularCut';assert.ok(session.valid(p,'acSingularCut',e.x,e.y));session.act(e.x,e.y);
  assert.ok(e.hp<beforeCut);assert.equal(p.acLastCrit,true);assert.equal(p.acTachions,4);
  // Géiser fotónico (1) y Estrangulamiento (1) y Drenar alma (2)
  const beforeG=e.hp;
  session.selected='acPhotonGeyser';session.act(e.x,e.y);
  assert.ok(e.hp<beforeG);assert.equal(p.acTachions,3);
  session.selected='acStrangle';session.act(e.x,e.y);
  assert.equal(e.stun,1);assert.equal(p.acTachions,2);
  const beforeSoul=e.hp;p.fv=3;p.hp=5;
  session.selected='acDrainSoul';session.act(e.x,e.y);
  assert.ok(e.hp<beforeSoul);assert.ok(p.hp>5);assert.equal(e.fv,1);assert.equal(p.acTachions,0);
  // Sin taquiones se rechazan acciones consumidoras sin alterar estado.
  session.selected='acPetrify';assert.ok(!session.valid(p,'acPetrify',e.x,e.y));
  const snap=JSON.stringify(session.state);
  session.act(e.x,e.y);
  assert.equal(JSON.stringify(session.state),snap);
  // Transfusión de taquiones sustituye al antiguo botón.
  p.acTachions=1;p.hp=5;p.fv=2;
  session.selected='acTransfusion';assert.ok(session.valid(p,'acTransfusion',p.x,p.y));session.act(p.x,p.y);
  assert.equal(p.acTachions,0);assert.equal(p.hp,8+session.skill58(p,'acTransfusion'));assert.equal(p.fv,3);
  // Atracción gravitatoria desplaza y daña.
  p.acTachions=1;e.x=4;e.y=1;const beforePull=e.hp;
  session.selected='acGravityPull';assert.ok(session.valid(p,'acGravityPull',e.x,e.y));session.act(e.x,e.y);
  assert.equal(p.acTachions,0);assert.ok(e.hp<beforePull);assert.ok(e.x<4);
 }
 // 3. Dormir, Drenar fuerza, Drenar voluntad y Devoración abisal.
 {
  const {p,e}=setup({learned:{acSleep:1,acDrainForce:2,acDrainWill:1,acAbyssDevour:1},acTachions:0,acOverload:0});
  session.selected='acSleep';session.act(e.x,e.y);
  assert.equal(e.acSleepActions,2,'Dormir elimina 2 acciones');
  assert.deepEqual([p.acTachions,p.acOverload],[0,0],'Dormir no genera taquiones');
  session.selected='acDrainForce';session.act(e.x,e.y);
  assert.deepEqual([p.acForceBuff.bonus,e.acForceDebuff.penalty],[5,5]);
  assert.equal(p.acOverload,1,'Drenar fuerza genera 1 carga');
  session.selected='acDrainWill';session.act(e.x,e.y);
  assert.equal(e.fv,1,'Drenar voluntad resta 1 FV enemigo');
  assert.equal(p.acOverload,2,'Drenar voluntad genera 1 carga');
  p.fv=6;
  session.selected='acAbyssDevour';session.act(e.x,e.y);
  assert.equal(p.acTachions,1,'Devoración abisal genera 1 taquión directo');
 }
 // 4. Petrificación (3 taquiones, no jefes, finaliza encuentro).
 {
  const {p,e}=setup({acTachions:3,learned:{acPetrify:1}});
  session.selected='acPetrify';assert.ok(session.valid(p,'acPetrify',e.x,e.y));session.act(e.x,e.y);
  assert.equal(p.acTachions,0);assert.equal(e.hp,0);assert.equal(e.acPetrified,true);
  assert.equal(session.state.phase,'victory','Petrificar al último enemigo resuelve el encuentro');
 }
 // 5. Retroceso temporal restaura posición, PS y FV sin recuperar acciones ni reiniciar combate.
 {
  const {p}=setup({acTachions:2,learned:{acTimeRewind:1}});
  const ally={...p,id:'p1',name:'Luz',cls:'barbaro',x:2,y:2,hp:12,fv:5,learned:{},acTachions:0,acOverload:0};
  session.state.party.push(ally);session.state.order.push('p1');
  session.beginTurn(ally);
  ally.x=3;ally.y=3;ally.hp=3;ally.fv=1;ally.actions=0;
  session.selected='acTimeRewind';assert.ok(session.valid(p,'acTimeRewind',ally.x,ally.y));session.act(ally.x,ally.y);
  assert.deepEqual([p.acTachions,ally.x,ally.y,ally.hp,ally.fv,ally.actions],[0,2,2,12,5,0]);
 }
 // 6. Reinicio de encuentro limpia taquiones y estados arcanos; useTach ya no existe.
 {
  const {p}=setup({acTachions:4,acOverload:2,acForceBuff:{bonus:3,turns:2}});
  session.newEncounter();
  assert.equal(p.acTachions,undefined);
  assert.equal(p.acOverload,undefined);
  assert.equal(p.acForceBuff,undefined);
  assert.equal(session.useTach,undefined);
 }
 // 7. Validación e importación migran tach antiguo sin duplicar recursos y rechazan valores inválidos.
 {
  session.draft=[{name:'Ena',cls:'arcanista',attrs:[0,0,0,0,5,0,0,0,0,0],level:1,portrait:1,
   weapon:0,gear:{armor:1},offhand:'none',learned:{acDis:1},talents:['acChance']}];
  session.start();
  session.newEncounter();
  const oldSave=JSON.parse(JSON.stringify(session.state));
  oldSave.party[0].tach=4;
  delete oldSave.party[0].acTachions;
  delete oldSave.party[0].acOverload;
  assert.equal(session.validImport(oldSave),true,'una partida antigua con tach debe poder importarse');
  const migrated=session.initState(JSON.parse(JSON.stringify(oldSave)));
  assert.deepEqual([migrated.party[0].tach,migrated.party[0].acTachions,migrated.party[0].acOverload],[undefined,1,1]);
  const noDup=JSON.parse(JSON.stringify(oldSave));
  noDup.party[0].acTachions=2;noDup.party[0].acOverload=0;
  const migratedNoDup=session.initState(noDup);
  assert.deepEqual([migratedNoDup.party[0].tach,migratedNoDup.party[0].acTachions,migratedNoDup.party[0].acOverload],[undefined,2,0]);
  const badOver=JSON.parse(JSON.stringify(oldSave));
  delete badOver.party[0].tach;badOver.party[0].acTachions=1;badOver.party[0].acOverload=3;
  assert.equal(session.validImport(badOver),false);
  const badTach=JSON.parse(JSON.stringify(oldSave));
  delete badTach.party[0].tach;badTach.party[0].acTachions=6;badTach.party[0].acOverload=0;
  assert.equal(session.validImport(badTach),false);
  badTach.party[0].acTachions=5;badTach.party[0].acOverload=1;
  assert.equal(session.validImport(badTach),false,'al alcanzar el límite no conserva cargas parciales');
  badTach.party[0].acOverload=0;badTach.party[0].acPrevState={x:10,y:0,hp:3,fv:2};
  assert.equal(session.validImport(badTach),false,'estado temporal fuera del tablero');
 }
 // 8. El Místico imita generadoras pero no consumidoras; no recibe taquiones ni altera al Arcanista.
 {
  const {p:arc,e}=setup({learned:{acDis:1,acDrain:1,acPhotonGeyser:1,acSheep:1},acTachions:2,acOverload:1});
  const mis={...arc,id:'p1',name:'Misti',cls:'mistico',attrs:[0,0,6,0,0,0,0,0,0,0],hp:20,fv:20,actions:10,
   attacks:0,x:1,y:2,learned:{link:1},talents:[],copyAlly:'p0',acTachions:0,acOverload:0,acUsed:{},acCombat:{}};
  session.state.party.push(mis);session.state.order.push('p1');session.state.active=1;
  assert.ok(session.availableSkills(mis).includes('acDis'));
  assert.equal(session.canUseSkill(mis,'acPhotonGeyser'),false);
  assert.equal(session.canUseSkill(mis,'acSheep'),false);
  assert.ok(session.canUseSkill(mis,'acDis'));
  const beforeDis=e.hp;
  session.selected='acDis';assert.ok(session.valid(mis,'acDis',e.x,e.y));session.act(e.x,e.y);
  assert.ok(e.hp<beforeDis);
  assert.deepEqual([mis.acTachions,mis.acOverload,arc.acTachions,arc.acOverload],[0,0,2,1]);
  assert.equal(mis.ecoBorrowing,undefined);assert.equal(session.ecoCtx,null);
  const beforeDrain=e.hp;
  session.selected='acDrain';assert.ok(session.valid(mis,'acDrain',e.x,e.y));session.act(e.x,e.y);
  assert.ok(e.hp<beforeDrain);
  assert.deepEqual([mis.acTachions,mis.acOverload,arc.acTachions,arc.acOverload],[0,0,2,1]);
  assert.equal(mis.ecoBorrowing,undefined);assert.equal(session.ecoCtx,null);
 }
 // 9. Drenar fuerza penaliza impactos enemigos y el debuff caduca al concluir el siguiente turno, incluso aturdido.
 {
  const {p,e}=setup({learned:{acDrainForce:2},acTachions:0,acOverload:0},{dmg:2});
  p.hp=50;
  session.selected='acDrainForce';assert.ok(session.valid(p,'acDrainForce',e.x,e.y));session.act(e.x,e.y);
  assert.deepEqual(p.acForceBuff,{bonus:5,turns:2});
  assert.deepEqual(e.acForceDebuff,{penalty:5,turns:1,owner:'p0'});
  const beforeImpact=p.hp;
  session.impact61(e,p,'knives61',7);
  assert.equal(beforeImpact-p.hp,2,'el debuff reduce 5 el impacto enemigo');
  delete e.acForceDebuff;
  const beforeClean=p.hp;
  session.impact61(e,p,'knives61',7);
  assert.equal(beforeClean-p.hp,7);
 }
 {
  const {p,e}=setup({learned:{acDrainForce:2},acTachions:0,acOverload:0},{stun:1,dmg:2});
  p.hp=50;
  session.selected='acDrainForce';assert.ok(session.valid(p,'acDrainForce',e.x,e.y));session.act(e.x,e.y);
  assert.ok(e.acForceDebuff);
  session.enemies51([e]);
  assert.equal(e.stun,0,'el aturdimiento se consume');
  assert.equal(e.acForceDebuff,undefined,'el debuff expira aunque el turno se pierda por aturdimiento');
  assert.equal(p.hp,50);
 }
 {
  const {p,e}=setup({learned:{acDrainForce:2},acTachions:0,acOverload:0},{dmg:0});
  session.selected='acDrainForce';assert.ok(session.valid(p,'acDrainForce',e.x,e.y));session.act(e.x,e.y);
  assert.ok(e.acForceDebuff);
  session.enemies51([e]);
  assert.equal(e.acForceDebuff,undefined,'el debuff expira al concluir el turno enemigo');
  assert.equal(session.valid(p,'acDrainForce',e.x,e.y),false,'Drenar fuerza es una vez por turno');
 }
 // 10. Dormir elimina dos acciones reales del presupuesto enemigo y no se repite en el turno.
 {
  function sleepFight(cast){
   const {p,e}=setup({learned:{acSleep:1},acTachions:0,acOverload:0},{maxActions:3,dmg:2});
   p.hp=100;
   if(cast){session.selected='acSleep';assert.ok(session.valid(p,'acSleep',e.x,e.y));session.act(e.x,e.y);}
   session.enemies51([e]);
   return {p,e};
  }
  const slept=sleepFight(true),unslept=sleepFight(false);
  assert.equal(slept.e.acSleepActions,undefined);
  assert.ok(100-slept.p.hp>0,'con una acción restante el enemigo todavía ataca');
  assert.ok(unslept.p.hp<slept.p.hp,'el enemigo dormido inflige menos daño');
  const {p,e}=setup({learned:{acSleep:1},acTachions:0,acOverload:0},{maxActions:2,dmg:2});
  p.hp=100;
  session.selected='acSleep';session.act(e.x,e.y);
  assert.deepEqual([p.acTachions,p.acOverload],[0,0]);
  const snap=JSON.stringify(session.state);
  assert.equal(session.valid(p,'acSleep',e.x,e.y),false);
  assert.equal(JSON.stringify(session.state),snap);
  session.enemies51([e]);
  assert.equal(e.acSleepActions,undefined);
  assert.equal(p.hp,100,'con dos acciones el enemigo queda sin ataques');
 }
 // 11. Gravedad aplica daño de movimiento o quieto al final del turno enemigo y consume la marca.
 {
  const {p,e}=setup({learned:{acGravity:1},talents:['acPressure']},{dmg:0,maxActions:3});
  p.level=5;
  session.selected='acGravity';assert.ok(session.valid(p,'acGravity',e.x,e.y));session.act(e.x,e.y);
  assert.deepEqual(e.acGravity,{damage:1,still:5,x:2,y:1});
  const before=e.hp;
  session.enemies51([e]);
  assert.equal(before-e.hp,5,'un enemigo inmóvil recibe 5 de daño por Gravedad');
  assert.equal(e.acGravity,undefined);
 }
 {
  const {p,e}=setup({learned:{acGravity:1},talents:['acPressure']},{dmg:0,maxActions:3});
  p.level=5;
  session.selected='acGravity';assert.ok(session.valid(p,'acGravity',e.x,e.y));session.act(e.x,e.y);
  e.x=4;e.y=1;
  const before=e.hp;
  session.enemies51([e]);
  assert.equal(before-e.hp,2,'un enemigo que avanza dos casillas recibe 2 de daño');
  assert.equal(e.x,2);
  assert.equal(e.acGravity,undefined);
 }
 // 12. Aceleración concede acciones y movimiento al propio turno o al inicio del turno aliado.
 {
  const {p}=setup({learned:{acHaste:1},talents:['acDilation2'],actions:3,acTachions:0,acOverload:0});
  session.selected='acHaste';assert.ok(session.valid(p,'acHaste',p.x,p.y));session.act(p.x,p.y);
  assert.equal(p.actions,4);assert.equal(p.acHasteMove,2);assert.deepEqual([p.acTachions,p.acOverload],[0,0]);
  assert.equal(session.valid(p,'acHaste',p.x,p.y),false);
 }
 {
  const {p}=setup({learned:{acHaste:1},talents:['acDilation2'],acTachions:0,acOverload:0});
  const ally={...p,id:'p1',name:'Ali',cls:'barbaro',x:1,y:2,actions:1,learned:{},talents:[],acUsed:{},acTachions:0,acOverload:0};
  session.state.party.push(ally);session.state.order.push('p1');
  session.selected='acHaste';assert.ok(session.valid(p,'acHaste',ally.x,ally.y));session.act(ally.x,ally.y);
  assert.deepEqual(ally.acHaste,{actions:2,move:2});
  const before=ally.actions;
  session.beginTurn(ally);
  assert.equal(ally.actions,before+2);assert.equal(ally.acHasteMove,2);assert.equal(ally.acHaste,undefined);
 }
 // 13. Devoración abisal respeta el tope de cinco taquiones y el uso por turno.
 {
  const {p,e}=setup({learned:{acAbyssDevour:1},acTachions:4,acOverload:2,hp:5});
  session.selected='acAbyssDevour';assert.ok(session.valid(p,'acAbyssDevour',e.x,e.y));session.act(e.x,e.y);
  assert.deepEqual([p.acTachions,p.acOverload,p.acUsed.acAbyssDevour],[5,0,1]);
  assert.ok(p.hp>5&&p.hp<=9);
  const snap=JSON.stringify(session.state);
  assert.equal(session.valid(p,'acAbyssDevour',e.x,e.y),false);
  assert.equal(JSON.stringify(session.state),snap);
  p.acUsed={};
  session.selected='acAbyssDevour';assert.ok(session.valid(p,'acAbyssDevour',e.x,e.y));session.act(e.x,e.y);
  assert.deepEqual([p.acTachions,p.acOverload],[5,0],'en el tope no genera sobrecarga ni sexto taquión');
 }
 // 14. Polimorfia se rompe con daño y aturde un turno; Reflejo atrae ataques enemigos.
 {
  const {p,e}=setup({acTachions:2,learned:{acSheep:1}});
  session.selected='acSheep';assert.ok(session.valid(p,'acSheep',e.x,e.y));session.act(e.x,e.y);
  assert.equal(e.acSheep,2);assert.equal(p.acTachions,1);
  const hp=e.hp;session.damage(e,1);
  assert.equal(e.hp,hp-1);assert.equal(e.acSheep,undefined,'recibir daño rompe Polimorfia');
 }
 {
  const {p,e}=setup({learned:{acSheep:1},acTachions:1});
  session.selected='acSheep';assert.ok(session.valid(p,'acSheep',e.x,e.y));session.act(e.x,e.y);
  e.wildPoison={p0:{count:1,power:1}};
  session.wildEndEffects(e);
  assert.equal(e.hp,99);assert.equal(e.acSheep,undefined,'el daño periódico también rompe Polimorfia');
 }
 {
  const {p,e}=setup({learned:{acSheep:1},acTachions:2},{dmg:4,maxActions:3});
  p.hp=50;
  session.selected='acSheep';assert.ok(session.valid(p,'acSheep',e.x,e.y));session.act(e.x,e.y);
  session.endTurn();
  assert.equal(e.acSheep,1);assert.equal(e.stun,0);assert.equal(p.hp,50,'Polimorfia aturde el primer turno enemigo');
  session.endTurn();
  assert.equal(e.acSheep,undefined);assert.equal(e.stun,0);assert.equal(p.hp,50,'el segundo turno también pierde ataque');
 }
 {
  const {p,e}=setup({learned:{acClone:1},talents:['acMirage2'],acTachions:2},{dmg:4,maxActions:1});
  p.hp=50;
  session.selected='acClone';assert.ok(session.valid(p,'acClone',2,2));session.act(2,2);
  assert.equal(p.acTachions,1);
  const copies=session.state.fam.filter(f=>f.acClone&&f.owner===p.id&&session.alive(f));
  assert.equal(copies.length,2);
  session.enemies51([e]);
  assert.equal(p.hp,50,'el enemigo prioriza atacar un reflejo');
  assert.ok(session.state.fam.some(f=>f.acClone&&f.hp===0),'un reflejo absorbe el golpe');
 }
 // 15. Dos Arcanistas mantienen recursos separados y el guardado conserva el estado arcano.
 {
  const {p,e}=setup({learned:{acDis:1},acTachions:0,acOverload:0});
  const p2={...p,id:'p1',name:'Segundo',x:1,y:2,learned:{acDis:1},acTachions:0,acOverload:0,acUsed:{},acCombat:{}};
  session.state.party.push(p2);session.state.order.push('p1');session.state.active=1;
  session.selected='acDis';assert.ok(session.valid(p2,'acDis',e.x,e.y));session.act(e.x,e.y);
  assert.deepEqual([p2.acTachions,p2.acOverload,p.acTachions,p.acOverload],[0,1,0,0]);
 }
 {
  session.draft=[{name:'Ena',cls:'arcanista',attrs:[0,0,0,0,5,0,0,0,0,0],level:1,portrait:1,
   weapon:0,gear:{armor:1},offhand:'none',learned:{acDis:1},talents:['acChance']}];
  session.start();
  session.newEncounter();
  const p=session.state.party[0];
  p.acTachions=3;p.acOverload=2;p.acUsed={acDis:1};p.acCombat={acDrainWill:1};p.acPrevState={x:1,y:1,hp:10,fv:4};
  const copy=JSON.parse(JSON.stringify(session.state));
  assert.equal(session.validImport(copy),true);
  const restored=session.initState(JSON.parse(JSON.stringify(copy)));
  const q=restored.party[0];
  assert.deepEqual([q.acTachions,q.acOverload,q.acUsed,q.acCombat,q.acPrevState],
   [3,2,{acDis:1},{acDrainWill:1},{x:1,y:1,hp:10,fv:4}]);
 }
 } finally { Math.random = previousRandom; }
});
