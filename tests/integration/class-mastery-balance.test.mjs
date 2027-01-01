import test from 'node:test';
import assert from 'node:assert/strict';
import {createCombatSession} from '../helpers/combat-session.mjs';
import {withArcaneMastery} from '../../js/systems/arcane-mastery-damage.mjs';

function setup(){
  const s=createCombatSession();
  const p={id:'p0',name:'Ada',cls:'arcanista',level:10,attrs:Array(10).fill(0),
    weapon:0,hp:9,fv:10,actions:4,attacks:0,gear:{armor:1,relics:[]},offhand:'none',
    talents:[],learned:{acDis:1,acSing:1},inventory:{stone:0},used:{},talTurn:{},
    pain:{},saves:0,x:1,y:1,casting:'hit'};
  const e=(id,x,y)=>({id,name:id,hp:1000,max:1000,x,y,armor:0,armorDur:0});
  const a=e('e0',3,1),b=e('e1',3,2),c=e('e2',5,1);
  s.state={party:[p],enemies:[a,b,c],fam:[],walls:[],order:['p0'],active:0,
    phase:'battle',stage:1,round:1,log:[],airZones:[],geysers:[],acZones:[]};
  s.render=()=>{};s.save=()=>true;
  return {s,p,a,b,c};
}

test('Lluvia de estrellas es aprendible, tiene cinco rangos y paga acción, FV y taquión',()=>{
  const {s,p,a,b,c}=setup();
  p.attrs[8]=6;p.attrs[9]=8;p.attrs[3]=6;p.acTachions=2;
  assert.equal(s.canRank(p,'acStar'),true);
  assert.equal(s.canUseSkill(p,'acStar'),false);
  p.learned.acStar=1;
  assert.ok(s.availableSkills(p).includes('acStar'));
  assert.equal(s.skillDef(p,'acStar')[1],'area');
  assert.equal(s.skillDef(p,'acStar')[3],2);
  p.acTachions=0;
  assert.equal(s.canUseSkill(p,'acStar'),false);
  p.acTachions=2;
  p.actions=0;
  assert.equal(s.canUseSkill(p,'acStar'),false);
  p.actions=4;
  assert.ok(s.valid(p,'acStar',3,1));
  assert.ok(s.valid(p,'acStar',2,2)); // centro sin unidad
  const expected=3+s.armContribution(p,false,true,true)+s.skill58(p,'acStar');
  const fv=p.fv,actions=p.actions;
  s.selected='acStar';s.act(3,1);
  assert.equal(a.hp,1000-expected);
  assert.equal(b.hp,1000-expected);
  assert.equal(c.hp,1000);
  assert.equal(p.fv,fv-2);
  assert.equal(p.actions,actions-1);
  assert.equal(p.acTachions,1);
  assert.equal(p.talTurn.acMasteryUsed,undefined);
  for(let rank=1;rank<=5;rank++){
    p.learned.acStar=rank;
    assert.equal(s.skillDef(p,'acStar')[3],2+Number(rank>=3)+Number(rank>=5));
    assert.equal(s.canRank(p,'acStar'),rank<5 && p.level>=3+2*rank);
  }
});

test('la Maestría arcana añade daño directo al primer ataque individual, no al área ni golpe normal',()=>{
  const {s,p,a,b}=setup();
  p.attrs[8]=6;a.armor=100;b.armor=100;
  p.casting='acSing';
  assert.equal(s.acHit(p,a,2),0);
  p.casting='hit';
  assert.equal(s.hurt(p,a,3,0,false,false),0);
  assert.equal(p.talTurn.acMasteryUsed,undefined);
  p.casting='acDis';
  assert.equal(s.acHit(p,a,3),2);
  assert.equal(s.acHit(p,b,3),0);
  assert.equal(p.talTurn.acMasteryUsed,true);
  s.beginTurn(p);
  assert.notEqual(p.talTurn.acMasteryUsed,true);
  p.casting='acDis';
  assert.equal(s.acHit(p,b,3),2);
});

test('Adaptación del Místico hereda la Maestría arcana, no el préstamo ordinario',()=>{
  const p={cls:'arcanista',ecoBorrowing:true,talTurn:{}};
  const c={ARC:{acDis:['Desintegrar','enemy']},effectiveAttr:()=>9,adapted:()=>null};
  assert.deepEqual(withArcaneMastery(c,p,'acDis',3),{total:3,defense:0});
  c.adapted=()=> 'arcanista';
  const hit=withArcaneMastery(c,p,'acDis',3);
  assert.equal(hit.total,6);
  assert.equal(hit.defense.direct,3);
  assert.equal(withArcaneMastery(c,p,'acDis',3).total,3);
});
