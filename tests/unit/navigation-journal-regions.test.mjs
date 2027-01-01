import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { setImmediate as settle } from 'node:timers/promises';
import { createState } from '../../js/exploration/state.mjs';
import { createNavigationHud } from '../../js/scenarios3d/navigation-hud.mjs';
import { parseMap } from '../../js/scenarios3d/schema.mjs';
import { createNavigationDocument, descendants } from '../helpers/navigation-document.mjs';

const load = id => parseMap(readFileSync(new URL(`../../assets/scenarios/${id}.json`, import.meta.url), 'utf8'));

test('un encargo escuchado sigue disponible al viajar a un escenario de otra región', async () => {
  const elsewhere = { ...load('alveric-office'), id: 'otra-region' };
  const story = {
    ...createState('otra-region', [{ id: 'p1', name: 'Nara' }]),
    visited: ['alveric-office', 'cazal-streets', 'otra-region'], used: ['cazal-streets/barrendera']
  };
  const document = createNavigationDocument();
  const hud = createNavigationHud({
    document, host: document.body, owner: 'prueba', loadMap: async id => load(id),
    exploration: () => ({ story, locate: () => ({ map: elsewhere, figures: [] }) }),
    party: () => [], blocked: () => false, getStorage: () => ({ getItem: () => null, setItem() {} })
  });
  hud.refresh();
  await settle();
  descendants(document.body).find(node => node.getAttribute('id') === 'journal-open').click();
  const cards = descendants(document.body).filter(node => node.getAttribute('data-quest') === 'limpieza-ciudad');
  assert.equal(cards.length, 1);
  const section = descendants(document.body).find(node => node.getAttribute('data-status') === 'available');
  assert.ok(section.children.includes(cards[0]));
  assert.ok(descendants(cards[0]).some(node => node.textContent.includes('Vecina indignada')
    && node.getAttribute('class') === 'quest-objective'));
  hud.dispose();
});
