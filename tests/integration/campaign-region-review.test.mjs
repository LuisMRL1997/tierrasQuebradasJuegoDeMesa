import assert from 'node:assert/strict';
import test from 'node:test';
import { isGearKey, validUniqueGear } from '../../js/systems/unique-gear.mjs';
import { createManagePanel } from '../../js/ui/manage-panel.mjs';
import { createCampaignManage, shareCoins } from '../../js/engine/campaign-manage.mjs';
import { createCombatSession } from '../helpers/combat-session.mjs';
import { CROCODILE_CUIRASS_ID } from '../../js/data/armor.mjs';
import { grantGear, ownsGear } from '../../js/systems/unique-gear.mjs';
import { claimContainerItem, searchContainer } from '../../js/campaign/containers.mjs';
import { buildEncounter } from '../../js/systems/encounter-scaling.mjs';

const HOSTILE = 'accessory:"><img src=x onerror=alert(1)>';

test('solo se admiten claves de equipo único conocidas', () => {
  assert.ok(isGearKey('accessory:crocodileGloves'));
  for (const bad of [HOSTILE, 'weapon:0', 'armor:1', 'accessory:constructor']) assert.equal(validUniqueGear({ uniqueGear: [bad] }), false, bad);
  assert.equal(validUniqueGear({ uniqueGear: 'accessory:crocodileGloves' }), false);
});

test('el panel escapa las claves de las piezas al pintarlas', () => {
  const nodes = new Map();
  const node = selector => nodes.get(selector) ?? nodes.set(selector, { innerHTML: '' }).get(selector);
  const esc = value => String(value).replace(/[<>"]/g, '_');
  const views = { esc, equipmentPicker: () => '', gearControls: () => '', bindEquipmentExtra() {}, bindWisdom() {}, bindTalents() {} };
  const state = { gold: 0, party: [{ id: 'p0', name: 'Ada', uniqueGear: ['weapon:"><img>'] }] };
  createManagePanel({ document: { querySelector: node, querySelectorAll: () => [] }, views, domain: {}, catalogs: {},
    getState: () => state, save() {}, close() {} }).render();
  assert.doesNotMatch(node('#campbody').innerHTML, /<img/);
});

test('en cooperativo una venta de una moneda la cobra quien vende', () => {
  const game = { gold: 0, wallets: { p0: 0, p1: 0 }, party: [{ id: 'p0', inventory: {} }, { id: 'p1', inventory: { bread: 1 } }] };
  const manage = createCampaignManage({ domain: {}, random: () => 0, near: () => true });
  assert.equal(manage.apply(game, 'p1', 'sellItem', ['bread']), null);
  shareCoins(game);
  assert.deepEqual(game.wallets, { p0: 0, p1: 1 });
  assert.equal(game.gold, 0);
});

const hero = (name, extra = {}) => ({ name, cls: 'barbaro', attrs: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0], level: 1, portrait: 1, weapon: 0, gear: { armor: 1 }, offhand: 'none', learned: { charge: 1 }, talents: ['baIra'], ...extra });

function startSession(size = 1) {
  const session = createCombatSession();
  session.draft = Array.from({ length: size }, (_, i) => hero('Héroe ' + i));
  session.start();
  return session;
}

test('online se equipa la pechera propia aunque no esté en la tienda', () => {
  const session = startSession(2);
  const state = session.state;
  const [owner, other] = state.party;
  grantGear(owner, 'armor:' + CROCODILE_CUIRASS_ID);
  const domain = { characterOperations: { changeEquipment: (unit, slot, value) => ownsGear(unit, 'armor:' + value) && !!(unit.gear[slot] = +value) } };
  const manage = createCampaignManage({ domain, random: () => 0, near: () => true });
  const value = String(CROCODILE_CUIRASS_ID);
  assert.equal(manage.apply(state, other.id, 'equip', ['armor', value]), 'ILLEGAL_ACTION');
  assert.equal(manage.apply(state, owner.id, 'equip', ['armor', value]), null);
  assert.equal(owner.gear.armor, CROCODILE_CUIRASS_ID);
});

test('el cuchillo de un basurero se suma a la bolsa y se gasta una sola vez', () => {
  const session = startSession();
  const unit = session.state.party[0];
  const fight = key => {
    const { roster, reward } = buildEncounter('dumpRats', session.state.party);
    session.newEncounter({ walls: [], roster, reward, key });
    return session.state.party[0];
  };
  const bag = fight('a').inventory.knife;
  searchContainer(session.state, { id: 'x', type: 'dumpster' }, () => 0.4);
  claimContainerItem(session.state, 'x', unit.id);
  assert.equal(session.state.containers.x.loot.key, 'knife');
  assert.equal(fight('b').inventory.knife, bag + 1);
  assert.equal(fight('c').inventory.knife, bag + 1);
  session.state.party[0].inventory.knife = 0;
  assert.equal(fight('d').inventory.knife, bag);
});
