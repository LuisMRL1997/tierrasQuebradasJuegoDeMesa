import test from 'node:test';
import assert from 'node:assert/strict';
import {createCombatPersonalActions} from '../../js/systems/combat-personal-actions.mjs';

function fixture() {
  const player={id:'p0',name:'Ada',cls:'barbaro',actions:2,hp:6,fv:1,level:3,
    armorDur:1,inventory:{stone:0,knife:0,shuriken:0,tomahawk:0}};
  const state={phase:'battle'};
  const calls=[];
  let talentRank=0;
  const context={state,selected:'rest',current:()=>player,alive:p=>p.hp>0,
    getStats:()=>({hp:10,fv:6,dur:5,armor:2}),freeEchoRest:()=>false,restRank:()=>0,
    restValue:()=>2,devotionRest:()=>0,echoRank:()=>0,grantPhysical:()=>calls.push('physical'),
    acFade:()=>false,acFadeRest:()=>calls.push('fade'),restore:(p,n)=>{p.hp=Math.min(10,p.hp+n);return p.hp-6},
    scavenger:p=>p.cls==='barbaro',hasTalent:(p,key)=>key===`baScavenge${talentRank}`,
    canUseSkill:()=>true,evPay:(p,key)=>calls.push(['pay',key]),log:message=>calls.push(message),
    save:()=>calls.push('save'),render:()=>calls.push('render')};
  return {player,state,calls,context,setTalentRank:value=>{talentRank=value},
    actions:createCombatPersonalActions(context)};
}

test('descansar conserva el orden de recuperación, gasto y persistencia',()=>{
  const f=fixture();
  f.actions.restAction();
  assert.equal(f.player.fv,3);
  assert.equal(f.player.actions,1);
  assert.deepEqual(f.calls,['Ada descansa: +2 FV.','save','render']);
  assert.equal(f.context.selected,'move');
});

test('reparar mantiene el límite de durabilidad y devuelve la selección a movimiento',()=>{
  const f=fixture();
  f.actions.repairAction();
  assert.deepEqual([f.player.actions,f.player.armorDur,f.player.armor,f.player.armorBroken],[1,4,2,false]);
  assert.match(f.calls[0],/repara 3 puntos/);
  assert.deepEqual(f.calls.slice(1),['save','render']);
});

test('recoger munición conserva los lotes por rango y la bonificación de Rebuscar',()=>{
  const f=fixture();
  f.setTalentRank(3);
  assert.deepEqual(f.actions.gatheredAmmo(f.player),{
    loot:{stone:5,knife:5,shuriken:2},label:'5 piedras, 5 cuchillos y 2 shurikens'
  });
  f.actions.collectStones();
  assert.deepEqual(f.player.inventory,{stone:5,knife:5,shuriken:2,tomahawk:0});
  assert.equal(f.player.baScavenged,true);
  assert.deepEqual(f.calls,[
    ['pay','collectStones'],'Ada recoge 5 piedras, 5 cuchillos y 2 shurikens.',
    'physical','Ada · Rebuscar permite una acción física adicional este turno.','save','render'
  ]);
});

test('los consumibles gratuitos y los proyectiles mantienen cada secuencia',()=>{
  const f=fixture(),{context,player,actions,calls}=f;
  Object.assign(context,{personalUsable:()=>true,evBonus:()=>0,
    THROW_ITEMS:{knife:{skill:'throwKnife'}},ITEMS:{potion:{name:'Poción'},bread:{name:'Pan'}},
    canThrow:(p,k)=>p.inventory.knife>0&&k==='throwKnife'});
  Object.assign(player.inventory,{potion:1,bread:1,knife:2});
  player.actions=0;
  actions.itemUse('bread');
  assert.equal(player.inventory.bread,1);
  assert.deepEqual(calls,[]);
  actions.itemUse('potion');
  assert.equal(player.inventory.potion,0);
  assert.equal(player.actions,0);
  assert.deepEqual(calls,['Ada utiliza Poción.','save','render']);
  actions.itemUse('knife');
  assert.equal(context.selected,'throwKnife');
  assert.equal(player.inventory.knife,2);
  assert.equal(calls.at(-1),'render');
});

test('la reposición conserva otros consumibles y excluye el tomahawk',()=>{
  const f=fixture();
  Object.assign(f.context,{THROW_ITEMS:{knife:{},stone:{},tomahawk:{}},
    AMMO_BAGS:{knife:{counts:[2,5]},stone:{counts:[4,8]}},bagLevel:()=>1});
  f.player.inventory.bread=3;
  f.actions.refillAmmo(f.player);
  assert.deepEqual(f.player.inventory,{stone:8,knife:5,shuriken:0,tomahawk:0,bread:3});
});
