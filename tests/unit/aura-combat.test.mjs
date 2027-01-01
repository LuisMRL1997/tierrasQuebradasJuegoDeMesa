import test from 'node:test';
import assert from 'node:assert/strict';
import * as auraCombat from '../../js/systems/aura-combat.mjs';

function fixture(overrides = {}) {
  const calls = [];
  const context = {
    state: {phase:'battle', party:[], enemies:[], fam:[]},
    alive: p => !!p && p.hp > 0,
    hasTalent: (p,k) => p.talents?.includes(k),
    rank: (p,k) => p.learned?.[k] || 0,
    echoRank: (p,k) => p.ranks?.[k] || 0,
    skillPool: p => Object.keys(p.learned || {}),
    getStats: () => ({hp:20,fv:8,saves:2,move:3,dur:4,armor:2}),
    distance: (a,b) => Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y)),
    log: message => calls.push(message),
    grantPhysical: (p,n=1) => {p.physical=(p.physical||0)+n;},
    THROW_SKILLS: {throwStone:'stone'},
    skillDef: () => ['','','',2],
    auraUse: () => true,
    weaponFamily: w => w,
    partyAuraKeys: ['baAuraAgility'],
    ARM: [{actions:1}],
    S: {enRepair:['Robot de reparación'],guardAura:['Aura de guardia']},
    ...overrides
  };
  // Las referencias cruzadas usan la misma conexión viva que el motor.
  for (const create of Object.values(auraCombat)) Object.assign(context,create(context));
  return {context,calls};
}

test('el agotamiento de Aura bloquea habilidades, no acciones básicas ni pulsos gratuitos', () => {
  const {context:c}=fixture();
  const p={cls:'encantador',weapon:3,learned:{pulse:1},fv:5,auraSpent:true};
  assert.equal(c.allowAuraSkill(p,'pulse'),false);
  assert.equal(c.allowAuraSkill(p,'hit'),true);
  p.bullets37=1;
  p.fv=2;
  assert.equal(c.allowAuraSkill(p,'pulse'),true);
  p.bullets37=0;
  p.auraSpent=false;
  p.fv=1;
  assert.equal(c.allowAuraSkill(p,'pulse'),false);
  p.empower=true;
  assert.equal(c.allowAuraSkill(p,'pulse'),true);
});

test('la carga de Aura se restaura tras una excepción', () => {
  const {context:c}=fixture({auraLoading:{old:true}});
  const before=c.auraLoading;
  assert.throws(()=>c.auraContext({new:true},game=>{
    assert.equal(c.auraLoading,game);
    throw Error('fallo');
  }),/fallo/);
  assert.equal(c.auraLoading,before);
});

test('perder Aura de Agilidad ajusta la reserva una sola vez', () => {
  const {context:c,calls}=fixture({auraValue:()=>1,effectiveAttr:()=>6});
  const source={cls:'barbaro',name:'Ada',hp:0,fv:4,saves:3,actions:3,talents:['baAuraAgility']};
  const ally={cls:'encantador',hp:24,fv:10,saves:3,actions:3};
  c.state.party=[source,ally];
  c.syncPartyAura();
  assert.equal(source.baInactive,true);
  assert.deepEqual([ally.hp,ally.fv,ally.saves,ally.actions],[20,8,2,2]);
  c.syncPartyAura();
  assert.equal(ally.actions,2);
  assert.equal(calls.length,1);
});

test('Ira alcanza seis puntos sin consumirla ni recuperar Furia automáticamente', () => {
  const {context:c,calls}=fixture();
  const p={cls:'barbaro',hp:5,talents:['baIra2'],baFurySpent:true,baIraPoints:4};
  c.earnIra(p,3);
  assert.equal(p.baIraPoints,4);
  c.earnIra(p,2);
  assert.deepEqual([p.baIraPoints,p.baFurySpent,p.baFuryBoost],[5,true,undefined]);
  c.generateIra(p,4);
  assert.equal(p.baIraPoints,6);
  assert.equal(calls.length,0);
  c.state={phase:'camp'};
  c.earnIra(p);
  assert.equal(p.baIraPoints,6);
});

