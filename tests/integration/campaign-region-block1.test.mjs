import test from 'node:test';
import assert from 'node:assert/strict';
import { claimContainerItem, searchContainer, validContainers } from '../../js/campaign/containers.mjs';
import { rollLoot } from '../../js/campaign/loot-roll.mjs';
import { assignLoot, collectSpoils } from '../../js/campaign/spoils.mjs';
import { ARM, CROCODILE_CUIRASS_ID } from '../../js/data/armor.mjs';
import { BOOKS } from '../../js/data/books.mjs';
import { LOOT_TABLES } from '../../js/data/loot-tables.mjs';
import { REL, REWARD_RELIC_KEYS } from '../../js/data/relics.mjs';
import { SERPENT_DAGGER_ID, WEAP } from '../../js/data/weapons.mjs';
import { grantEncounterLoot } from '../../js/systems/encounter-loot.mjs';
import { consumeBook } from '../../js/systems/books.mjs';
import { buildEncounter } from '../../js/systems/encounter-scaling.mjs';
import { prepareFoeStrike } from '../../js/systems/region-foe-strikes.mjs';
import { grantGear, validAccessories } from '../../js/systems/unique-gear.mjs';
import { createCombatSession } from '../helpers/combat-session.mjs';

const hero = name => ({ name, cls: 'barbaro', attrs: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0], level: 1, portrait: 1, weapon: 0, gear: { armor: 1 }, offhand: 'none', learned: { charge: 1 }, talents: ['baIra'] });

function startSession(size = 1) {
  const session = createCombatSession();
  session.draft = Array.from({ length: size }, (_, i) => hero('Héroe ' + i));
  session.start();
  return session;
}

function fight(session, encounterId) {
  const { roster, reward } = buildEncounter(encounterId, session.state.party);
  session.newEncounter({ walls: [], roster, reward, key: 'test-' + encounterId });
  return session.state;
}

test('el enjambre crece con el grupo según la tabla inicial', () => {
  const party = size => Array.from({ length: size }, () => ({ level: 1 }));
  for (const size of [1, 2, 3, 4]) {
    assert.equal(buildEncounter('sewerSnakes', party(size)).roster.length, 3 * size);
    assert.equal(buildEncounter('dumpRats', party(size)).roster.length, 5 * size);
  }
  const [snake] = buildEncounter('sewerSnakes', party(1)).roster;
  assert.deepEqual([snake.hp, snake.dmg], [3, 1]);
});

test('nivel y tamaño refuerzan jefes y enemigos urbanos', () => {
  const solo = [{ level: 1 }];
  const group = Array.from({ length: 4 }, () => ({ level: 4 }));
  for (const id of ['sewerCrocodile', 'mobsterBoss']) {
    const small = buildEncounter(id, solo).roster;
    const big = buildEncounter(id, group).roster;
    assert.equal(small.length, 1);
    assert.equal(big.length, 1);
    for (const stat of ['hp', 'dmg', 'armor', 'armorDur', 'maxActions']) assert.ok(big[0][stat] > small[0][stat], id + ' ' + stat);
  }
  const thugs = buildEncounter('alleyThugs', solo);
  const moreThugs = buildEncounter('alleyThugs', group);
  assert.ok(moreThugs.roster.length > thugs.roster.length);
  assert.ok(moreThugs.roster[0].hp > thugs.roster[0].hp);
  assert.ok(thugs.roster.every(foe => foe.hp > 3 && foe.dmg > 1));
  assert.ok(thugs.reward.coins > buildEncounter('sewerSnakes', solo).reward.coins);
});

test('el encuentro de región usa su plantel sin clase ni equipo sorteado y se puede guardar', () => {
  const session = startSession();
  const state = fight(session, 'dumpRats');
  assert.equal(state.enemies.length, 5);
  assert.ok(state.enemies.every(foe => foe.foeKind === 'rat' && !foe.enemyClass && foe.hp === 3));
  assert.ok(session.validImport(JSON.parse(JSON.stringify(state))));
});

test('la serpiente envenena armaduras rotas y el veneno daña al acabar el turno', () => {
  const session = startSession();
  const state = fight(session, 'sewerSnakes');
  const [target] = state.party;
  const [snake] = state.enemies;
  state.enemies = [snake];
  Object.assign(snake, { x: target.x + 1, y: target.y });
  Object.assign(target, { saves: 0, armor: 0, armorDur: 0, armorBroken: true });
  session.enemies51([snake]);
  assert.equal(target.snakeVenom, true);
  const hp = target.hp;
  session.endTurn();
  assert.ok(target.hp <= hp - 1);
});

