import test from 'node:test';
import assert from 'node:assert/strict';
import { createSkillViews } from '../../js/ui/skills.mjs';
import { renderSkillsStep } from '../../js/ui/creator-steps.mjs';

const repertoire = '<details class="build-repertoire"></details>';

test('el Zahorí consulta el repertorio completo antes de elegir escuela', () => {
  const { wisdomUI } = createSkillViews({ specs: () => [], advice: { repertoire: () => repertoire } });
  assert.ok(wisdomUI({ cls: 'conjurador' }, 0, true).includes(repertoire));
});

test('el paso de habilidades sin tarjetas conserva el repertorio', () => {
  const html = renderSkillsStep({
    skillData: { cards: [], emptyNotice: 'Elige escuela', repertoireHtml: repertoire },
    escape: text => text
  });
  assert.ok(html.includes(repertoire));
});
