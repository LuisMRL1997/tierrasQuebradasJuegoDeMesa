import test from 'node:test';
import assert from 'node:assert/strict';
import {createRelicCombat} from '../../js/systems/relic-combat.mjs';
import {REL} from '../../js/data/relics.mjs';

function fixture(keys = []) {
  const p = {id:'p0', name:'Ada', hp:6, fv:0, actions:3, attacks:0, casting:'hit',
    x:1, y:1, gear:{relics:[]}, relicBattle:{}, relicTurn:{}};
  const enemy = {id:'e0', name:'Enemigo', hp:10, x:2, y:1};
  const inventory = keys.map((key,i) => ({id:'r'+i,key}));
  p.gear.relics = inventory.map(r => r.id);
  let state = {phase:'battle', party:[p], enemies:[enemy], relicInventory:inventory};
  const impacts = [];
  let fail = false;
  const context = {
    get state() {return state;},
    get selected() {return p.casting;},
    restore(t,n) {const before=t.hp;t.hp=Math.min(10,t.hp+n);return t.hp-before;},
    getStats: () => ({hp:10,fv:10,move:3,critEvery:5}),
    log(){},
    grantPhysical(t,n){t.physical=(t.physical||0)+n;},
    alive: t => t?.hp>0,
    distance: (a,b) => Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y)),
    current: () => state.party[0],
    valid: () => true,
    contactBasic: () => true,
    contactSkill: k => k==='charge',
    rank: () => 2
  };
  const equipped = t => state.relicInventory.filter(r => t.gear.relics.includes(r.id)).map(r => REL[r.key]);
  const combat = createRelicCombat(context,{
    damageEnemyProtection(t,n) {
      if (fail) throw new Error('impacto fallido');
      const before=t.hp;
      t.hp=Math.max(0,t.hp-n);
      return before-t.hp;
    },
    hasRelic: (t,key) => equipped(t).some(r => r===REL[key]),
    equippedRelicDefs: equipped,
    onImpact: (game,t,before,attacker) => impacts.push({game,t,before,attacker})
  });
  return {p,enemy,combat,context,impacts,replace: value => {state=value;},fail: value => {fail=value;}};
}

test('el golpe emite los efectos una vez y atribuye también el daño de reliquia', () => {
  const {p,enemy,combat,impacts}=fixture(['boneDagger','predatorFang','raiderClaw']);
  const hit=combat.hurtLayer((p,t) => combat.damage(t,2));
  assert.equal(hit(p,enemy),2);
  assert.equal(enemy.hp,5);
  assert.equal(p.hp,8);
  assert.deepEqual(impacts.map(i=>i.before),[10,8,7,6]);
  assert.ok(impacts.every(i=>i.attacker===p));
  hit(p,enemy);
  assert.equal(enemy.hp,3);
  assert.equal(p.hp,8);
});

test('la atribución enemiga anidada se restaura aunque el delegado falle', () => {
  const {combat,enemy,p,impacts}=fixture(['heartShadow']);
  const outer={id:'e1',hp:10};
  const inner=combat.furyLayer(e=>{
    assert.equal(combat.attacker,e);
    throw new Error('fallo');
  });
  combat.attacker=outer;
  const attack=combat.enemyDamageLayer((e,t,n)=>{
    assert.throws(()=>inner(outer),/fallo/);
    assert.equal(combat.attacker,e);
    return combat.damage(t,n);
  });
  attack(enemy,p,2,false);
  assert.equal(combat.attacker,outer);
  assert.equal(impacts[0].attacker,enemy);
  assert.equal(enemy.hp,9);
  assert.equal(p.hp,5);
});

test('un fallo del daño adicional no deja desactivados los eventos siguientes', () => {
  const f=fixture(['starFragment','heart']);
  f.fail(true);
  assert.throws(()=>f.combat.emitRelicEvent('start_turn',{p:f.p}),/impacto fallido/);
  f.fail(false);
  f.combat.damage(f.p,2);
  assert.equal(f.p.hp,4);
  assert.equal(f.p.fv,2);
});

test('Ojo Silencioso restaura las marcas transitorias aunque falle un golpe', () => {
  for (const layer of ['hurtLayer','arcHitLayer']) {
    const {p,enemy,combat}=fixture(['silentEye','boneDagger']);
    const flag=layer==='hurtLayer'?'forcePulse33':'acFirstCrit';
    p[flag]=false;
    const hit=combat[layer](()=>{
      assert.equal(p[flag],true);
      throw new Error('fallo');
    });
    assert.throws(()=>hit(p,enemy,2),/fallo/);
    assert.equal(p[flag],false);
    assert.equal(p.relicBattle.silentEye,true);
    combat.damage(enemy,1);
    assert.equal(enemy.hp,9);
    assert.equal(p.relicBattle.boneDagger,undefined);
  }
});