test('los generadores principales no requieren Ira I y el Frenesí consume de forma explícita', () => {
  const {context:c}=fixture();
  c.S.baFrenzyCombat=['Frenesí de combate'];
  const p={id:'p0',cls:'barbaro',name:'Ada',hp:10,baIraPoints:5,talents:[]};
  assert.equal(c.generateIra(p),1);
  assert.equal(c.activateFrenzy(p,'baFrenzyCombat'),true);
  assert.deepEqual([p.baIraPoints,p.baFrenzyState.consumed,p.baFrenzyState.dexterity],[0,6,4]);
  c.S.baFrenzyChallenge=['Frenesí de desafío'];
  p.baIraPoints=3;
  assert.equal(c.activateFrenzy(p,'baFrenzyChallenge'),true);
  assert.deepEqual([p.baIraPoints,p.baFrenzyState.type,p.baFrenzyState.protection],[0,'baFrenzyChallenge',1]);
});

test('Ira I solo reacciona al primer daño efectivo de cada ciclo propio', () => {
  const {context:c}=fixture();
  const p={cls:'barbaro',name:'Ada',hp:10,baIraPoints:0,talents:['baIra']};
  c.reactiveIra(p);
  c.reactiveIra(p);
  assert.equal(p.baIraPoints,1);
  p.baIraReactiveUsed=false;
  c.reactiveIra(p);
  assert.equal(p.baIraPoints,2);
  p.hp=0;
  p.baIraReactiveUsed=false;
  c.reactiveIra(p);
  assert.equal(p.baIraPoints,2);
});

test('Segundo aliento restaura FV solo una vez al caer al umbral', () => {
  const {context:c}=fixture();
  const p={cls:'barbaro',hp:6,fv:1,talents:['baWind']};
  c.secondWind(p);
  assert.equal(p.fv,1);
  p.hp=5;
  c.secondWind(p);
  assert.equal(p.fv,8);
  p.fv=1;
  c.secondWind(p);
  assert.equal(p.fv,1);
});

test('el disparo preparado consume la reserva y no tres acciones', () => {
  const {context:c}=fixture();
  const p={actions:4,baFocusCount:4};
  c.loadedShot=()=>false;
  c.payShot(p,'focusShot');
  assert.equal(p.actions,1);
  c.loadedShot=()=>true;
  c.payShot(p,'focusShot');
  assert.equal(p.actions,1);
  assert.equal(p.baFocusCount,0);
});

test('las auras de guardia no se acumulan ni protegen tras agotamiento', () => {
  const {context:c}=fixture();
  const a={hp:10,x:0,y:0,guard26:{n:2}},b={hp:10,x:1,y:0,guard26:{n:5}};
  const t={hp:10,x:2,y:0};
  c.state.party=[a,b,t];
  assert.equal(c.protect26(t),3);
  b.auraSpent=true;
  assert.equal(c.protect26(t),2);
  a.hp=0;
  assert.equal(c.protect26(t),0);
});

test('la torreta solo se recarga con munición y por debajo de su capacidad', () => {
  const {context:c}=fixture({wildAmmoCount:p=>p.ammo,wildAmmoName:k=>k,round58:()=>4,wildConsume:p=>p.ammo--});
  const p={id:'p0',hp:10,ammo:2};
  const t={owner:'p0',hp:10,n:1,rounds32:Array(4).fill({power:1})};
  c.load32(p,t,'throwStone');
  assert.equal(t.rounds32.length,5);
  assert.equal(p.ammo,1);
  c.load32(p,t,'throwStone');
  assert.equal(t.rounds32.length,5);
  assert.equal(p.ammo,1);
});

test('el robot de reparación restaura una armadura rota y limita durabilidad temporal', () => {
  const {context:c}=fixture();
  const p={hp:10,name:'Luz',gear:{armor:0},armorBroken:true,armorDur:0,armor:0,actions:1,enRepair:{n:3}};
  c.repair35(p);
  assert.deepEqual([p.armorDur,p.armor,p.armorBroken,p.actions],[2,2,false,2]);
  for(let i=0;i<5;i++)c.repair35(p);
  assert.equal(p.armorDur,7);
});

