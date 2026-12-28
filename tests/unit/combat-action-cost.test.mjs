import test from 'node:test';
import assert from 'node:assert/strict';
import {spendBase,spendRelicAction,createPhysicalReserve} from '../../js/systems/combat-action-cost.mjs';

function fixture(cost=2) {
  const p={name:'Ada',cls:'barbaro',hp:10,fv:5,actions:2,talTurn:{}};
  const calls=[];
  const no=()=>false;
  const api={
    skillDef:()=>['Acción','enemy',1,cost],useAmmo33:no,wildConsume(){},
    geniusFree:no,log:t=>calls.push(t),adaptationFree:no,airRank:no,quickFree:no,
    fireRank:no,skillPool:()=>['charge'],isShout24:no,isShot:no,payShot(){},
    freePath:no,evBonus:no,evPay(){},burnPenalty:()=>3,
    usesAura:p=>['barbaro','encantador'].includes(p.cls),
    syncPartyAura:()=>calls.push('aura'),acFadeGain(){},evOverexert(){},
    chaosCount:p=>p.chaosLoads||0,immune31:no,hasTalent:no,
    action24:{},EN37:[],BA25:[],S:{charge:['Carga']}
  };
  return {p,api,calls};
}

test('el gasto normal prepara el lanzamiento y descuenta acciones y FV exactamente una vez', () => {
  const {p,api}=fixture();
  p.baExtra26=3;
  spendBase(api,p,'charge');
  assert.equal(p.actions,1);
  assert.equal(p.fv,3);
  assert.equal(p.casting,'charge');
  assert.equal(p.castMagic,true);
  assert.equal(p.baExtra26,undefined);
  assert.deepEqual(api.action24,{cost:2,skill:true});
});

test('Potenciación consume el bono antes de las reservas de FV', () => {
  const {p,api}=fixture();
  p.empower=4;
  spendBase(api,p,'charge');
  assert.equal(p.actions,1);
  assert.equal(p.fv,5);
  assert.equal(p.castBonus,4);
  assert.equal(p.empower,0);
  assert.equal(api.action24.cost,0);
});

test('la última FV agota el Aura y sincroniza al grupo', () => {
  const {p,api,calls}=fixture();
  p.fv=2;
  spendBase(api,p,'charge');
  assert.equal(p.fv,0);
  assert.equal(p.auraSpent,true);
  assert.equal(calls[0],'aura');
  assert.match(calls[1],/Aura agotada/);
});

test('el sobreesfuerzo conserva las cargas de Radiancia y Disformidad', () => {
  const radiant=fixture(4);
  Object.assign(radiant.p,{cls:'aruspice',fv:1});
  spendBase(radiant.api,radiant.p,'charge');
  assert.equal(radiant.p.burnUnits,3);
  assert.equal(radiant.p.burnDue,3);
  assert.equal(radiant.p.hp,10);
  assert.equal(radiant.p.castOver,true);
  const wild=fixture(4);
  Object.assign(wild.p,{cls:'conjurador',fv:1,chaosLoads:2});
  spendBase(wild.api,wild.p,'charge');
  assert.equal(wild.p.chaosDue,3);
  assert.equal(wild.p.chaosLoads,5);
  assert.equal(wild.p.fv,0);
});

test('las acciones de reliquias interceptan el gasto sin duplicar la reserva normal', () => {
  const {p}=fixture();
  p.relicBattle={};
  let spent=0;
  const base=()=>spent++;
  const api={effectSystem:{consumeHourglassMove:()=>true}};
  spendRelicAction(api,base,p,'relicDrain');
  assert.equal(p.relicBattle.beggarCore,true);
  spendRelicAction(api,base,p,'move');
  assert.equal(p.casting,'move');
  assert.equal(p.actions,2);
  assert.equal(spent,0);
  spendRelicAction(api,base,p,'hit');
  assert.equal(spent,1);
});

test('la reserva física consume las marcas de Berserker sin duplicar acciones', () => {
  let fury = 0;
  const actions = createPhysicalReserve({
    normalThrow: key => key === 'throwStone', contactBasic: () => true,
    rank: () => 3, combatRank: () => 2, earnIra: () => {fury++}, generateIra: () => {fury++}
  });
  const p = {physical59: 1, berserk59: 1};
  actions.grantPhysical(p, 1);
  assert.equal(actions.physicalFor(p, 'charge'), 0);
  assert.equal(actions.spendPhysical(p, 'throwStone'), true);
  assert.equal(p.berserk59, 1);
  assert.equal(actions.spendPhysical(p, 'hit'), true);
  assert.equal(p.physical59, 0);
  assert.equal(p.baExtra26, 2);
  assert.equal(fury, 1);
  actions.grantPhysical(p, 2);
  p.evFrozenTurn = true;
  assert.equal(actions.spendPhysical(p, 'collectStones'), false);
  actions.clearPhysical(p);
  assert.equal(p.physical59, 0);
  assert.equal(Object.hasOwn(p, 'berserk59'), false);
});
