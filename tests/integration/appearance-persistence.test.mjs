import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultAppearanceForClass } from '../../js/characters3d/appearance-contract.mjs';
import { LEGACY_SAVE_KEY, serializeCampaign } from '../../js/systems/save-session.mjs';
import { createCombatSession } from '../helpers/combat-session.mjs';

test('guarda la apariencia del héroe y recupera una ficha local dañada sin cambiar el retrato', () => {
  const session = createCombatSession();
  let stored;
  session.localStorage.getItem = key => key === LEGACY_SAVE_KEY ? stored ?? null : null;
  session.localStorage.setItem = (key, value) => {
    assert.equal(key, LEGACY_SAVE_KEY);
    stored = value;
  };
  const defaults = defaultAppearanceForClass('barbaro');
  const appearance3d = { ...defaults, body: 'humanoid_female', beardColor: '#CE9941' };
  const draft = { name: 'Ada', cls: 'barbaro', attrs: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    level: 1, portrait: 8, weapon: 0, gear: { armor: 1 }, learned: { charge: 1 }, talents: ['baIra'] };
  session.draft = [{ ...draft, appearance3d }, { ...draft, name: 'Luz', portrait: 2, appearance3d: defaults }];
  session.start();
  assert.deepEqual(JSON.parse(stored).party.map(hero => hero.appearance3d), [appearance3d, defaults]);
  const [ada, luz] = session.load().party;
  assert.deepEqual(ada.appearance3d, appearance3d);
  assert.deepEqual(luz.appearance3d, defaults);
  assert.deepEqual(session.getStats(ada), session.getStats(luz));

  const campaign = JSON.parse(stored);
  campaign.party[0].appearance3d.modelVariant = 'original';
  assert.ok(session.validImport(campaign));
  stored = serializeCampaign(campaign);
  const legacy = session.load().party[0];
  assert.equal(legacy.appearance3d.body, appearance3d.body);
  assert.equal(legacy.appearance3d.beardColor, appearance3d.beardColor);

  campaign.party[0].appearance3d = { version: 10, portrait: 1 };
  assert.ok(session.validImport(campaign));
  stored = serializeCampaign(campaign);
  const recovered = session.load().party[0];
  assert.deepEqual(recovered.appearance3d, defaults);
  assert.equal(recovered.portrait, 8);
  assert.equal(recovered.gear.armor, campaign.party[0].gear.armor);

  delete campaign.party[0].appearance3d;
  stored = serializeCampaign(campaign);
  assert.equal(Object.hasOwn(session.load().party[0], 'appearance3d'), false);
});