test('Tiempo bala concede seis disparos sin FV independientemente del arma', () => {
  const {context:c}=fixture();
  const p={weapon:3,name:'Luz'};
  c.cast37(p,'enTime');
  assert.equal(p.bullets37,6);
  assert.equal(c.free37(p,'pulse'),true);
  p.weapon=0;
  assert.equal(c.free37(p,'pulse'),true);
  assert.equal(c.free37(p,'enIntense'),false);
  p.bullets37=0;
  assert.equal(c.free37(p,'pulse'),false);
});

test('el dueño temporal del daño se restaura incluso si falla la aplicación', () => {
  const {context:c}=fixture({source40:{id:'original'}});
  const before=c.source40, owner={id:'p0'};
  c.damage=()=>{
    assert.equal(c.source40,owner);
    throw Error('fallo');
  };
  assert.throws(()=>c.ownedDamage40(owner,{},4),/fallo/);
  assert.equal(c.source40,before);
});

test('Sobremarcha convierte cada tres cargas y conserva el sobrante', () => {
  const {context:c}=fixture();
  const p={hp:10,name:'Luz',drive46:2};
  c.charge46(p,5);
  assert.deepEqual([p.physical,p.drive46],[2,1]);
  c.state={phase:'camp'};
  c.charge46(p,5);
  assert.deepEqual([p.physical,p.drive46],[2,1]);
});

test('Recolector prepara un cuchillo por turno sin duplicarlo al repetir el inicio', () => {
  const {context:c}=fixture();
  c.log=()=>{};
  c.state={phase:'battle',stage:1,round:1};
  const p={cls:'encantador',hp:10,talents:['enCollector'],inventory:{stone:1}};
  c.collect36(p);
  c.collect36(p);
  assert.deepEqual(p.inventory,{stone:1,knife:1});
  c.state={...c.state,round:2};
  c.collect36(p);
  assert.equal(p.inventory.knife,2);
  c.state={phase:'camp'};
  c.collect36(p);
  assert.equal(p.inventory.knife,2);
});

test('Ingenio no se aplica a una forja ya gratuita ni tras su primer uso', () => {
  const {context:c}=fixture();
  const p={cls:'encantador',talents:['enGenius3'],learned:{enImprove:1,pulse:1}};
  assert.equal(c.geniusFree(p,'pulse'),true);
  p.hot45=2;
  assert.equal(c.geniusFree(p,'enImprove'),false);
  p.geniusUsed=true;
  assert.equal(c.geniusFree(p,'pulse'),false);
});

test('Frenesí de desafío solo provoca con daño directo y no se reinicia al cambiar de Frenesí', () => {
  const {context:c}=fixture();
  c.S.baFrenzyCombat=['Frenesí de combate'];
  c.S.baFrenzyChallenge=['Frenesí de desafío'];
  c.ownedDamage40=(p,t,n)=>n;
  c.battleReward=()=>{};
  const p={id:'p0',cls:'barbaro',name:'Ada',hp:20,baIraPoints:6,baFrenzyState:{type:'baFrenzyChallenge',turns:2,consumed:3,protection:1}};
  const a={id:'e0',name:'A',hp:20},b={id:'e1',name:'B',hp:20},imm={id:'e2',name:'I',hp:20,tauntImmune:true};
  c.battleHit(p,a,3,0,false);
  assert.equal(a.baChallenge,undefined,'el daño indirecto no provoca');
  c.battleHit(p,a,3,0,true);
  assert.deepEqual(a.baChallenge,{id:'p0',turns:1});
  assert.equal(p.baFrenzyProvoked,true);
  assert.equal(c.activateFrenzy(p,'baFrenzyCombat'),true);
  p.baIraPoints=6;
  assert.equal(c.activateFrenzy(p,'baFrenzyChallenge'),true);
  assert.equal(p.baFrenzyProvoked,true,'cambiar de Frenesí en el mismo turno no reinicia la provocación');
  c.battleHit(p,b,3,0,true);
  assert.equal(b.baChallenge,undefined);
  p.baFrenzyProvoked=false;
  c.battleHit(p,imm,3,0,true);
  assert.equal(imm.baChallenge,undefined,'respeta tauntImmune');
  assert.equal(p.baFrenzyProvoked,false);
  c.battleHit(p,b,3,0,true);
  assert.deepEqual(b.baChallenge,{id:'p0',turns:1});
});
