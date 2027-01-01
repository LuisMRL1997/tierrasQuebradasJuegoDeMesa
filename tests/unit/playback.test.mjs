import test from 'node:test';
import assert from 'node:assert/strict';
import {CombatPlayback,describe} from '../../js/combat/playback.mjs';
import {blocksPlaybackInput} from '../../js/combat/playback-timing.mjs';

test('aparición, retirada y resurrección marcan cambios de ocupación incluso sin movimiento', () => {
  const hero = { id: 'p0', name: 'Ada', hp: 10, x: 0, y: 0 };
  const dead = { id: 'e0', name: 'Vigía', hp: 0, x: 1, y: 1 };
  const familiar = { id: 'f0', name: 'Familiar', hp: 2, x: 2, y: 2 };
  const state = { round: 1, party: [hero], enemies: [dead], fam: [] };
  const playback = new CombatPlayback();
  playback.begin(state, hero, 'Invocar');
  state.fam.push(familiar);
  playback.checkpoint(state);
  state.fam.pop();
  playback.checkpoint(state);
  dead.hp = 1;
  const events = playback.finish(state);
  assert.deepEqual(events.map(({targetId}) => targetId), ['f0', 'f0', 'e0']);
  assert.ok(events.every(event => !event.moved && blocksPlaybackInput([event])));
  assert.equal(blocksPlaybackInput([{ from: 1, to: 2 }]), false);
  assert.equal(blocksPlaybackInput([{ from: 0, to: 0 }]), false);
});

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
