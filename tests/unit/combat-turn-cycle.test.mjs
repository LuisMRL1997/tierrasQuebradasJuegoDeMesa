import test from 'node:test';
import assert from 'node:assert/strict';
import {createTurnCycle, createTurnHooks} from '../../js/systems/combat-turns.mjs';
import {createBarbarianMastery} from '../../js/systems/barbarian-mastery.mjs';
import {createBaryonFamiliars} from '../../js/systems/baryon-familiars.mjs';
import {createBaryonWild} from '../../js/systems/baryon-wild.mjs';
import {createEnchanterMastery} from '../../js/systems/enchanter-mastery.mjs';

const beginStages=[
  'beginRelicTurn','beginOverdriveTurn','beginGrenadeTurn','beginCrystalTurn',
  'beginCombatTalentTurn','beginBurrowTurn','beginMysticTurn','beginArcaneStarsTurn',
  'beginArcaneTurn','beginEvocationControlTurn','beginEvocationTurn','beginStormTurn',
  'beginDistortionTurn','beginNormalizationTurn','beginWildTurn','beginEarthTurn',
  'beginWaterTurn','beginAirTurn','beginFamiliarTurn'
];
const endStages=[
  'endRelicTurn','endSpinTurn','endMysticTurn','endArcaneStarsTurn',
  'endArcaneTurn','endDistortionTurn','endWildTurn','endFamiliarTurn'
];
const enemyStages=['enemyArcaneRound','enemyWildRound'];

function fixture(overrides={}) {
  const calls=[];
  const hooks=Object.fromEntries([...beginStages,...endStages,...enemyStages].map(name=>[
    name,(next,...args)=>{
      calls.push([name,'before',...args]);
      const result=next(...args);
      calls.push([name,'after',...args]);
      return result;
    }
  ]));
  for (const name of ['beginBaseTurn','endBaseTurn','enemyBaseRound']) {
    hooks[name]=(...args)=>{
      calls.push([name,'base',...args]);
      return name;
    };
  }
  Object.assign(hooks,overrides);
  return {calls,cycle:createTurnCycle(hooks)};
}

function expected(stages,base,...args) {
  return [
    ...stages.map(name=>[name,'before',...args]),
    [base,'base',...args],
    ...stages.slice().reverse().map(name=>[name,'after',...args])
  ];
}

test('el ciclo de inicio conserva las 19 etapas y el orden de retorno',()=>{
  const {calls,cycle}=fixture();
  const hero={id:'p0'};
  assert.equal(cycle.beginTurn(hero),'beginBaseTurn');
  assert.deepEqual(calls,expected(beginStages,'beginBaseTurn',hero));
});

test('el ciclo de fin conserva las ocho etapas y el resultado del turno base',()=>{
  const {calls,cycle}=fixture();
  assert.equal(cycle.endTurn(),'endBaseTurn');
  assert.deepEqual(calls,expected(endStages,'endBaseTurn'));
});

test('la ronda enemiga prepara Arcano antes de entrar en la fase de Salvaje',()=>{
  const {calls,cycle}=fixture();
  assert.equal(cycle.enemyRound(),'enemyBaseRound');
  assert.deepEqual(calls,expected(enemyStages,'enemyBaseRound'));
});

test('la interrupción de una etapa no ejecuta las etapas interiores y conserva el retorno',()=>{
  const {calls,cycle}=fixture({beginArcaneTurn:()=>42});
  const hero={id:'p0'};
  assert.equal(cycle.beginTurn(hero),42);
  const outer=beginStages.slice(0,beginStages.indexOf('beginArcaneTurn'));
  assert.deepEqual(calls,[
    ...outer.map(name=>[name,'before',hero]),
    ...outer.slice().reverse().map(name=>[name,'after',hero])
  ]);
});

test('la fase enemiga de Salvaje se restaura incluso si el turno base lanza un error',()=>{
  const context={wildEnemyPhase:false};
  const {enemyWildRound}=createBaryonWild(context);
  const {cycle}=fixture({
    enemyWildRound,
    enemyBaseRound:()=>{
      assert.equal(context.wildEnemyPhase,true);
      throw new Error('ronda');
    }
  });
  assert.throws(()=>cycle.enemyRound(),/ronda/);
  assert.equal(context.wildEnemyPhase,false);
});

