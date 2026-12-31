import test from 'node:test';
import assert from 'node:assert/strict';
import { createCampaignRules } from '../../js/campaign/rules.mjs';
import { pendingReport } from '../../js/campaign/spoils.mjs';
import { createCampaignCommandSession } from '../../js/engine/campaign-command-session.mjs';
import { createGameSession } from '../../js/engine/create-game-session.mjs';
import { createCommandCharacter } from '../../js/engine/command-character.mjs';
import { beginEncounterCombat } from '../../js/exploration/begin-combat.mjs';
import { DEMO_HEROES } from '../../js/exploration/party-members.mjs';
import { createState } from '../../js/exploration/state.mjs';
import { createSeededRandom } from '../../js/systems/random-source.mjs';
import { SaveRepository } from '../../js/storage/saves.mjs';
import { createAdventureStore } from '../../js/exploration/adventure-store.mjs';
import { scenarioMaps } from '../../server/scenario-maps.mjs';
import { createCampaignGame, restoreCampaignGame } from '../../server/campaign-game.mjs';

const memory = () => {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key), key: index => [...values.keys()][index] ?? null,
    get length() { return values.size; }
  };
};

// Combate empezado desde la campaña explorada, en el escenario de Alveric.
function fight() {
  let ports;
  const storage = memory();
  const { context } = createGameSession({ randomSeed: 7, getStorage: () => storage, confirm: () => false }, options => {
    ports = options;
    return { mount() {}, render() {} };
  });
  const { sessionState, domain } = ports;
  sessionState.draft = DEMO_HEROES.map(hero => createCommandCharacter(structuredClone(hero), domain));
  domain.start();
  const game = context.state;
  const map = scenarioMaps()['cazal-streets'];
  const [definition] = map.encounters;
  const spawn = map.spawns[0];
  beginEncounterCombat({
    stage: definition.stage, map: { ...map, combat: map.combat }, key: definition.id,
    participants: game.party.map((_, i) => ({ ref: `p${i + 1}`, x: spawn.x + i, z: spawn.z })),
    exploration: { combat: { encounter: definition.id, scenario: map.id, returnTo: [] } }
  }, game, domain);
  return { context, domain, game };
}

test('winning revives the fallen and heals everyone without restoring what was spent', () => {
  const { context, domain, game } = fight();
  const [survivor, hurt, fallen] = game.party;
  hurt.hp = 1;
  hurt.fv = 0;
  hurt.armorDur = 0;
  hurt.stun = 1;
  hurt.burn62 = { n: 2, left: 2 };
  hurt.inventory.bread = (hurt.inventory.bread ?? 1) - 1;
  const bread = hurt.inventory.bread;
  fallen.hp = 0;
  const gold = game.gold;
  for (const enemy of game.enemies) enemy.hp = 0;
  context.endTurn();
  assert.equal(game.phase, 'victory');
  for (const unit of [survivor, hurt, fallen]) assert.equal(unit.hp, domain.getStats(unit).hp);
  assert.deepEqual([hurt.fv, hurt.armorDur, hurt.inventory.bread, hurt.stun, hurt.burn62], [0, 0, bread, 0, undefined]);
  assert.ok(game.gold > gold);
});

test('a lost encounter ends the explored campaign for good', () => {
  const { context, domain, game } = fight();
  game.party[0].hp = 0;
  context.endTurn();
  assert.notEqual(game.phase, 'lost', 'one fallen hero is not a defeat');
  for (const unit of game.party) unit.hp = 0;
  const gold = game.gold;
  context.endTurn();
  assert.equal(game.phase, 'lost');
  assert.equal(game.gold, gold);
  assert.equal(domain.campOperations.advanceMission(game, { allowPending: true }), 'over');
  assert.throws(() => createCampaignRules().rest(game), /terminado/);

  const storage = memory();
  const repository = new SaveRepository(storage);
  const exploration = { ...game.exploration, combat: { ...game.exploration.combat, encounter: 'x' } };
  repository.write('lost', { ...game, exploration }, 'Perdida');
  const store = createAdventureStore(() => storage, new SaveRepository(storage));
  assert.equal(store.outcome('lost').won, false);
  assert.equal(store.game('lost').phase, 'lost');
  assert.equal(pendingReport(store.game('lost')), null);
  assert.equal(new SaveRepository(storage).list()[0].phase, 'lost', 'the record is kept');
});

test('the shared campaign refuses every order after the defeat, also after restoring', () => {
  const party = DEMO_HEROES.map(hero => structuredClone(hero));
  const session = createCampaignCommandSession({ random: createSeededRandom(3), maps: scenarioMaps() });
  assert.equal(session.dispatch({ type: 'game.create', party }).ok, true);
  const game = session.snapshot();
  assert.equal(game.exploration.scenario, 'alveric-office');
  const restored = createCampaignCommandSession({
    random: createSeededRandom(3), maps: scenarioMaps(), restored: { state: { ...game, phase: 'lost' }, revision: 5 }
  });
  for (const intent of [
    { kind: 'move', x: 0, z: 0, rotation: 0 }, { kind: 'manage', op: 'rest', args: [] }, { kind: 'endTurn' }
  ]) {
    assert.equal(restored.dispatch({ type: 'game.campaign', actorId: 'p0', intent }).code, 'CAMPAIGN_OVER');
  }
  assert.equal(restored.snapshot().phase, 'lost');

  const server = createCampaignGame({ rulesVersion: 'r', randomSeed: 11 });
  server.dispatch({ type: 'game.create', party });
  const saved = server.checkpoint();
  assert.equal(restoreCampaignGame(saved, { rulesVersion: 'r' }).snapshot().exploration.scenario, 'alveric-office');
});

test('exploring a defeated or late classic expedition does not convert it', () => {
  const storage = memory();
  const repository = new SaveRepository(storage);
  const store = createAdventureStore(() => storage, repository);
  const state = createState('alveric-office');
  const party = [{ name: 'Ada', cls: 'barbaro', hp: 0 }];
  for (const [slot, campaign] of [['beaten', { phase: 'lost', stage: 0 }], ['late', { phase: 'camp', stage: 3 }]]) {
    repository.write(slot, { ...campaign, party }, slot);
    store.save(slot, state);
    assert.equal(store.game(slot).exploration, undefined, slot);
    assert.equal(store.game(slot).phase, campaign.phase);
  }
  repository.write('fresh', { phase: 'camp', stage: 0, party }, 'fresh');
  store.save('fresh', state);
  assert.equal(store.game('fresh').exploration.scenario, 'alveric-office');
});
