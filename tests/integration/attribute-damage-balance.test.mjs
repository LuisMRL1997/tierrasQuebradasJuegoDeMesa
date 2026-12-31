import test from 'node:test';
import assert from 'node:assert/strict';
import {createCombatSession} from '../helpers/combat-session.mjs';

function setup() {
  const s=createCombatSession();
  const p={id:'p0',name:'Hero',cls:'arcanista',attrs:Array(10).fill(0),level:5,
    weapon:0,hp:9,fv:4,actions:2,attacks:0,talents:[],learned:{acDis:1,acSing:1},
    gear:{armor:1,relics:[]},offhand:'none',inventory:{stone:2},
    used:{},talTurn:{},pain:{},saves:0,x:1,y:1,casting:'hit'};
  const e={id:'e0',name:'Enemy',hp:1000,max:1000,x:2,y:1,armor:0,armorDur:0};
  s.state={party:[p],enemies:[e],fam:[],walls:[],order:['p0'],active:0,
    phase:'battle',stage:1,round:1,log:[],airZones:[],geysers:[]};
  return {s,p,e};
}

test('Pericia escala el arma real por alcance, sin alterar el daño al invertir en Fuerza',()=>{
  const {s,p}=setup();
  const measure=()=>[s.getStats(p).dmg,s.ammoDamage(p,'throwStone'),
    s.weaponPower(p,'charge'),s.weaponPower(p,'acDis'),s.weaponPower(p,'acSing')];
  const baseline=measure();
  p.attrs[0]=24;
  assert.deepEqual(measure(),baseline);
  p.attrs[9]=8;
  assert.deepEqual(measure().map((v,i)=>v-baseline[i]),[4,2,4,2,1]);
  p.attrs[9]=16;
  assert.deepEqual(measure().map((v,i)=>v-baseline[i]),[8,4,8,4,2]);
  p.attrs[9]=0;
  p.attrs[3]=8;
  assert.equal(s.skill58(p,'acDis'),4);
  assert.equal(s.skill58(p,'acSing'),2);
  assert.equal(s.skill58(p,'heal'),4);
  p.attrs[6]=12;
  assert.equal(s.skill58(p,'heal'),8);
  assert.equal(s.getStats(p).general,4);
});

test('el motor distingue la penetración de habilidad y daño directo; no impone un daño mínimo normal',()=>{
  const {s,p,e}=setup();
  const hit=(key,fn,armor)=>{
    p.casting=key;p.attacks=0;e.armor=armor;
    const before=e.hp;
    fn();
    return before-e.hp;
  };
  p.attrs[3]=8;
  assert.equal(hit('hit',()=>s.hurt(p,e,5,0,false,false),100),0);
  assert.equal(hit('acDis',()=>s.acHit(p,e,5),100),2);
  assert.equal(hit('charge',()=>s.hurt(p,e,5,0,false,true),100),2);
  const unprotected=hit('acDis',()=>s.acHit(p,e,5),0);
  assert.equal(hit('acDis',()=>s.acHit(p,e,5),3),unprotected-3);
  assert.equal(hit('hit',()=>s.damage(e,7,{direct:3,penetration:2}),100),5);
  assert.equal(hit('hit',()=>s.damage(e,7,{direct:7}),100),7);
  e.initiative53=true;e.saves=1;
  assert.equal(hit('hit',()=>s.damage(e,7,{direct:7}),100),0);
  assert.equal(e.saves,0);
});
