import assert from 'node:assert/strict';
import test from 'node:test';
import { searchContainer } from '../../js/campaign/containers.mjs';
import { grantQuestRewards } from '../../js/campaign/rewards.mjs';
import { assignLoot, unassignedLoot } from '../../js/campaign/spoils.mjs';
import { CROCODILE_CUIRASS_ID } from '../../js/data/armor.mjs';
import { ENCOUNTERS } from '../../js/data/encounter-scaling.mjs';
import { LOOT_TABLES } from '../../js/data/loot-tables.mjs';
import { QUESTS } from '../../js/data/quests.mjs';
import { CAZAL_REGION } from '../../js/data/regions/cazal.mjs';
import { REL } from '../../js/data/relics.mjs';
import { questReady } from '../../js/exploration/quest-progress.mjs';
import { knowsPosition, revealNearby, surveyedTiles } from '../../js/exploration/spatial-discovery.mjs';
import { beginCombat, createState, endCombat, parseState } from '../../js/exploration/state.mjs';
import { choose, discover, open, visible } from '../../js/exploration/story.mjs';
import { createCampaignCommandSession } from '../../js/engine/campaign-command-session.mjs';
import { scenarioMaps } from '../../server/scenario-maps.mjs';
import { createRecoverableRoomService, restoreRecoverableRoomService } from '../../server/room-checkpoint.mjs';
import { table } from '../helpers/campaign-room.mjs';

const maps = scenarioMaps();
const city = maps['cazal-streets'];
const item = (map, id) => map.interactions.find(entry => entry.id === id);
const quests = CAZAL_REGION.quests.filter(id => QUESTS[id].kind === 'side' && id !== 'precio-del-silencio');
const findEffect = (map, effect) => map.interactions.find(interaction => interaction.effects?.includes(effect)
  || interaction.nodes?.some(node => node.options.some(option => option.effects?.includes(effect))));
const select = (state, map, interaction, effect) => {
  const dialogue = open(state, map, interaction);
  const option = dialogue.page.options.find(entry => entry.effects?.includes(effect));
  assert.ok(option, effect);
  return choose(dialogue.state, interaction, option).state;
};
const options = { rulesVersion: 'test', makeSeed: () => 'semilla1' };

test('las seis secundarias se entregan tras objetivos reales, incluso si se cumplieron antes de aceptarlas', () => {
  let state = createState(city.id);
  assert.equal(quests.length, 6);
  for (const id of quests) {
    const quest = QUESTS[id];
    const giver = item(city, quest.giver.npc);
    const complete = `quest:${id}:done`;
    assert.ok(!open(state, city, giver).page.options.some(option => option.effects?.includes(complete)));
    for (const target of quest.objective.ids) {
      if (quest.objective.kind === 'encounters') {
        state = endCombat(beginCombat(state, target, []), true);
      } else if (quest.objective.kind === 'items') {
        state = open(state, city, item(city, target)).state;
      } else {
        const effect = `set:${target}`;
        const map = Object.values(maps).find(map => findEffect(map, effect));
        const clue = findEffect(map, effect);
        assert.ok(clue, target);
        if (clue.hidden) {
          assert.equal(visible(state, map, clue), false);
          state = discover(state, map, clue).state;
        }
        state = clue.effects?.includes(effect) ? open(state, map, clue).state : select(state, map, clue, effect);
      }
    }
    assert.equal(questReady(state, id), false);
    state = select(state, city, giver, `quest:${id}:accepted`);
    assert.equal(questReady(state, id), true);
    state = select(state, city, giver, complete);
    assert.equal(state.quests[id], 'done');
  }
});

for (const players of [1, 2, 4]) test(`${players} héroes: un ejemplar asignable de cada manual y del sello`, () => {
  const game = {
    gold: 0, books: {}, relicInventory: [],
    party: Array.from({ length: players }, (_, index) => ({ id: `p${index}`, level: 1 }))
  };
  const state = { quests: Object.fromEntries(quests.map(id => [id, 'done'])) };
  assert.equal(grantQuestRewards(game, state), true);
  assert.equal(grantQuestRewards(game, state), false);
  assert.equal(game.gold, 8);
  assert.deepEqual(game.books, { endurance: 1, intellect: 1, strength: 1 });
  const recipient = game.party.at(-1);
  for (const loot of unassignedLoot(game).filter(item => item.category !== 'gear')) {
    assert.equal(assignLoot(game, loot.id, recipient.id), true);
    assert.equal(assignLoot(game, loot.id, game.party[0].id), false);
  }
  assert.deepEqual(recipient.books, { endurance: 1, intellect: 1, strength: 1 });
  assert.equal(game.relicInventory.length, 1);
  assert.equal(game.relicInventory[0].owner, recipient.id);
  assert.deepEqual(REL.contrabandSeal.attrs, { 3: 1 });
});

test('los cuatro escondites se anotan una vez y no conceden otra recompensa al recargar', () => {
  let game = { gold: 0, party: [{ id: 'p0' }] };
  const stashes = CAZAL_REGION.stashes.filter(({ type }) => ['bridgeBag', 'neighborCrate', 'warehouseSafe', 'canalCache'].includes(type));
  assert.equal(stashes.length, 4);
  for (const { map, interaction, type } of stashes) {
    assert.equal(item(maps[map], interaction).hidden, true);
    const request = { id: `${map}/${interaction}`, type };
    assert.equal(searchContainer(game, request, () => 0).ok, true);
    game = JSON.parse(JSON.stringify(game));
    assert.equal(searchContainer(game, request, () => assert.fail('repetición del sorteo')).ok, false);
  }
  assert.deepEqual(game.party[0].inventory, { bread: 1, potion: 1 });
  assert.equal(game.gold, 18);
});

