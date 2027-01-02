import assert from 'node:assert/strict';
import test from 'node:test';
import { awardLoot, creditWallets, createTraitBallot, resolveTraitBallot, splitCoins, tallyVotes, voteTrait } from '../../js/campaign/distribution.mjs';
import { createActions, KEY_BINDINGS } from '../../js/campaign/input-actions.mjs';
import { pendingDecisions } from '../../js/campaign/progression.mjs';
import { createCampaignRules } from '../../js/campaign/rules.mjs';
import { assignLoot, collectSpoils, giveItem, giveRelic, groupExperience, pendingReport, unassignedLoot } from '../../js/campaign/spoils.mjs';
import { createCampaignManage } from '../../js/engine/campaign-manage.mjs';
import { createCommandCharacter } from '../../js/engine/command-character.mjs';
import { createGameSession } from '../../js/engine/create-game-session.mjs';
import { createAdventureStore } from '../../js/exploration/adventure-store.mjs';
import { DEMO_HEROES } from '../../js/exploration/party-members.mjs';
import { createState } from '../../js/exploration/state.mjs';
import { SaveRepository } from '../../js/storage/saves.mjs';
import { consumeBook } from '../../js/systems/books.mjs';

function memory() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key)
  };
}

function session(randomSeed) {
  let ports;
  const storage = memory();
  createGameSession({ randomSeed, getStorage: () => storage, confirm: () => false, makeId: () => 'imported' }, options => {
    ports = options;
    return { mount() {}, render() {} };
  });
  const { sessionState, domain } = ports;
  sessionState.draft = DEMO_HEROES.map(hero => createCommandCharacter({ ...hero }, domain));
  domain.start();
  return { domain, game: sessionState.state };
}

// Gana el primer capítulo con el motor real y anota el botín como hace el explorador.
function victory() {
  const { domain, game } = session();
  const goldBefore = game.gold;
  domain.newEncounter();
  for (const enemy of game.enemies) enemy.hp = 0;
  domain.endTurn();
  assert.equal(game.phase, 'victory');
  collectSpoils(game, { encounterId: game.encounterId, goldBefore });
  return { domain, game, goldBefore };
}

test('a victory levels everyone, records coins and loot, and is collected only once', () => {
  const { game, goldBefore } = victory();
  assert.deepEqual(game.party.map(unit => unit.level), [2, 2, 2]);
  assert.equal(groupExperience(game), 100);
  const [, report] = pendingReport(game);
  assert.equal(report.xp, 100);
  assert.equal(report.coins, game.gold - goldBefore);
  assert.ok(report.coins > 0);
  assert.equal(report.loot.length, 1);
  assert.equal(collectSpoils(game, { encounterId: game.encounterId, goldBefore: 0 }), false);
  assert.equal(Object.keys(game.spoils).length, 1);
});

test('la campaña explorada concede la XP original al grupo y conserva el sobrante al importar', () => {
  const { domain, game } = session('experiencia-cazal');
  game.exploration = createState('cazal-streets');
  for (const [xp, level, partial] of [[40, 1, 40], [60, 2, 0], [215, 4, 15]]) {
    const goldBefore = game.gold;
    domain.newEncounter({ reward: { coins: 1, loot: null, xp } });
    for (const enemy of game.enemies) enemy.hp = 0;
    domain.endTurn();
    collectSpoils(game, { encounterId: game.encounterId, goldBefore });
    const report = game.spoils[game.encounterId];
    assert.equal(report.xp, xp);
    assert.equal(report.levels, xp === 40 ? 0 : xp === 60 ? 1 : 2);
    assert.deepEqual(game.party.map(unit => unit.level), [level, level, level]);
    assert.equal(game.campaignExperience.partial, partial);
    domain.endTurn();
    assert.equal(game.campaignExperience.partial, partial);
  }
  const saved = JSON.parse(JSON.stringify(game));
  assert.equal(domain.validImport(saved), true);
  assert.equal(domain.validImport({ ...saved, campaignExperience: { ...saved.campaignExperience, partial: 100 } }), false);
});

