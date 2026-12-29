import test from 'node:test';
import assert from 'node:assert/strict';
import {createSkillTextPipeline} from '../../js/systems/skill-text-pipeline.mjs';
import {createSkillDefinitionLayers} from '../../js/systems/skill-definition-layers.mjs';
import {createClassSystems} from '../../js/systems/combat-class-composition.mjs';

test('las cadenas de textos no leen el contexto al crearse y aíslan sus predecesores', () => {
  const context=new Proxy({}, {get(){throw Error('lectura anticipada')}});
  const first=createSkillTextPipeline(context,createClassSystems(context));
  const second=createSkillTextPipeline(context,createClassSystems(context));
  assert.notEqual(first.previous,second.previous);
  assert.deepEqual(Object.keys(first.previous).sort(),[
    'baDefOld','priorDefinition24','def32','def33','def37','def38','def39','def44','def45',
    'desc07','baDescOld','oldDesc32','descOld33','desc38','desc39','desc44','desc45'
  ].sort());
  for(const name of Object.keys(first.previous)){
    assert.equal(typeof first.previous[name],'function');
    assert.notEqual(first.previous[name],second.previous[name]);
  }
});

test('la definición base conserva las referencias del catálogo y consulta las estadísticas vigentes', () => {
  const entry=['Técnica','self',0,2,'Texto'];
  const context={S:{example:entry},WEAP:[],getStats:()=>({move:3})};
  const {base}=createSkillDefinitionLayers(context);
  const p={};
  assert.equal(base(p,'example'),entry);
  assert.deepEqual(base(p,'move'),['Mover','empty',3,0,'Avanza hasta 3 casilla(s) por una ruta libre.']);
  context.getStats=()=>({move:5});
  assert.equal(base(p,'move')[2],5);
});

test('los umbrales de rango conservan las acciones gratuitas y no escriben en la definición anterior', () => {
  const definition=Object.freeze(['Técnica','enemy',2,2,'Texto']);
  const context={rank:(p,k)=>p.rank,rankedFVCost:()=>7};
  const layers=createSkillDefinitionLayers(context);
  const ranked=layers.rankCost(()=>definition);
  for(const [rank,cost] of [[1,2],[2,2],[3,3],[4,3],[5,4]]){
    assert.equal(ranked({rank},'fireball')[3],cost);
  }
  assert.equal(ranked({rank:5},'bloodPrice'),definition);
  assert.equal(ranked({rank:5},'waterArmLash')[3],7);
  const free=Object.freeze(['Gratis','enemy',2,0,'Texto']);
  assert.equal(layers.rankCost(()=>free)({rank:5},'fireball'),free);
  assert.equal(definition[3],2);
});

test('las arrojadizas eligen el cuchillo conjurado cuando no queda munición normal', () => {
  const context={
    S:{throwKnife:['Lanzar cuchillo']},THROW_SKILLS:{throwKnife:'knife'},
    physicalFor:()=>1,scavenger:()=>false,gatheredAmmo:()=>({label:'piedras'}),
    ammoRange:(p,k)=>k==='throwConj'?4:2,ammoDamage:(p,k)=>k==='throwConj'?7:3
  };
  const layer=createSkillDefinitionLayers(context).ammunitionDefinition(()=>null);
  const p={inventory:{knife:0},conjured:{conjknives:[3,4]}};
  assert.deepEqual(layer(p,'throwKnife'),['Lanzar cuchillo','enemy',4,0,'7 daño · 2 disponibles · 1 acción física.']);
  p.inventory.knife=1;
  assert.equal(layer(p,'throwKnife')[2],2);
});

test('escalado y restricciones de movimiento no alteran las fichas del catálogo', () => {
  const context={areas58:new Set(['quake']),isArea58:()=>true,effectiveAttr:()=>6,general58:()=>2,skill58:()=>4,
    state:{enemies:[]},zone62:()=>true};
  const layers=createSkillDefinitionLayers(context);
  const entry=Object.freeze(['Terremoto','area',4,3,'Daño + Astucia']);
  const decorated=layers.scalingDefinition(()=>entry);
  const result=decorated({},'quake');
  assert.equal(result[4],'Daño + bono de Astucia · Área · Astucia +2 · Versatilidad +2');
  assert.equal(decorated({cls:'aruspice'},'quake')[4],result[4]+' · Poder de habilidad +4');
  assert.notEqual(result,entry);
  assert.equal(layers.scalingDefinition(()=>result)({},'quake'),result);
  assert.equal(entry[4],'Daño + Astucia');
  const move=layers.movementRestriction(()=>entry);
  assert.equal(move({cls:'barbaro',daze62:1},'move')[2],1);
  assert.equal(move({cls:'barbaro'},'hit'),entry);
  assert.equal(entry[2],4);
});