test('una Filotormenta pendiente impide avanzar a las etapas interiores del fin',()=>{
  let hero={spin25:true};
  const {endSpinTurn}=createBarbarianMastery({current:()=>hero});
  const {calls,cycle}=fixture({endSpinTurn});
  assert.equal(cycle.endTurn(),undefined);
  assert.deepEqual(calls,[['endRelicTurn','before'],['endRelicTurn','after']]);
  hero={spin25:false};
  assert.equal(cycle.endTurn(),'endBaseTurn');
});

test('el familiar actúa y comprueba la victoria antes de avanzar el turno',()=>{
  const p={id:'p0'};
  let done=true;
  const calls=[];
  const context={state:{phase:'battle'},current:()=>p,autoFamiliar:u=>calls.push(['auto',u]),
    check:()=>{calls.push('check');return done;},save:()=>calls.push('save'),render:()=>calls.push('render')};
  const {endFamiliarTurn}=createBaryonFamiliars(context);
  const next=()=>{calls.push('base');return 'base';};
  assert.equal(endFamiliarTurn(next),undefined);
  assert.deepEqual(calls,[['auto',p],'check','save','render']);
  calls.length=0;done=false;
  assert.equal(endFamiliarTurn(next),'base');
  assert.deepEqual(calls,[['auto',p],'check','base']);
  calls.length=0;p.windPending=true;
  endFamiliarTurn(next);
  assert.deepEqual(calls,[]);
});

test('Sobremarcha captura Adaptación antes de que el ciclo limpie Vínculo',()=>{
  const p={cls:'mistico',fv:3,hp:5,copyAlly:'p1'};
  const calls=[];
  const context={adapted:u=>u.copyAlly?'encantador':null,ecoSource:()=>({hp:1}),
    alive:u=>u?.hp>0,clearPhysical:u=>calls.push(['clear',u]),
    charge46:(u,n)=>calls.push(['charge',u,n]),effectiveAttr:()=>6,
    convert46:(u,n)=>calls.push(['convert',u,n])};
  const {beginOverdriveTurn}=createEnchanterMastery(context);
  const result=beginOverdriveTurn(u=>{delete u.copyAlly;calls.push('base');return 7;},p);
  assert.equal(result,7);
  assert.deepEqual(calls,[['clear',p],'base',['charge',p,2]]);
});

test('las reliquias de inicio se activan al regresar y solo para un héroe vivo',()=>{
  const p={hp:1};
  const calls=[];
  const hooks=createTurnHooks({alive:u=>u.hp>0},{
    emitRelicEvent:(name,{p})=>calls.push([name,p]),expireHourglassMove:()=>{}
  });
  assert.equal(hooks.beginRelicTurn(()=>{calls.push('base');return 8;},p),8);
  assert.deepEqual(calls,['base',['start_turn',p]]);
  calls.length=0;
  hooks.beginRelicTurn(()=>{p.hp=0;calls.push('base');},p);
  assert.deepEqual(calls,['base']);
});

test('Reloj de arena expira antes del fin solo cuando no hay selección obligatoria',()=>{
  const p={relicBattle:{firstTurn:true}};
  const calls=[],context={current:()=>p,state:{phase:'battle'}};
  const hooks=createTurnHooks(context,{emitRelicEvent:()=>{},expireHourglassMove:u=>calls.push(u)});
  for(const flags of [{windPending:true},{burrow:{ready:true}},{}]){
    delete p.windPending;delete p.burrow;
    Object.assign(p,flags);
    calls.length=0;
    hooks.endRelicTurn(()=>calls.push('base'));
    assert.deepEqual(calls,Object.keys(flags).length?['base']:[p,'base']);
  }
});

test('emerger se habilita después del turno interior y nunca si el héroe ha muerto',()=>{
  const p={hp:5,fv:1,burrow:{x:0,y:0,restore:true}};
  const context={alive:u=>u.hp>0,getStats:()=>({fv:2}),
    free:(x,y)=>x===9&&y===9,distance:(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y)),
    selected:'move'};
  const hooks=createTurnHooks(context,{emitRelicEvent:()=>{},expireHourglassMove:()=>{}});
  hooks.beginBurrowTurn(u=>assert.equal(u.burrow.ready,undefined),p);
  assert.deepEqual(p.burrow,{x:0,y:0,restore:true,ready:true,radius:9});
  assert.equal(p.fv,2);
  assert.equal(context.selected,'emerge');
  context.selected='move';
  delete p.burrow.ready;
  hooks.beginBurrowTurn(u=>{u.hp=0;},p);
  assert.equal(p.burrow.ready,undefined);
  assert.equal(context.selected,'move');
});