test('the player decides who keeps each reward, only once', () => {
  const { game } = victory();
  const [item] = unassignedLoot(game);
  const books = () => Object.values(game.books).reduce((sum, count) => sum + count, 0);
  const common = books();
  assert.equal(assignLoot(game, item.id, 'nadie'), false);
  assert.equal(assignLoot(game, item.id, 'p1'), true);
  assert.equal(assignLoot(game, item.id, 'p2'), false);
  assert.equal(unassignedLoot(game).length, 0);
  if (item.category === 'relic') {
    assert.equal(game.relicInventory.find(entry => entry.id === item.relicId).owner, 'p1');
  } else {
    assert.equal(game.party[1].books[item.key], 1);
    assert.equal(books(), common - 1);
  }
});

test('relics and consumables move between personal inventories', () => {
  const { domain, game } = session();
  game.relicInventory.push({ id: 'relic-90', key: 'ironIdol', owner: 'p0' });
  assert.equal(giveRelic(game, 'relic-90', 'p1'), true);
  game.party[1].gear.relics.push('relic-90');
  assert.equal(giveRelic(game, 'relic-90', 'p2'), false);
  const [from, to] = game.party;
  from.inventory.bread = 1;
  const before = to.inventory.bread ?? 0;
  assert.equal(giveItem(game, 'p0', 'p1', 'bread'), true);
  assert.equal(giveItem(game, 'p0', 'p1', 'bread'), false);
  assert.equal(to.inventory.bread, before + 1);
});

test('loot claimed from the shared bag is no longer pending', () => {
  const { domain, game } = session();
  const loot = (id, extra) => ({ xp: 100, level: 2, coins: 0, seen: false, loot: [{ id, owner: null, relicId: null, ...extra }] });
  game.books.talent = 2;
  game.relicInventory.push({ id: 'relic-90', key: 'ironIdol' });
  game.spoils = {
    1: loot('1:0', { category: 'book', key: 'talent' }),
    2: loot('2:0', { category: 'relic', key: 'ironIdol', relicId: 'relic-90' })
  };
  const [first, second] = game.party;
  // El ejemplar que ya estaba en la bolsa no afecta al botín pendiente.
  assert.equal(domain.addBook(first, 'talent'), true);
  assert.equal(unassignedLoot(game).length, 2);
  assert.equal(domain.addBook(first, 'talent'), true);
  assert.deepEqual(unassignedLoot(game).map(item => item.id), ['2:0']);
  assert.equal(assignLoot(game, '1:0', second.id), false);
  game.phase = 'victory';
  assert.equal(domain.equipRelic(first, 'relic-90'), true);
  first.gear.relics = [];
  assert.equal(unassignedLoot(game).length, 0);
  assert.equal(assignLoot(game, '2:0', second.id), false);
});

test('storing a shared relic also closes its pending loot', () => {
  const { game } = session();
  game.relicInventory.push({ id: 'relic-90', key: 'ironIdol' });
  game.spoils = { 1: { loot: [{ id: '1:0', category: 'relic', key: 'ironIdol', relicId: 'relic-90', owner: null }] } };
  assert.equal(giveRelic(game, 'relic-90', 'p1'), true);
  assert.equal(unassignedLoot(game).length, 0);
});

test('a personal book is spent before the shared ones', () => {
  const state = { books: { tome: 1 } };
  const unit = { books: { tome: 1 }, bookAttrs: [0] };
  const catalog = { tome: { attribute: 0 } };
  assert.equal(consumeBook(state, unit, 'tome', catalog), true);
  assert.deepEqual([unit.books.tome, state.books.tome], [0, 1]);
  assert.equal(consumeBook(state, unit, 'tome', catalog), true);
  assert.equal(consumeBook(state, unit, 'tome', catalog), false);
});

