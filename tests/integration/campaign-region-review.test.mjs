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
import { createGameSession } from '../../js/engine/create-game-session.mjs';
import { createCommandCharacter } from '../../js/engine/command-character.mjs';
import { beginEncounterCombat } from '../../js/exploration/begin-combat.mjs';
import { DEMO_HEROES } from '../../js/exploration/party-members.mjs';
import { prepareEncounter } from '../../js/exploration/encounter.mjs';
import { scenarioMaps } from '../../server/scenario-maps.mjs';
import { SERPENT_DAGGER_ID } from '../../js/data/weapons.mjs';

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

test('un combate de región antes del primero estrena armadura y después hereda el desgaste', () => {
  let ports;
  const storage = { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 };
  const { context } = createGameSession({ randomSeed: 7, getStorage: () => storage, confirm: () => false }, options => {
    ports = options;
    return { mount() {}, render() {} };
  });
  const { sessionState, domain } = ports;
  sessionState.draft = DEMO_HEROES.map(hero => createCommandCharacter(structuredClone(hero), domain));
  domain.start();
  const game = context.state;
  const map = scenarioMaps()['cazal-sewers'];
  const side = key => {
    const id = 'serpientes';
    const state = { encounters: [], flags: {}, quests: {}, clues: [], participants: game.party.map((_, i) =>
      ({ id: `p${i + 1}`, connected: true, x: map.spawns[0].x + i, z: map.spawns[0].z })) };
    const { definition, area, participants, encounter } = prepareEncounter(map, state, id, game.party);
    beginEncounterCombat({ side: true, stage: definition.stage, map: area, key, encounter, participants,
      exploration: { combat: { encounter: id, scenario: map.id, returnTo: [] } } }, game, domain);
  };
  side('uno');
  for (const unit of game.party) {
    const stats = domain.getStats(unit);
    // Las serpientes rápidas pueden haber desgastado ya un punto antes del primer turno.
    assert.ok(unit.armorDur > 0 && unit.armorDur >= stats.dur - 1);
    assert.deepEqual([unit.fv, !!unit.armorBroken], [stats.fv, false]);
  }
  game.party[0].armorDur = 1;
  for (const enemy of game.enemies) enemy.hp = 0;
  context.endTurn();
  assert.equal(game.phase, 'camp');
  side('dos');
  assert.ok(game.party[0].armorDur <= 1, 'el desgaste se hereda');
});

test('invocar una Herbal con la daga lista no deja la serpiente en la misma casilla', () => {
  const session = startSession();
  Object.assign(session.state.party[0], { cls: 'aruspice', learned: { herbal: 1 }, talents: [] });
  const unit = session.state.party[0];
  grantGear(unit, 'weapon:' + SERPENT_DAGGER_ID);
  unit.weapon = SERPENT_DAGGER_ID;
  const { roster, reward } = buildEncounter('dumpRats', session.state.party);
  session.newEncounter({ walls: [], roster, reward, key: 'herbal' });
  const state = session.state;
  const caster = state.party[0];
  Object.assign(caster, { x: 4, y: 4, fv: 9, actions: 3 });
  state.enemies.forEach((enemy, i) => Object.assign(enemy, { x: 9, y: i }));
  state.active = state.order.indexOf(caster.id);
  // La primera casilla libre por cercanía es la que elegiría la serpiente.
  session.selected = 'herbal';
  session.act(3, 4);
  const [herbal, snake] = ['fherb', 'fSnake'].map(prefix => state.fam.find(pet => pet.id.startsWith(prefix)));
  assert.deepEqual([herbal.x, herbal.y], [3, 4]);
  assert.ok(snake);
  assert.notDeepEqual([snake.x, snake.y], [3, 4]);
});

test('la daga acelera el crítico sin saltarse uno que ya estaba listo', () => {
  const strike = ahead => {
    const session = startSession();
    const unit = session.state.party[0];
    grantGear(unit, 'weapon:' + SERPENT_DAGGER_ID);
    unit.weapon = SERPENT_DAGGER_ID;
    const { roster, reward } = buildEncounter('alleyThugs', session.state.party);
    session.newEncounter({ walls: [], roster, reward, key: 'crit' });
    const fighter = session.state.party[0];
    const [foe] = session.state.enemies;
    Object.assign(foe, { x: fighter.x + 1, y: fighter.y, hp: 99, max: 99, armor: 0, fv: 0 });
    const every = session.getStats(fighter).critEvery;
    fighter.attacks = every - ahead;
    session.selected = 'hit';
    session.act(foe.x, foe.y);
    assert.equal(fighter.daggerHaste, undefined);
    assert.equal(fighter.attacks, every - ahead + 2);
    return 99 - foe.hp;
  };
  const normal = strike(4);
  assert.ok(strike(1) > normal, 'el crítico listo se mantiene');
  assert.ok(strike(2) > normal, 'el que faltaba por uno se adelanta');
});