test('una combinación incorrecta no abre el doble fondo y la pista permite resolverlo', () => {
  const map = maps['cazal-warehouse'];
  const latch = item(map, 'pestillo-caja');
  const safe = item(map, 'fondo-caja');
  const { state, page } = open(createState(map.id), map, latch);
  const wrong = choose(state, latch, page.options.find(option => option.next === 'atascado'));
  assert.equal(visible(discover(wrong.state, map, safe).state, map, safe), false);
  const clue = item(map, 'guia-almacen');
  assert.match(clue.text, /cobre, hierro, latón/);
  const correct = choose(open(wrong.state, map, clue).state, latch, page.options.find(option => option.next === 'abierto'));
  assert.equal(visible(discover(correct.state, map, safe).state, map, safe), true);
});

test('la niebla persiste, no revela todo al entrar y acepta el guardado anterior', () => {
  const old = createState(city.id);
  delete old.surveyed;
  const initial = parseState(JSON.stringify(old));
  assert.deepEqual(surveyedTiles(initial, city), []);
  const first = revealNearby(initial, city, { x: 0, z: 0 });
  assert.equal(surveyedTiles(first, city).length, 9);
  assert.equal(revealNearby(first, city, { x: .5, z: 1 }), first);
  assert.equal(knowsPosition(first, city, { x: -24, z: -3 }), false);
  const walked = revealNearby(first, city, { x: -24, z: -3 });
  assert.equal(knowsPosition(walked, city, { x: -24, z: -3 }), true);
  assert.deepEqual(parseState(JSON.stringify(walked)).surveyed, walked.surveyed);
  assert.throws(() => parseState(JSON.stringify({ ...walked, surveyed: { [city.id]: ['corrupto'] } })), /no es válido/);
});

test('la sala comparte el descubrimiento, arbitra reclamos y conserva en reconexión y checkpoint', () => {
  const service = createRecoverableRoomService(options);
  const room = table(service, 2);
  room.toStreet();
  const hidden = item(city, 'bolsa-puente');
  assert.equal(visible(room.game().exploration, city, hidden), false);
  const before = room.game().party.map(unit => unit.inventory.bread ?? 0);
  assert.equal(room.interact(2, hidden.id).accepted, true);
  assert.equal(room.interact(1, hidden.id).accepted, true);
  const game = room.game();
  assert.equal(game.containers[`${city.id}/${hidden.id}`].searcher, 'p1');
  assert.deepEqual(game.party.map(unit => unit.inventory.bread ?? 0), [before[0], before[1] + 1]);
  assert.equal(knowsPosition(game.exploration, city, hidden), true);
  assert.equal(visible(game.exploration, city, hidden), true);
  const recovered = restoreRecoverableRoomService(service.checkpoint(), options);
  const guest = recovered.snapshot('s2', room.roomId()).snapshot.game;
  assert.deepEqual(guest.exploration.surveyed, game.exploration.surveyed);
  assert.deepEqual(guest.containers, game.containers);
});

test('el servidor concede un manual compartido y lo adjudica por los votos habituales', () => {
  const room = table(createRecoverableRoomService(options), 2);
  room.toStreet();
  const state = room.game();
  const giver = item(city, 'curiosa');
  state.exploration.flags.push('aviso-puente', 'cartera-maestra');
  const session = createCampaignCommandSession({ maps, random: () => .5, restored: { state, revision: 0 } });
  const send = (actorId, intent) => session.dispatch({ type: 'game.campaign', actorId, intent });
  const interact = actor => send(actor, { kind: 'interact', target: giver.id, x: 12.5, z: -4.25, rotation: 0 });
  const answer = (actor, seat, effect) => {
    const page = session.snapshot().exploration.talks[seat].page;
    const option = page.options.findIndex(option => option.effects?.includes(effect));
    assert.ok(option >= 0, effect);
    assert.equal(send(actor, { kind: 'choose', option }).ok, true);
  };
  assert.equal(interact('p0').ok, true);
  answer('p0', 'p1', 'quest:pertenencia-perdida:accepted');
  assert.equal(interact('p1').ok, true);
  answer('p1', 'p2', 'quest:pertenencia-perdida:done');
  assert.equal(session.snapshot().books.intellect, 1);
  for (const actor of ['p0', 'p1']) {
    assert.equal(send(actor, { kind: 'manage', op: 'lootVote', args: ['quest:pertenencia-perdida:0', 'p1'] }).ok, true);
  }
  assert.equal(session.snapshot().party[1].books.intellect, 1);
  assert.equal(session.snapshot().books.intellect, 0);
});

test('la campaña principal no pide secundarias y los jefes conservan su botín original', () => {
  const room = table(createRecoverableRoomService(options), 1);
  room.toStreet();
  assert.equal(room.interact(1, 'salida-region').accepted, true);
  assert.ok(room.game().exploration.flags.includes('region-cazal-superada'));
  assert.ok(quests.every(id => !room.game().exploration.quests[id]));
  assert.equal(ENCOUNTERS.sewerCrocodile.coinsPerHero, 12);
  assert.equal(ENCOUNTERS.mobsterBoss.coinsPerHero, 18);
  assert.deepEqual(LOOT_TABLES[ENCOUNTERS.sewerCrocodile.loot].entries.map(entry => entry.key),
    [`armor:${CROCODILE_CUIRASS_ID}`, 'accessory:crocodileGloves', 'accessory:crocodileBoots', 'crocodileJaw']);
  assert.deepEqual(LOOT_TABLES[ENCOUNTERS.mobsterBoss.loot].entries, [{ weight: 1, category: 'book', key: 'talent' }]);
});
