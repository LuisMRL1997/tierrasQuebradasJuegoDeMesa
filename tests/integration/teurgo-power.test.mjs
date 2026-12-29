import test from 'node:test';
import assert from 'node:assert/strict';
import {characterModel} from '../helpers/character-model.mjs';
import {createCombatSession} from '../helpers/combat-session.mjs';
import {createRadianceTechniques} from '../../js/systems/radiance-techniques.mjs';

function hero(cls='aruspice',id='p0'){
  return {id,cls,name:id,level:5,attrs:[0,0,0,6,8,2,3,0,0,0],
    weapon:0,gear:{armor:1,relics:[]},hp:1,fv:8,actions:3,attacks:0,
    armor:0,armorDur:0,talents:[],learned:{heal:1,spiral:1,penance:1},
    used:{},talTurn:{},pain:{},saves:0,x:1,y:1};
}

test('Poder del sacrificio usa el déficit actual, no el daño histórico ni la forma',()=>{
  const c=characterModel();
  const p=hero();
  const max=c.getStats(p).hp;
  p.hp=max;
  const full=c.skill58(p,'spiral'),area=c.area58(p),basic=c.skill58(p,'hit');
  for(const [talents,step] of [[[],5],[['radMartyr'],4],[['radMartyr','radMartyr2'],3]]){
    p.talents=talents;
    for(const missing of [0,step-1,step,step*2+1]){
      p.hp=max-missing;
      const bonus=Math.floor(missing/step);
      assert.equal(c.skill58(p,'spiral'),full+bonus);
      assert.equal(c.skill58(p,'heal'),full+bonus);
      assert.equal(c.area58(p),area+bonus);
      assert.equal(c.skill58(p,'hit'),basic);
    }
    p.wolf=true;
    p.hp=max-step;
    assert.equal(c.skill58(p,'spiral'),full+1);
    delete p.wolf;
  }
  p.hp=0;
  assert.equal(c.skill58(p,'spiral'),full);
  p.hp=max;
  assert.equal(c.skill58(p,'spiral'),full);
  const other=hero('arcanista');
  const normal=c.skill58(other,'acDis');
  other.hp=c.getStats(other).hp;
  assert.equal(c.skill58(other,'acDis'),normal);
});

test('Entereza concede 2 Aguante por rango, con cinco niveles secuenciales',()=>{
  const c=characterModel(),p=hero();
  const endurance=c.effectiveAttr(p,4),max=c.getStats(p).hp;
  for(let i=1;i<=5;i++){
    const key='radFortitude'+(i===1?'':i);
    assert.ok(c.talentOptions(p).includes(key));
    assert.equal(c.canTalent(p,key),true);
    if(i<5)assert.equal(c.canTalent(p,'radFortitude'+(i+1)),false);
    p.talents.push(key);
    assert.equal(c.effectiveAttr(p,4),endurance+2*i);
    assert.equal(c.getStats(p).hp,max+4*i);
    assert.equal(c.canTalent(p,key),false);
  }
  assert.equal(c.initialTalent({...p,talents:['radFortitude5']}),false);
  assert.equal(c.canTalent(hero('barbaro'),'radFortitude'),false);
});

function world(cls='aruspice',missing=10){
  const c=createCombatSession(),p=hero(cls),a=hero('barbaro','p1');
  a.x=2;
  const e={id:'e0',name:'Rival',hp:100,max:100,x:3,y:1,range:1,armor:0,armorDur:0};
  c.state={party:[p,a],order:['p0','p1','e0'],active:0,phase:'battle',enemies:[e],fam:[],
    walls:[],log:[],stage:0,round:1,airZones:[],geysers:[],acZones:[]};
  p.hp=c.getStats(p).hp-missing;
  a.attrs[4]=30;
  a.hp=1;
  return {c,p,a,e};
}

test('la curación y el daño de la misma habilidad comparten el Poder de habilidad',()=>{
  let baseline;
  for(const missing of [0,5,10]){
    const {c,p,a,e}=world('aruspice',missing);
    const power=c.skill58(p,'penance');
    p.casting='penance';
    c.radiantAct(p,'penance',e);
    if(missing===0)baseline=100-e.hp;
    assert.equal(100-e.hp,baseline+missing/5);
    c.radiantAct(p,'penance',a);
    assert.equal(a.hp-1,4+power);
  }
});

test('la sanación directa no aumenta los PS máximos ni escala la regeneración automática',()=>{
  const {c,p,a}=world();
  const bonus=c.skill58(p,'heal');
  const max=c.getStats(a).hp;
  c.radiantAct(p,'heal',a);
  assert.equal(a.hp,1+3+bonus);
  const before=a.hp;
  c.restore(a,2);
  assert.equal(a.hp,before+2);
  a.hp=max-1;
  c.radiantAct(p,'heal',a);
  assert.equal(a.hp,max);
});

test('Curación prestada usa el poder del personaje que la ejecuta',()=>{
  const {c,p,a}=world('mistico',0);
  c.radiantAct(p,'heal',a);
  assert.equal(a.hp-1,3+c.skill58(p,'heal'));
});

test('Explosión coronaria congela el valor de sanación para todos los aliados',()=>{
  const {c,p,a}=world('aruspice',15);
  const power=c.skill58(p,'corona');
  const healing=p.level+4+power;
  const before=p.hp,max=c.getStats(p).hp;
  createRadianceTechniques(c).ultimateAct(p,'corona');
  assert.equal(p.hp,Math.min(max,before+healing));
  assert.equal(a.hp,1+healing);
});

test('Semilla vital conserva el Poder de habilidad del momento de siembra',()=>{
  const {c,p,a}=world();
  p.learned.seed=1;
  const healing=3+c.skill58(p,'seed');
  c.radiantAct(p,'seed',a);
  assert.equal(a.seed.heal,healing);
  p.hp=c.getStats(p).hp;
  assert.equal(a.seed.heal,healing);
});
