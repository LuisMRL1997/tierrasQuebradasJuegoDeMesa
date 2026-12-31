import test from 'node:test';
import assert from 'node:assert/strict';
import { campRedirect, createCampaignEntry } from '../../js/ui/campaign-entry.mjs';
import { gameOverExits, gameOverSummary } from '../../js/ui/game-over.mjs';
import { HEALTH_COLORS, healthColor } from '../../js/ui/health-color.mjs';
import { selectCampaigns } from '../../js/ui/library.mjs';

test('health bars change colour at full, above half, half and a quarter', () => {
  const tones = [[20, 'full'], [19, 'high'], [16, 'high'], [11, 'high'], [10, 'half'], [6, 'half'], [5, 'low'], [0, 'low']];
  for (const [hp, tone] of tones) assert.equal(healthColor(hp, 20), HEALTH_COLORS[tone], `${hp}/20`);
});

test('campaign opens the explorer; the classic expedition stays behind a flag', () => {
  const visited = [];
  const entry = createCampaignEntry({ search: '', assign: url => visited.push(url) });
  assert.equal(entry.create, false);
  entry.enter('a b');
  assert.deepEqual(visited, ['explore.html?group=a%20b']);
  assert.equal(createCampaignEntry({ search: '?campana=nueva' }).create, true);
  assert.equal(createCampaignEntry({ search: '?modo=expedicion' }), null);
});

test('game over summarises the adventure and offers only leaving or starting anew', () => {
  const game = { stage: 2, party: [{ name: 'Ada', cls: 'barbaro', level: 3 }, { name: 'Luz', cls: 'aruspice', level: 2 }] };
  const summary = gameOverSummary(game, 'Mi campaña');
  assert.deepEqual([summary.title, summary.cleared, summary.level], ['Mi campaña', 2, 3]);
  assert.deepEqual(summary.heroes.map(hero => hero.name), ['Ada', 'Luz']);
  const visited = [];
  const exits = gameOverExits({ location: { assign: url => visited.push(url) } });
  exits.menu();
  exits.restart();
  assert.deepEqual(visited, ['index.html', 'index.html?campana=nueva']);
});

test('lost campaigns are kept apart from the ones that can continue', () => {
  const card = (title, phase) => ({ title, phase, stage: 0, updated: 0, group: [] });
  const cards = [card('a', 'camp'), card('b', 'lost'), card('c', 'won')];
  const titles = filter => selectCampaigns(cards, { filter }, []).map(item => item.title);
  assert.deepEqual([titles('active'), titles('lost'), titles('won')], [['a'], ['b'], ['c']]);
});

test('classic expeditions beyond chapter II stay in their refuge', () => {
  const entry = {};
  const route = game => campRedirect(entry, game);
  assert.equal(route({ phase: 'camp', stage: 0 }), 'explore');
  assert.equal(route({ phase: 'victory', stage: 0 }), 'explore');
  assert.equal(route({ phase: 'victory', stage: 1 }), null);
  assert.equal(route({ phase: 'camp', stage: 3 }), null);
  assert.equal(route({ phase: 'won', stage: 4 }), null);
  assert.equal(route({ phase: 'lost', stage: 3 }), null);
  assert.equal(route({ phase: 'victory', stage: 1, exploration: {} }), 'explore');
  assert.equal(route({ phase: 'lost', stage: 1, exploration: {} }), 'over');
});
