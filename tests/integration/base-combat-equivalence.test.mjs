import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createCombatSession} from '../helpers/combat-session.mjs';

test('equivalencia 9.2: reglas de golpe, munición, consumibles y desplazamiento',()=>{
  const s=createCombatSession(),trace=[],effects=[],rolls=[];
  const old=Math.random;
  Math.random=()=>{rolls.push(.4);return .4};
  try {
    s.save=()=>{effects.push('save');return true};
    s.render=()=>effects.push('render');
    const p={id:'p0',name:'Ada',cls:'barbaro',attrs:Array(10).fill(5),level:10,
      weapon:0,hp:3,fv:0,actions:3,attacks:0,talents:[],learned:{},
      gear:{armor:1,relics:[]},offhand:'none',inventory:{bread:2,water:2,gel:1,knife:2},
      conjured:{},used:{},talTurn:{},pain:{},saves:0,x:1,y:1,casting:'hit'};
    const e={id:'e0',name:'Enemigo',hp:100,max:100,x:2,y:1,armor:0,armorDur:0,bleedTurns:2};
    s.state={party:[p],enemies:[e],fam:[],walls:[],order:['p0'],active:0,phase:'battle',stage:0,round:1,log:[],airZones:[],geysers:[]};
    function record(label,fn){trace.push([label,fn(),s.selected,structuredClone(s.state),[...effects]])}
    record('bread',()=>s.itemUse('bread'));
    record('water',()=>s.itemUse('water'));
    record('knife',()=>s.itemUse('knife'));
    record('gel',()=>s.itemUse('gel'));
    record('throw',()=>s.canThrow(p,'throwKnife'));
    record('damage',()=>s.ammoDamage(p,'throwKnife'));
    record('range',()=>s.ammoRange(p,'throwKnife'));
    record('hurt',()=>s.hurt(p,e,2,0,false,false));
    record('wound',()=>s.woundTick(e,2,'Hemorragia'));
    record('travel',()=>s.enemyTravel(e,{x:3,y:1,d:1}));
    record('refill',()=>s.refillAmmo(p));
    record('bonus',()=>s.evBonus(p,'move'));
    record('pay',()=>s.evPay(p,'move'));
    const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
    const result={entries:trace.length,randomCalls:rolls.length,stateHash:digest(trace),randomHash:digest(rolls)};
    console.log('EQUIVALENCIA92',JSON.stringify(result));
    assert.deepEqual(result,{
      entries:13,randomCalls:0,
      stateHash:'cb04584ad6a0a73afa8dd6483bf960baa5def85c94521b36de5a9cf1e73b0cb9',
      randomHash:'4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
    });
  } finally {Math.random=old}
});