test('multiplayer coins are split evenly and the remainder is discarded', () => {
  assert.deepEqual(splitCoins(30, ['a']), { a: 30 });
  assert.deepEqual(splitCoins(30, ['a', 'b', 'c']), { a: 10, b: 10, c: 10 });
  assert.deepEqual(splitCoins(32, ['a', 'b', 'c']), { a: 10, b: 10, c: 10 });
  assert.deepEqual(creditWallets({ a: 5 }, 32, ['a', 'b', 'c']), { a: 15, b: 10, c: 10 });
  assert.throws(() => splitCoins(1.5, ['a']));
});

test('loot votes allow self votes and draw only among the tied', () => {
  const members = ['a', 'b', 'c'];
  assert.equal(tallyVotes(members, { a: 'a', b: 'c', c: 'c' }, members, () => 0), 'c');
  const tie = { a: 'a', b: 'b' };
  assert.equal(tallyVotes(members, tie, members, () => 0), 'a');
  assert.equal(tallyVotes(members, tie, members, () => 0.99), 'b');
  assert.equal(tallyVotes(members, { x: 'a', a: 'zz' }, members, () => 0), null);
  const items = [{ id: 'one' }, { id: 'two' }];
  const votes = { one: { a: 'b' }, two: { a: 'c' } };
  const first = awardLoot({ items, votes, members, random: () => 0 });
  assert.deepEqual(first, { one: 'b', two: 'c' });
  // Reconectar con otros votos no vuelve a adjudicar.
  assert.deepEqual(awardLoot({ items, votes: { one: { a: 'a' } }, members, awarded: first, random: () => 0 }), first);
});

test('the group trait ballot waits for every player', () => {
  let ballot = createTraitBallot({ level: 3, options: ['x', 'y', 'z'] }, ['a', 'b']);
  ballot = voteTrait(ballot, 'a', 'y');
  ballot = voteTrait(ballot, 'intruso', 'x');
  assert.equal(resolveTraitBallot(ballot, () => 0), null);
  ballot = voteTrait(ballot, 'b', 'y');
  assert.equal(resolveTraitBallot(ballot, () => 0), 'y');
});

test('a group trait is offered every three levels and pending decisions are reported', () => {
  const { domain, game } = victory();
  const rules = createCampaignRules();
  const pending = () => pendingDecisions(game, rules.queries(game));
  assert.ok(pending().some(text => text.includes('atributo')));
  assert.ok(pending().includes('Botín sin repartir'));
  assert.equal(game.traitChoices.length, 0);
  assert.equal(domain.campOperations.advanceMission(game, { allowPending: true }), 'encounter');
  domain.newEncounter();
  for (const enemy of game.enemies) enemy.hp = 0;
  domain.endTurn();
  assert.equal(game.party[0].level, 3);
  assert.equal(game.traitChoices.length, 1);
  assert.ok(pending().includes('Rasgo de grupo'));
});

test('exploration combats keep the wear and resting restores it', () => {
  // Con semilla: un enemigo que actúe primero puede derribar a un héroe antes de comprobarlo.
  const { domain, game } = session('salud');
  game.party[0].hp = 1;
  game.party[2].hp = 0;
  const vitals = game.party.map(({ hp, fv, armorDur }, index) => (index ? { hp, fv, armorDur } : { hp: 1, fv: 0, armorDur: 0 }));
  vitals[1] = { hp: 2, fv: 1, armorDur: 0 };
  domain.newEncounter({ vitals });
  // La salud no se arrastra: vencer la repone. La voluntad y la armadura sí.
  assert.ok(game.party.every(unit => unit.hp > 0));
  assert.equal(game.party[0].fv, 0);
  game.phase = 'victory';
  const rested = createCampaignRules().rest(game);
  assert.ok(rested.party.every(unit => unit.hp > 1));
  assert.throws(() => createCampaignRules().rest({ ...game, phase: 'battle' }));
});

