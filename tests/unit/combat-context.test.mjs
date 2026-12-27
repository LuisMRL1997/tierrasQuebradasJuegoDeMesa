import test from 'node:test';
import assert from 'node:assert/strict';
import {createCombatContext} from '../../js/systems/combat-context.mjs';

test('la proyección de combate es diferida hasta que se construyen sus módulos', () => {
  let classes, previous, queries;
  let reads = 0;
  const context = createCombatContext({}, {
    classSystems: () => { reads++; return classes; },
    actionPipelinePrevious: () => { reads++; return previous; },
    queryPipeline: () => { reads++; return queries; }
  });
  assert.equal(reads, 0);
  assert.ok(Object.keys(context).includes('usesAura'));
  assert.equal(reads, 0);
  const usesAura = () => true;
  const act31 = () => 31;
  const reachable = () => [];
  classes = {auraRules: {usesAura}};
  previous = {act31};
  queries = {reachable};
  assert.equal(context.usesAura, usesAura);
  assert.equal(context.act31, act31);
  assert.equal(context.reachable, reachable);
  assert.equal(reads, 3);
  assert.equal(Object.getOwnPropertyDescriptor(context,'usesAura').set,undefined);
});

test('la composición conserva los accesores vivos y sus permisos', () => {
  let state = null, attacker = null;
  const context = createCombatContext({
    get state(){return state},
    get relicAttacker(){return attacker},
    set relicAttacker(value){attacker=value}
  }, {});
  const replacement = {phase:'battle'};
  state = replacement;
  assert.equal(context.state,replacement);
  context.relicAttacker = 'p0';
  assert.equal(attacker,'p0');
  assert.throws(()=>{context.state=null},TypeError);
});

test('cada contexto usa sus módulos y predecesores sin compartir estado', () => {
  let a = {auraRules:{usesAura:()=>1}};
  const first = createCombatContext({}, {classSystems:()=>a});
  const second = createCombatContext({}, {classSystems:()=>({auraRules:{usesAura:()=>2}})});
  assert.equal(first.usesAura(),1);
  assert.equal(second.usesAura(),2);
  a = {auraRules:{usesAura:()=>3}};
  assert.equal(first.usesAura(),3);
  assert.equal(second.usesAura(),2);
});

test('la proyección rechaza nombres duplicados sin evaluar dependencias', () => {
  assert.throws(
    ()=>createCombatContext({get usesAura(){assert.fail('lectura anticipada')}},{}),
    /Dependencia de combate duplicada: usesAura/
  );
});