test('el veneno no prende sobre una armadura intacta', () => {
  const session = startSession();
  const state = fight(session, 'sewerSnakes');
  const [target] = state.party;
  const [snake] = state.enemies;
  Object.assign(snake, { x: target.x + 1, y: target.y });
  Object.assign(target, { saves: 0, armorDur: 5 });
  session.enemies51([snake]);
  assert.equal(target.snakeVenom, undefined);
});

test('las técnicas enemigas respetan su recarga', () => {
  const enemy = { foeSkills: ['lowBlow'], hp: 7, max: 7 };
  assert.equal(prepareFoeStrike(enemy, 1).name, 'Golpe bajo');
  assert.equal(prepareFoeStrike(enemy, 3), null);
  assert.ok(prepareFoeStrike(enemy, 4));
});

test('la daga única no entra en tienda ni puede equiparse sin poseerla', () => {
  const session = startSession();
  const [unit] = session.state.party;
  assert.equal(WEAP[SERPENT_DAGGER_ID][0], 'Colmillo de serpiente pequeño');
  assert.deepEqual(WEAP[SERPENT_DAGGER_ID].slice(1, 4), WEAP.find(w => w[0] === 'Daga').slice(1, 4));
  assert.equal(session.state.stock.weapons.includes(SERPENT_DAGGER_ID), false);
  assert.equal(session.state.stock.armor.includes(CROCODILE_CUIRASS_ID), false);
  assert.equal(session.canWeaponClass?.(unit, SERPENT_DAGGER_ID) ?? session.weaponClassOK(unit, SERPENT_DAGGER_ID), false);
  grantGear(unit, 'weapon:' + SERPENT_DAGGER_ID);
  assert.equal(session.weaponClassOK(unit, SERPENT_DAGGER_ID), true);
});

test('los dos efectos de la daga tienen recargas independientes', () => {
  const session = startSession();
  const [unit] = session.state.party;
  grantGear(unit, 'weapon:' + SERPENT_DAGGER_ID);
  unit.weapon = SERPENT_DAGGER_ID;
  const state = fight(session, 'alleyThugs');
  const [fighter] = state.party;
  const [foe] = state.enemies;
  Object.assign(foe, { x: fighter.x + 1, y: fighter.y, hp: 99, max: 99 });
  const attacks = fighter.attacks;
  session.selected = 'hit';
  session.act(foe.x, foe.y);
  assert.equal(fighter.attacks, attacks + 2, 'el golpe cuenta una vez y la daga lo acelera otra');
  assert.equal(fighter.daggerCritRound, 3);
  assert.equal(state.fam.length, 0, 'atacar no es usar una habilidad');
  session.spend(fighter, 'charge');
  assert.equal(fighter.daggerSnakeRound, 6);
  assert.equal(fighter.daggerCritRound, 3);
  assert.deepEqual([state.fam[0].hp, state.fam[0].dmg, state.fam[0].venomous], [3, 1, true]);
  state.round = 5;
  session.spend(fighter, 'charge');
  assert.equal(state.fam.length, 1);
  state.round = 6;
  session.spend(fighter, 'charge');
  assert.equal(state.fam.length, 2);
});

test('las piezas de cocodrilo aportan sus estadísticas y se guardan', () => {
  const session = startSession();
  const [unit] = session.state.party;
  const before = session.getStats(unit);
  const skill = session.effectiveAttr?.(unit, 9);
  const versatility = session.effectiveAttr(unit, 6);
  grantGear(unit, 'armor:' + CROCODILE_CUIRASS_ID);
  grantGear(unit, 'accessory:crocodileGloves');
  grantGear(unit, 'accessory:crocodileBoots');
  unit.gear.armor = CROCODILE_CUIRASS_ID;
  const after = session.getStats(unit);
  assert.deepEqual([ARM[CROCODILE_CUIRASS_ID].armor, ARM[CROCODILE_CUIRASS_ID].dur, ARM[CROCODILE_CUIRASS_ID].req], [3, 3, 0]);
  assert.equal(after.armor, 5);
  assert.equal(session.effectiveAttr(unit, 6), versatility + 2);
  assert.equal(after.dur, 3);
  assert.equal(after.move, before.move + 1);
  if (skill !== undefined) assert.equal(session.effectiveAttr(unit, 9), skill + 2);
  assert.ok(validAccessories(unit));
  assert.ok(session.validImport(JSON.parse(JSON.stringify(session.state))));
  assert.equal(validAccessories({ gear: { gloves: 'crocodileGloves' } }), false);
});