test('armour broken in an earlier fight stays broken until the group rests', () => {
  // Con semilla: un enemigo que actúe primero puede romper la armadura antes de comprobarla.
  const { domain, game } = session('armadura');
  domain.newEncounter();
  const [unit] = game.party;
  assert.ok(unit.armor > 0 && unit.armorDur > 0);
  const vitals = game.party.map(({ hp, fv, armorDur }) => ({ hp, fv, armorDur }));
  vitals[0].armorDur = 0;
  domain.newEncounter({ vitals });
  assert.deepEqual([unit.armor, unit.armorDur, unit.armorBroken], [0, 0, true]);
  assert.ok(game.party[1].armor > 0 && !game.party[1].armorBroken);
  game.phase = 'victory';
  const rested = createCampaignRules().rest(game);
  domain.newEncounter();
  assert.ok(rested.party[0].armorDur > 0);
  assert.ok(game.party[0].armor > 0 && !game.party[0].armorBroken);
});

test('spoils survive saving and reloading without being granted twice', () => {
  const { game, goldBefore } = victory();
  const storage = memory();
  const repository = new SaveRepository(storage);
  const exploration = createState('cazal-streets');
  exploration.combat = { encounter: 'e', scenario: 'cazal-streets', returnTo: [], encounterId: game.encounterId, stage: 0, goldBefore };
  delete game.spoils;
  repository.write('real', { ...game, exploration }, 'Mi campaña');
  const store = () => createAdventureStore(() => storage, new SaveRepository(storage));
  assert.equal(store().outcome('real').won, true);
  const first = store().game('real');
  store().outcome('real');
  assert.deepEqual(store().game('real').spoils, first.spoils);
  assert.equal(store().game('real').gold, game.gold);
});

test('a fight saved without its starting gold still reports its results', () => {
  const { game } = victory();
  const storage = memory();
  const exploration = createState('cazal-streets');
  exploration.combat = { encounter: 'e', scenario: 'cazal-streets', returnTo: [], encounterId: game.encounterId, stage: 0 };
  delete game.spoils;
  new SaveRepository(storage).write('real', { ...game, exploration }, 'Mi campaña');
  const store = createAdventureStore(() => storage, new SaveRepository(storage));
  assert.equal(store.outcome('real').won, true);
  const [, report] = pendingReport(store.game('real'));
  assert.deepEqual([report.xp, report.level, report.coins, report.loot.length], [100, 2, null, 1]);
  const stored = new SaveRepository(storage).read('real');
  const load = candidate => () => session().domain.importCampaign(candidate, 'Copia');
  // Sin archivo en esta sesión, una partida que supera la validación solo falla al guardarse.
  assert.throws(load(structuredClone(stored)), /La partida es válida/);
  stored.spoils[game.encounterId].coins = -1;
  assert.throws(load(stored), /no es una partida compatible/);
});

test('keyboard bindings are translated into device-independent actions', () => {
  const calls = [];
  const act = createActions({ openCharacters: ({ player }) => calls.push(player) });
  act(KEY_BINDINGS.KeyI);
  act('openCharacters', { player: 2 });
  act(undefined);
  assert.deepEqual(calls, [0, 2]);
});

test('el descanso físico repara la armadura con atributos antes de restaurar los recursos', () => {
  const {domain,game}=session('specialized-armor-rest');
  const unit=game.party[0];
  unit.gear.armor=8;
  unit.attrs[6]=2;
  game.phase='victory';
  unit.armorBroken=true;unit.armorDur=0;unit.armor=0;
  const broken=domain.getStats(unit);
  const rested=createCampaignRules().rest(game).party[0];
  assert.equal(rested.armorBroken,false);
  assert.ok(rested.armorDur>0);
  assert.ok(rested.armor>0);
  assert.ok(rested.hp>broken.hp);
  assert.ok(rested.fv>broken.fv);
  const manage=createCampaignManage({domain,random:()=>0.5,near:()=>true});
  assert.equal(manage.apply(game,unit.id,'rest',[]),null);
  assert.deepEqual([unit.armorBroken,unit.armorDur,unit.hp,unit.fv],
    [false,rested.armorDur,rested.hp,rested.fv]);
});