test('la acción inválida no activa la pluma y la atribución se libera tras una excepción', () => {
  const {p,enemy,combat,context}=fixture(['destinyFeather','boneDagger']);
  context.valid=()=>false;
  const hit=combat.actionLayer(()=>{});
  hit(enemy.x,enemy.y);
  assert.equal(p.attacks,0);
  context.valid=()=>true;
  const fail=combat.actionLayer(()=>{
    combat.damage(enemy,1);
    throw new Error('fallo');
  });
  assert.throws(()=>fail(enemy.x,enemy.y),/fallo/);
  assert.equal(p.attacks,1);
  assert.equal(enemy.hp,8);
  combat.damage(enemy,1);
  assert.equal(enemy.hp,7);
});

test('núcleo y reloj consultan la campaña vigente y conservan los gastos históricos', () => {
  const {p,enemy,combat,context,replace}=fixture(['beggarCore','crackedHourglass']);
  combat.emitRelicEvent('start_turn',{p});
  const valid=combat.validLayer((p,k)=>p.actions>0);
  const spend=combat.spendLayer(()=>{throw new Error('gasto ordinario');});
  p.actions=0;
  assert.equal(valid(p,'move',1,2),true);
  assert.equal(p.actions,0);
  spend(p,'move');
  assert.equal(p.relicBattle.hourglassMove,0);
  assert.equal(valid(p,'relicDrain',enemy.x,enemy.y),true);
  spend(p,'relicDrain');
  combat.advancedLayer(()=>{})(p,'relicDrain',enemy,enemy.x,enemy.y,{});
  assert.equal(enemy.hp,9);
  assert.equal(p.hp,7);
  assert.equal(p.actions,0);
  assert.equal(combat.canUseBeggarCore(p),false);
  replace({...context.state,phase:'camp'});
  p.relicBattle={};
  assert.equal(combat.canUseBeggarCore(p),false);
});

test('los contextos de reliquias no comparten atacante ni estado', () => {
  const a=fixture(['heartShadow']);
  const b=fixture(['heartShadow']);
  a.combat.attacker=a.enemy;
  b.combat.damage(b.p,2);
  assert.equal(a.enemy.hp,10);
  assert.equal(b.enemy.hp,10);
  assert.equal(b.combat.attacker,null);
  assert.equal(a.combat.attacker,a.enemy);
});

test('los bonos de alcance y munición respetan las exclusiones y la pieza equipada', () => {
  const {p,combat}=fixture(['precisionLens','infinityCompass','hunterQuiver']);
  const range=combat.abilityRangeLayer((p,k,n)=>k==='self'?0:n+1);
  const throwRange=combat.ammoRangeLayer(()=>3);
  const ammo=combat.startingAmmoLayer(()=>2);
  assert.equal(range(p,'laser'),5);
  assert.equal(range(p,'charge'),3);
  assert.equal(range(p,'move'),3);
  assert.equal(range(p,'self'),0);
  assert.equal(throwRange(p,'throwKnife'),4);
  assert.equal(ammo(p,'knife'),4);
  assert.equal(ammo(p,'stone'),2);
  p.gear.relics=[];
  assert.equal(range(p,'laser'),3);
  assert.equal(throwRange(p,'throwKnife'),3);
  assert.equal(ammo(p,'knife'),2);
});

test('Mandíbula inmoviliza al primer enemigo que sobrevive a un golpe, una vez por combate', () => {
  const {p,enemy,combat}=fixture(['crocodileJaw']);
  const hit=combat.hurtLayer((p,t,n) => combat.damage(t,n));
  const doomed={id:'e1',name:'Débil',hp:1};
  hit(p,doomed,1);
  hit(p,enemy,0);
  assert.equal(p.relicBattle.crocodileJaw,undefined);
  assert.equal(enemy.root,undefined);
  hit(p,enemy,2);
  assert.equal(enemy.root,1);
  assert.equal(enemy.crocodileJawRoot,true);
  assert.equal(p.relicBattle.crocodileJaw,true);
  const other={id:'e2',name:'Otro',hp:10};
  hit(p,other,2);
  assert.equal(other.root,undefined);
  p.relicBattle={};
  other.root=3;
  hit(p,other,2);
  assert.equal(other.root,3,'no acorta una inmovilización previa');
});
