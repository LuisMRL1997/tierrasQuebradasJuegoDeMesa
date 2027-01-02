import assert from 'node:assert/strict';
import test from 'node:test';
import { awardExperience, groupExperience, validExperience } from '../../js/campaign/experience.mjs';
import { experienceReport } from '../../js/exploration/experience-report.mjs';

const group = () => ({ party: [{ level: 4, upgrade: 2, tp: 3 }, { level: 4, upgrade: 0, tp: 1 }] });

test('la experiencia de una campaña antigua parte del nivel guardado sin duplicar beneficios', () => {
  const game = group();
  assert.equal(groupExperience(game), 300);
  assert.equal(validExperience(game.campaignExperience), true);
  assert.deepEqual(awardExperience(game, 2, 30), { encounterId: 2, xp: 30, levels: 0 });
  assert.deepEqual(game.party, group().party);
  assert.equal(groupExperience(game), 330);
  assert.equal(awardExperience(game, 2, 30), null);
  assert.equal(groupExperience(game), 330);
});

test('el umbral exacto y las subidas múltiples aplican los beneficios a todo el grupo', () => {
  const game = group();
  awardExperience(game, 2, 90);
  assert.equal(awardExperience(game, 3, 10).levels, 1);
  assert.equal(game.campaignExperience.partial, 0);
  assert.equal(awardExperience(game, 4, 250).levels, 2);
  assert.equal(game.campaignExperience.partial, 50);
  assert.deepEqual(game.party.map(hero => hero.level), [7, 7]);
  assert.equal(game.party[0].upgrade - game.party[1].upgrade, 2);
  assert.equal(game.party[0].tp - game.party[1].tp, 2);
  assert.ok(game.party[1].upgrade > 0 && game.party[1].tp > 1);
  assert.equal(groupExperience(game), 650);
  assert.equal(validExperience(JSON.parse(JSON.stringify(game.campaignExperience))), true);
  assert.equal(validExperience({ ...game.campaignExperience, partial: 100 }), false);
  assert.equal(awardExperience(game, 3, 10), null);
});

test('resultados distinguen la XP, una subida y una misión sin XP', () => {
  const document = { createElement: tag => ({ tag, children: [], append(node) { this.children.push(node); } }) };
  const game = group();
  awardExperience(game, 2, 30);
  const report = experienceReport(document, game, { xp: 30, level: 4, levels: 0 });
  assert.equal(report.length, 2);
  assert.match(report[0].textContent, /\+30.*330/);
  assert.match(report[1].textContent, /Faltan 70 XP/);
  assert.equal(report[1].children[0].value, 30);
  assert.match(experienceReport(document, game, { xp: 105, level: 5, levels: 1 })[2].textContent, /Subida de nivel/);
  assert.deepEqual(experienceReport(document, game, { quest: 'q', xp: 0 }), []);
});

test('un entrenamiento no concede experiencia ni cambia los niveles', () => {
  const game = { ...group(), training: true };
  assert.equal(awardExperience(game, 1, 200), null);
  assert.deepEqual(game.party, group().party);
  assert.equal(game.campaignExperience, undefined);
});