test('las reliquias de las ratas suman daño, Suerte y Agilidad sin entrar en los sorteos generales', () => {
  assert.equal(REL.ratKingFang.weaponDamage, 1);
  assert.deepEqual(REL.luckyRatTail.attrs, { 7: 1 });
  assert.deepEqual(REL.scurryingPaw.attrs, { 1: 1 });
  for (const { key } of LOOT_TABLES.ratRelics.entries) assert.equal(REWARD_RELIC_KEYS.includes(key), false);
});

test('el botín de un encuentro se entrega una vez y la pieza queda asignada', () => {
  const session = startSession(2);
  const state = fight(session, 'sewerCrocodile');
  grantEncounterLoot(state, state.encounterId, () => 0);
  session.awardCombatReward(state.encounterId);
  assert.equal(Object.keys(state.rewardedEncounters).length, 1);
  collectSpoils(state, { encounterId: state.encounterId, goldBefore: state.gold });
  const spoils = state.spoils[state.encounterId];
  const [item] = spoils.loot;
  assert.equal(item.category, 'gear');
  const receiver = state.party[1];
  assert.equal(assignLoot(state, item.id, receiver.id), true);
  assert.equal(assignLoot(state, item.id, state.party[0].id), false);
  assert.deepEqual(receiver.uniqueGear, [item.key]);
  assert.equal(state.party[0].uniqueGear, undefined);
  assert.ok(session.validImport(JSON.parse(JSON.stringify(state))));
});

test('los libros existentes cubren Aguante y talento', () => {
  const unit = { id: 'p0', books: { endurance: 1, talent: 1 }, bookAttrs: Array(10).fill(0), tp: 0 };
  const state = { phase: 'camp', party: [unit], books: {} };
  consumeBook(state, unit, 'endurance', BOOKS);
  consumeBook(state, unit, 'talent', BOOKS);
  assert.equal(unit.bookAttrs[4], 1);
  assert.equal(unit.tp, 1);
});

test('la tabla del basurero da pan, cuchillo, poción o pocas monedas', () => {
  const rolls = [0, 0.4, 0.6, 0.9].map(value => rollLoot('urbanDumpster', () => value));
  assert.deepEqual(rolls.map(drop => drop.key ?? drop.category), ['bread', 'knife', 'potion', 'coins']);
  assert.ok(rolls[3].amount >= 1 && rolls[3].amount <= 5);
});

const party = size => ({ gold: 10, party: Array.from({ length: size }, (_, i) => ({ id: 'p' + i })) });
const search = (game, value, searcher) => searchContainer(game, { id: 'alley-1', type: 'dumpster', searcher }, () => value);

test('en solitario el dinero es común y el objeto espera destinatario', () => {
  const coins = party(2);
  search(coins, 0.9);
  assert.ok(coins.gold > 10);
  const item = party(2);
  search(item, 0);
  assert.equal(item.containers['alley-1'].owner, null);
  assert.equal(claimContainerItem(item, 'alley-1', 'p1'), true);
  assert.equal(claimContainerItem(item, 'alley-1', 'p0'), false);
  assert.equal(item.party[1].inventory.bread, 1);
  const alone = party(1);
  search(alone, 0);
  assert.equal(alone.party[0].inventory.bread, 1);
});

test('online quien registra cobra todo y nadie repite, tampoco tras recargar', () => {
  const game = party(2);
  search(game, 0.9, 'p1');
  assert.ok(game.wallets.p1 > 0);
  assert.equal(game.wallets.p0, undefined);
  assert.equal(game.gold, 10);
  const reloaded = JSON.parse(JSON.stringify(game));
  assert.ok(validContainers(reloaded.containers));
  const second = search(reloaded, 0, 'p0');
  assert.equal(second.ok, false);
  assert.equal(reloaded.party[0].inventory, undefined);
  assert.deepEqual(reloaded.wallets, game.wallets);
  assert.equal(validContainers({ x: { type: 'dumpster', loot: { category: 'item', key: 'nada' } } }), false);
});

