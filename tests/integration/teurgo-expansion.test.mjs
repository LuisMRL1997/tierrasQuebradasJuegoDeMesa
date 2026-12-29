import test from 'node:test';
import assert from 'node:assert/strict';
import {characterModel} from '../helpers/character-model.mjs';
import {createCombatSession} from '../helpers/combat-session.mjs';

function world(talents=[]){
  const c=createCombatSession();
  const hero=(id,cls,x,y)=>({id,cls,name:id,level:5,attrs:[0,0,10,4,20,10,0,0,0,0],weapon:0,
    gear:{armor:1,relics:[]},hp:30,fv:10,actions:3,attacks:0,saves:0,armor:0,armorDur:0,
    talents:[],learned:{},used:{},talTurn:{},pain:{},x,y,inventory:{},conjured:{}});
  const p=hero('p0','aruspice',2,2),a=hero('p1','barbaro',2,3);
  p.talents=talents;
  p.learned={heal:1,tiger:1,bear:1,herbal:1,expiation:1,radTransfusion:1,radPrayer:1,
    radConsecration:1,radGrass:1,radDrainingSeeds:1,radTempt:1};
  const e={id:'e0',name:'Rival',hp:100,max:100,x:3,y:2,range:1,armor:0,armorDur:0};
  const f={...e,id:'e1',name:'Rival distante',x:8,y:8};
  c.state={party:[p,a],order:['p0','p1'],active:0,phase:'battle',enemies:[e,f],fam:[],
    walls:[],log:[],stage:0,round:1,airZones:[],geysers:[],acZones:[],items:{},traits:[]};
  c.save=()=>true;c.render=()=>{};
  const cast=(k,target=p)=>{assert.ok(c.valid(p,k,target.x,target.y),k);c.selected=k;c.act(target.x,target.y)};
  return {c,p,a,e,f,cast};
}

