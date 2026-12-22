import test from 'node:test';
import assert from 'node:assert/strict';
import {CombatPlayback,describe} from '../../js/combat/playback.mjs';

test('preserva impactos, movimiento, salvamento y curación aunque el actor final sea otro',()=>{
  const ada={id:'p0',name:'Ada',hp:8,x:1,y:2},fox={id:'f1',name:'Zorro',hp:2,x:1,y:1};
  const foe={id:'e0',name:'Vigía',hp:5,x:3,y:2};
  const state={round:1,party:[ada],enemies:[foe],fam:[fox]}, r=new CombatPlayback();
  r.begin(state,ada,'Fin de turno');r.actor(state,foe,'Golpe');
  ada.hp=5;r.impact(state,ada,8,foe);r.impact(state,ada,5,foe);
  r.actor(state,fox,'Paso');fox.x++;r.checkpoint(state);
  ada.hp=7;r.checkpoint(state,'Curación');foe.hp=0;r.checkpoint(state);
  const final=structuredClone(state),events=r.finish(state);
  assert.deepEqual(events.filter(e=>e.target==='Ada').map(e=>[e.from,e.to]),[[8,5],[5,5],[5,7]]);
  assert.ok(events.some(e=>e.source==='Zorro'&&e.moved));
  assert.ok(events.some(e=>e.target==='Vigía'&&e.to===0));
  events.forEach(describe);r.clear();assert.deepEqual(state,final);
});