test('el cocodrilo ofrece cuatro botines equiprobables, incluida una reliquia regional', () => {
  const drops=[0.01,0.26,0.51,0.76].map(ticket=>rollLoot('crocodileHide',()=>ticket));
  assert.deepEqual(drops.map(d=>d.key),['armor:'+CROCODILE_CUIRASS_ID,'accessory:crocodileGloves','accessory:crocodileBoots','crocodileJaw']);
  assert.equal(drops[3].category,'relic');
  assert.equal(REWARD_RELIC_KEYS.includes('crocodileJaw'),false);
  const session=startSession(2);
  const state=fight(session,'sewerCrocodile');
  grantEncounterLoot(state,state.encounterId,()=>0.99);
  grantEncounterLoot(state,state.encounterId,()=>0);
  collectSpoils(state,{encounterId:state.encounterId,goldBefore:state.gold});
  const [drop]=state.spoils[state.encounterId].loot;
  assert.equal(drop.key,'crocodileJaw');
  assert.equal(state.relicInventory.filter(r=>r.key==='crocodileJaw').length,1);
  assert.equal(assignLoot(state,drop.id,state.party[1].id),true);
  assert.equal(assignLoot(state,drop.id,state.party[0].id),false);
  state.phase='camp';
  const receiver=state.party[1];
  const mastery=session.effectiveAttr(receiver,8);
  assert.equal(session.equipRelic(receiver,drop.relicId),true);
  assert.equal(session.effectiveAttr(receiver,8),mastery+1);
  assert.ok(session.validImport(JSON.parse(JSON.stringify(state))));
});

test('Mandíbula impide caminar todo el turno enemigo sin impedir su ataque a distancia', () => {
  const session=startSession();
  const [hero]=session.state.party;
  const jaw=session.addRelic('crocodileJaw');
  assert.ok(session.equipRelic(hero,jaw.id));
  const state=fight(session,'alleyThugs');
  const [p]=state.party;
  const [foe,other]=state.enemies;
  assert.ok(foe);
  Object.assign(foe,{x:p.x+1,y:p.y,hp:99,max:99,armor:0,armorDur:0});
  session.selected='hit';
  session.act(foe.x,foe.y);
  assert.equal(foe.crocodileJawRoot,true);
  // El enemigo tiene alcance suficiente desde su posición, pero no puede avanzar.
  Object.assign(p,{hp:99,max:99,saves:0,armor:0,armorDur:0});
  Object.assign(foe,{x:p.x+2,y:p.y,range:3,dmg:2,maxActions:1,ai62:undefined,rad61:undefined});
  const position=[foe.x,foe.y];
  const hp=p.hp;
  assert.ok(session.validImport(JSON.parse(JSON.stringify(state))));
  session.enemies51([foe]);
  assert.deepEqual([foe.x,foe.y],position);
  assert.ok(p.hp<hp,'puede atacar sin moverse');
  assert.equal(foe.root,0);
  assert.equal(foe.crocodileJawRoot,undefined);
  if(other){
    Object.assign(other,{x:p.x+1,y:p.y,hp:99,max:99,armor:0,armorDur:0});
    p.actions=9;
    session.selected='hit';
    session.act(other.x,other.y);
    assert.equal(other.crocodileJawRoot,undefined,'no se activa dos veces en el combate');
  }
});

test('el objetivo cuerpo a cuerpo recupera el movimiento después de su turno inmovilizado', () => {
  const session=startSession();
  const [hero]=session.state.party;
  assert.ok(session.equipRelic(hero,session.addRelic('crocodileJaw').id));
  const state=fight(session,'alleyThugs');
  const [p]=state.party;
  const [foe]=state.enemies;
  state.enemies=[foe];
  Object.assign(p,{x:2,y:2,hp:99,saves:0});
  Object.assign(foe,{x:3,y:2,hp:99,max:99,armor:0,armorDur:0,range:1});
  session.selected='hit';
  session.act(foe.x,foe.y);
  assert.equal(foe.crocodileJawRoot,true);
  Object.assign(foe,{x:5,y:2,ai62:undefined,rad61:undefined});
  session.enemies51([foe]);
  assert.deepEqual([foe.x,foe.y],[5,2]);
  assert.equal(foe.root,0);
  session.enemies51([foe]);
  assert.notDeepEqual([foe.x,foe.y],[5,2]);
  state.phase='camp';
  const next=fight(session,'alleyThugs');
  assert.equal(next.party[0].relicBattle.crocodileJaw,undefined);
});