test('ciervo I y II no aumentan el movimiento base ni otros alcances, reservan una acción',()=>{
  const base=world(),normal=base.c.getStats(base.p).move;
  for(const [talents,bonus] of [[['deer'],0],[['deer','deer2'],2]]){
    const {c,p}=world(talents);
    assert.equal(c.getStats(p).move,normal);
    assert.equal(c.abilityRange(p,'heal'),base.c.abilityRange(base.p,'heal'));
    c.beginTurn(p);
    assert.equal(p.radDeerMove,true);
    assert.equal(c.skillDef(p,'move')[2],normal+bonus);
    assert.equal(c.abilityRange(p,'heal'),base.c.abilityRange(base.p,'heal'));
    p.actions=0;
    assert.equal(c.valid(p,'move',1,2),true);
    assert.equal(c.valid(p,'heal',2,2),false);
    c.spend(p,'move');
    assert.equal(p.actions,0);
    assert.ok(!p.radDeerMove);
    assert.equal(c.skillDef(p,'move')[2],normal);
    assert.equal(c.valid(p,'move',1,2),false);
    c.beginTurn(p);
    assert.ok(p.radDeerMove);
  }
});
test('ciervo II requiere I y no cambia coste de transformaciones',()=>{
  const {c,p}=world();
  const model=characterModel();
  assert.equal(model.canTalent(p,'deer2'),false);
  p.talents=['deer'];
  assert.equal(model.canTalent(p,'deer2'),true);
  const a=p.actions;
  c.spend(p,'tiger');
  assert.equal(p.actions,a);
});
test('transfusión sin acción, con FV y sufrimiento; rezo reactiva solo límite de turno',()=>{
  const {c,p,cast}=world();
  const hp=p.hp,actions=p.actions,fv=p.fv,power=c.skill58(p,'heal');
  cast('radTransfusion');
  assert.equal(p.hp,hp-3);
  assert.equal(p.fv,fv-1);
  assert.equal(p.actions,actions);
  assert.equal(p.burnPain,1);
  assert.ok(c.skill58(p,'heal')>=power+2);
  assert.equal(c.canUseSkill(p,'radTransfusion'),false);
  cast('radPrayer');
  assert.equal(p.hp,hp-7);
  assert.equal(p.actions,actions);
  assert.equal(c.canUseSkill(p,'radTransfusion'),true);
  assert.equal(c.canUseSkill(p,'radPrayer'),false);
});
test('consagración sana aliados, daña enemigos, cobra PS y crea un solo campo aprendido',()=>{
  const {c,p,a,e,f,cast}=world(['radFlourish']);
  a.hp=1;const hp=p.hp;
  cast('radConsecration');
  assert.equal(p.hp,hp-3);
  assert.ok(a.hp>1);
  assert.ok(e.hp<100);
  assert.equal(f.hp,100);
  assert.equal(c.canUseSkill(p,'radConsecration'),false);
  assert.equal(p.radGrass.expiresRound,3);
  assert.equal(p.radGrassUsed,undefined);
  assert.equal(c.canUseSkill(p,'radGrass'),false);
  a.hp=1;c.beginTurn(a);assert.ok(a.hp>1);
  const heals=c.state.log.filter(s=>s.includes('Campo de hierba:')).length;
  c.beginTurn(a);assert.equal(c.state.log.filter(s=>s.includes('Campo de hierba:')).length,heals);
  c.state.round=3;
  assert.equal(c.canUseSkill(p,'radGrass'),true);
});
test('semillas no dañan y crean campo al morir enemigo; tentar no reinicia cooldown personal',()=>{
  const {c,p,e,cast}=world();
  cast('radDrainingSeeds',e);
  assert.equal(e.hp,100);
  assert.equal(c.valid(p,'radDrainingSeeds',e.x,e.y),false);
  p.actions=3;
  cast('expiation',e);
  assert.equal(e.expiated,true);
  cast('radTempt',e);
  assert.ok(!e.expiated);
  assert.equal(c.canUseSkill(p,'expiation'),false);
  c.damage(e,999);
  assert.equal(p.radGrass.x,e.x);
  assert.equal(p.radGrass.y,e.y);
});
test('última voluntad exige habilidades aprendidas y mantiene límites',()=>{
  const {c,p,e,a}=world(['radLastWill','radLastWill2','radLastWill3']);
  a.hp=1;
  c.damage(p,999);
  assert.equal(p.hp,0);
  assert.ok(p.radLastWillUsed);
  assert.ok(e.hp<100);
  assert.ok(a.hp>1);
  assert.ok(p.radGrass);
  assert.equal(c.state.fam.filter(f=>f.herbal&&f.hp>0).length,1);
  const enemyHp=e.hp;
  c.damage(p,999);
  assert.equal(e.hp,enemyHp);

  const other=world(['radLastWill','radLastWill2','radLastWill3']);
  other.p.learned={};
  other.c.damage(other.p,999);
  assert.equal(other.e.hp,100);
  assert.equal(other.p.radGrass,undefined);
  assert.equal(other.c.state.fam.length,0);
});
test('rito fúnebre solo en la primera baja propia del combate',()=>{
  const {c,p,e,f,cast}=world(['radFuneral']);
  e.hp=1;f.x=4;f.y=2;
  cast('expiation',e);
  assert.equal(p.radFuneralUsed,true);
  assert.ok(f.hp<100);
});

test('ciervo consume su reserva en la acción real sin descontar las normales',()=>{
  const {c,p,cast}=world(['deer','deer2']);
  c.beginTurn(p);
  const count=p.actions;
  cast('move',{x:1,y:2});
  assert.equal(p.x,1);
  assert.equal(p.actions,count);
  assert.ok(!p.radDeerMove);
  assert.ok(!p.radDeerSpent);
  cast('move',{x:0,y:2});
  assert.equal(p.actions,count-1);
});

test('una Herbal viva bloquea la plantación de Última voluntad III',()=>{
  const {c,p}=world(['radLastWill','radLastWill2','radLastWill3']);
  const herbal={id:'fherbp0',owner:p.id,name:'Herbal',x:1,y:2,hp:3,max:3,dmg:0,armor:0,herbal:true,stationary:true,heal:1};
  c.state.fam.push(herbal);
  c.damage(p,999);
  assert.equal(p.hp,0);
  assert.equal(c.state.fam.length,1);
  assert.equal(herbal.hp,0);
  assert.equal(herbal.radPosthumous,undefined);
});

test('Anillo de la Persistencia impide activar Última voluntad si salva al héroe',()=>{
  const {c,p,e}=world(['radLastWill','radLastWill2','radLastWill3']);
  // El inventario legado admite la referencia de la reliquia directamente.
  p.gear.relics=['persistenceRing'];
  c.damage(p,999);
  assert.equal(p.hp,1);
  assert.ok(!p.radLastWillUsed);
  assert.equal(e.hp,100);
});
