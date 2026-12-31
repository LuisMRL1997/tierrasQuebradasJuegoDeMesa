import test from 'node:test';
import assert from 'node:assert/strict';
import { createCampActions } from '../../js/systems/camp-actions.mjs';

function fixture(overrides = {}) {
  const calls = [];
  const first = {id:'p1',inventory:{},gear:{armor:1,relics:[]},weapon:0,offhand:'shield'};
  const second = {id:'p2',inventory:{},gear:{armor:1,relics:[]},weapon:0};
  const game = {phase:'camp',stage:0,gold:20,party:[first,second],buyFor:'p2',stock:{armor:[1],relic:['none']}};
  const actions = createCampActions({
    ITEMS:{bread:{price:3}}, ARM:[{}, {}, {price:8}], REL:{relic:{price:5,store:true}},
    WEAP:[[0,0,0,1],[0,0,0,2]], AMMO_BAGS:{knife:{prices:[5,8],counts:[5,10,15],name:'Bolsa'}},
    canWeapon:()=>true,canArmor:()=>true,relicCap:()=>2,
    addRelic:(state,key)=>calls.push([state,key]),...overrides
  });
  return {game,first,second,actions,calls};
}

test('comprar consumibles afecta solo al destinatario, con el coste exacto',()=>{
  const {game,first,second,actions}=fixture();
  assert.equal(actions.buy(game,'item','bread'),true);
  assert.deepEqual(first.inventory,{});
  assert.deepEqual(second.inventory,{bread:1});
  assert.equal(game.gold,17);
  game.buyFor='missing';
  actions.buy(game,'item','bread');
  assert.deepEqual(first.inventory,{bread:1});
});

test('la tienda conserva el desbloqueo compartido, sin cobro duplicado',()=>{
  const {game,actions}=fixture();
  assert.equal(actions.buy(game,'armor','2'),true);
  assert.deepEqual(game.stock.armor,[1,2]);
  assert.equal(game.gold,12);
  assert.equal(actions.buy(game,'armor','2'),false);
  assert.equal(game.gold,12);
});

test('las compras sin saldo suficiente no cambian el estado',()=>{
  const {game,actions}=fixture();
  game.gold=2;
  const before=structuredClone(game);
  assert.equal(actions.buy(game,'item','bread'),false);
  assert.equal(actions.buy(game,'armor','2'),false);
  assert.equal(actions.buyStoreRelic(game,'relic'),false);
  assert.deepEqual(game,before);
});

test('las bolsas se desbloquean tras la primera victoria, conservan los niveles y no rellenan municion',()=>{
  const {game,second,actions}=fixture();
  assert.equal(actions.buyAmmoBag(game,'knife'),null);
  game.phase='victory';
  assert.equal(actions.buyAmmoBag(game,'knife').level,1);
  assert.equal(actions.buyAmmoBag(game,'knife').level,2);
  assert.equal(actions.buyAmmoBag(game,'knife'),null);
  assert.equal(second.ammoBags.knife,2);
  assert.deepEqual(second.inventory,{});
  assert.equal(game.gold,7);
  game.phase='won';
  assert.equal(actions.bagsUnlocked(game),true);
  assert.equal(actions.buyAmmoBag(game,'knife'),null);
});

test('la bolsa de piedras ya no se vende: las piedras no se gastan',()=>{
  const {game,second,actions}=fixture({AMMO_BAGS:{stone:{prices:[5],counts:[0,7],name:'Bolsa de piedras'}}});
  game.phase='victory';
  assert.equal(actions.buyAmmoBag(game,'stone'),null);
  assert.equal(game.gold,20);
  assert.equal(second.ammoBags,undefined);
});

test('la compra de reliquias de tienda delega la creacion de cada unidad',()=>{
  const {game,actions,calls}=fixture();
  assert.equal(actions.buyStoreRelic(game,'relic'),true);
  assert.equal(actions.buyStoreRelic(game,'relic'),true);
  assert.equal(game.gold,10);
  assert.deepEqual(calls,[[game,'relic'],[game,'relic']]);
  game.phase='battle';
  assert.equal(actions.buyStoreRelic(game,'relic'),false);
});

test('la seleccion de equipo heredada conserva los requisitos y las manos ocupadas',()=>{
  const {game,first,actions}=fixture();
  actions.selectLegacyEquipment(game,first,'weapon','1');
  assert.equal(first.weapon,1);
  assert.equal(first.offhand,'none');
  actions.selectLegacyEquipment(game,first,'armor','2');
  assert.equal(first.gear.armor,1);
  game.stock.armor.push(2);
  actions.selectLegacyEquipment(game,first,'armor','2');
  assert.equal(first.gear.armor,2);
});

test('avanzar, reintentar y volver al archivo conservan el indice de encuentro',()=>{
  const {game,actions}=fixture({talentOptions:()=>[],canTalent:()=>false});
  assert.equal(actions.advanceMission(game),'encounter');
  assert.equal(game.stage,0);
  game.phase='lost';
  assert.equal(actions.advanceMission(game),'encounter');
  assert.equal(game.stage,0);
  game.phase='victory';
  assert.equal(actions.advanceMission(game),'encounter');
  assert.equal(game.stage,1);
  game.phase='won';
  assert.equal(actions.advanceMission(game),'archive');
  assert.equal(game.stage,1);
});

test('la mision espera talentos disponibles y el entrenamiento respeta el limite de nivel',()=>{
  const {game,first,actions}=fixture({talentOptions:()=>['talent'],canTalent:()=>true});
  game.phase='victory';
  first.tp=1;
  assert.equal(actions.advanceMission(game),null);
  assert.equal(game.stage,0);
  assert.equal(actions.canTrain(game),false);
  first.tp=0;
  assert.equal(actions.canTrain(game),true);
  first.level=100;
  assert.equal(actions.canTrain(game),false);
});
