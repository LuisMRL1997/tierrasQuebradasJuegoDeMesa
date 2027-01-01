import test from 'node:test';
import assert from 'node:assert/strict';
import {composeBattleRenderer} from '../../js/ui/battle-render-pipeline.mjs';
import {backpack} from '../../js/ui/battle-inventory-controls.mjs';
import {automaticTurn} from '../../js/ui/battle-school-controls.mjs';

test('la composición conserva las consultas previas al render fuera del combate', () => {
  const calls=[];
  const context={
    mode:'setup',state:null,selected:'move',
    ecoRestore:()=>calls.push('eco'),
    resolveResonance:()=>calls.push('resonance'),
    checkLinks:()=>calls.push('links'),
    acStarReady:()=>{calls.push('stars');return false}
  };
  const render=composeBattleRenderer(()=>calls.push('base'),context);
  render();
  assert.deepEqual(calls,['eco','resonance','links','base']);
});

function autoFixture() {
  let callback,ended=0,delay;
  const cancelled=[];
  const p={id:'p0',actions:0};
  const button={parentElement:{parentElement:{insertBefore(){}}}};
  const nodes={'#end':button,'#autoTurn':{},'#app .status small':{}};
  const context={
    mode:'battle',state:{phase:'battle',round:1,autoTurn:true},
    current:()=>p,alive:()=>true,pendingReserved:()=>false,
    $:key=>nodes[key],document:{createElement:()=>({style:{}})},
    setTimeout:(fn, ms)=>{callback=fn;delay=ms;return 7},clearTimeout:id=>cancelled.push(id),
    endTurn:()=>{ended++}
  };
  const render=automaticTurn(()=>{},context);
  return {context,p,render,cancelled,fire:()=>callback(),get ended(){return ended},get delay(){return delay}};
}

test('el turno automático se cancela al redibujar y no actúa sobre otra campaña', () => {
  const f=autoFixture();
  f.render();
  assert.equal(f.delay,0);
  f.render();
  assert.deepEqual(f.cancelled,[7]);
  f.context.state={...f.context.state};
  f.fire();
  assert.equal(f.ended,0);
});

test('el turno automático respeta acciones restantes y reservas', () => {
  const f=autoFixture();
  f.render();
  f.p.actions=1;
  f.fire();
  assert.equal(f.ended,0);
  f.p.actions=0;
  f.render();
  f.context.pendingReserved=()=>true;
  f.fire();
  assert.equal(f.ended,0);
  f.context.pendingReserved=()=>false;
  f.render();
  f.fire();
  assert.equal(f.ended,1);
});

test('la mochila no falla si el tablero ya se retiró al ganar un combate de zona', () => {
  const calls=[];
  const context={mode:'battle',current:()=>({id:'p0'}),getStats:()=>({}),$:()=>null};
  assert.doesNotThrow(backpack(()=>calls.push('base'),context));
  assert.deepEqual(calls,['base']);
});
