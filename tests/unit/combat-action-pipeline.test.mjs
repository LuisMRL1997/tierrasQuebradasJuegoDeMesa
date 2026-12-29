import test from 'node:test';
import assert from 'node:assert/strict';
import {createActionPipeline} from '../../js/systems/combat-action-pipeline.mjs';
import {createClassSystems} from '../../js/systems/combat-class-composition.mjs';
import {createCommonActionLayers} from '../../js/systems/combat-action-layers.mjs';
import {createBaryonTravelLayers} from '../../js/systems/baryon-travel.mjs';

const base = Object.fromEntries(['canUseSkill','valid','spend','advancedAct','act']
  .map(name => [name, () => name]));
const passthrough = new Proxy({}, {get: () => delegate => delegate});

test('la composición de acciones es diferida y cada sesión conserva sus predecesores', () => {
  const context = new Proxy({}, {get(){throw Error('lectura anticipada')}});
  const first = createActionPipeline(context,createClassSystems(context),passthrough,base);
  const second = createActionPipeline(context,createClassSystems(context),passthrough,base);
  assert.notEqual(first.previous,second.previous);
  assert.deepEqual(Object.keys(first.previous).sort(),[
    'auraUse','baUseOld','use31','use32','use33','use37','use39','use44','use45',
    'priorValidRadiant','aimValid','oldValid25','valid31','valid32','valid38','valid44',
    'aimAct','priorAction24','oldAct25','act31'
  ].sort());
  for(const key of Object.keys(first.previous)){
    assert.equal(typeof first.previous[key],'function');
    assert.notEqual(first.previous[key],second.previous[key]);
  }
});

test('el gasto conserva exactamente el orden histórico y el retorno de la base', () => {
  const trace = [];
  const wrap = name => delegate => (...args) => {
    trace.push([name,...args]);
    return delegate(...args);
  };
  const systems = new Proxy({}, {get: (_,owner) => new Proxy({}, {
    get: (_,name) => wrap(owner+'.'+name)
  })});
  const relic = new Proxy({}, {get: (_,name) => wrap('relic.'+name)});
  const pipeline=createActionPipeline({},systems,relic,{
    ...base,spend:(...args)=>{trace.push(['base',...args]);return 17}
  });
  const actor={id:'p0'};
  assert.equal(pipeline.spend(actor,'fireball',3),17);
  assert.deepEqual(trace,[
    'relic.spendLayer','rulesArcane.spendLayer','normalityBaryon.normSpendLayer',
    'waterBaryon.waterSpendLayer','base'
  ].map(name=>[name,actor,'fireball',3]));
});

test('recoger munición admite acciones físicas y consulta las dependencias vigentes', () => {
  const context={personalUsable:()=>true,physicalFor:()=>1,THROW_SKILLS:{}};
  const use=createCommonActionLayers(context).ammoUse(()=> 'base');
  const p={actions:0};
  assert.equal(use(p,'collectStones'),true);
  context.physicalFor=()=>0;
  assert.equal(use(p,'collectStones'),false);
  p.actions=1;
  assert.equal(use(p,'collectStones'),true);
  assert.equal(use(p,'move'),'base');
});

test('la salida de excavación respeta disponibilidad, alcance y ocupación', () => {
  const context={free:(x,y)=>x!==3,distance:(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))};
  const travel=createBaryonTravelLayers(context);
  const use=travel.useLayer(()=> 'base');
  const valid=travel.validationLayer(()=> 'base');
  const p={burrow:{ready:false,x:1,y:1,radius:5}};
  assert.equal(use(p,'emerge'),false);
  assert.equal(valid(p,'emerge',2,2),false);
  p.burrow.ready=true;
  assert.equal(use(p,'move'),false);
  assert.equal(use(p,'emerge'),true);
  assert.equal(valid(p,'emerge',2,2),true);
  assert.equal(valid(p,'emerge',3,2),false);
  assert.equal(valid(p,'emerge',7,2),false);
  delete p.burrow;
  assert.equal(valid(p,'move',2,2),'base');
});

test('las capas de clase y reliquias delegan la acción avanzada base en orden',()=>{
  const trace=[];
  const wrap=name=>delegate=>(...args)=>{trace.push([name,...args]);return delegate(...args)};
  const systems=new Proxy({}, {get:(_,owner)=>new Proxy({}, {
    get:(_,name)=>wrap(owner+'.'+name)
  })});
  const relic=new Proxy({}, {get:(_,name)=>wrap('relic.'+name)});
  const pipeline=createActionPipeline({},systems,relic,{
    ...base,advancedAct:(...args)=>{trace.push(['base',...args]);return 19}
  });
  const args=[{id:'p0'},'drain',{id:'e0'},2,3,{unarmed:4}];
  assert.equal(pipeline.advancedAct(...args),19);
  const names=trace.map(([name])=>name);
  assert.equal(names.at(-1),'base');
  assert.deepEqual(names.slice(0,-1),[
    'relic.advancedLayer','techniquesArcane.advancedActionLayer',
    'techniquesEther.evAdvancedLayer','tempestBaryon.stormAdvancedLayer',
    'distortionBaryon.distAdvancedLayer','normalityBaryon.normAdvancedLayer',
    'electricBaryon.electricAdvancedLayer','frostBaryon.frostAdvancedLayer',
    'wildBaryon.wildAdvancedLayer','earthBaryon.earthAdvancedLayer',
    'waterBaryon.waterAdvancedLayer','airBaryon.airAdvancedLayer','fireBaryon.fireActLayer',
    'rulesBaryon.prevAdvancedCJLayer'
  ]);
  for(const entry of trace) assert.deepEqual(entry.slice(1),args);
});
