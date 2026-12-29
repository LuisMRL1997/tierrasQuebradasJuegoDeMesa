import assert from 'node:assert/strict';
import test from 'node:test';
import { isValidAppearance } from '../../js/characters3d/appearance-contract.mjs';
import { bindAppearanceOptions, renderAppearanceOptions } from '../../js/ui/creator-appearance.mjs';

test('el modo clásico no muestra controles 3D y un borrador incompleto muestra valores seguros', () => {
  const hero = { cls: 'barbaro', portrait: 4, appearance3d: { hair: '<imagen>' } };
  const options = { hero, escape: value => String(value) };
  const classic = renderAppearanceOptions(options);
  assert.match(classic, /data-appearance-mode="classic" aria-pressed="true"/);
  assert.doesNotMatch(classic, /data-appearance="/);
  const personalized = renderAppearanceOptions({ ...options, personalized: true });
  assert.match(personalized, /data-appearance-mode="3d" aria-pressed="true"/);
  assert.equal((personalized.match(/data-appearance="/g) || []).length, 21);
  assert.doesNotMatch(personalized, /<imagen>/);
  const fallback = renderAppearanceOptions({ ...options, error: 'Se conserva el retrato clásico.' });
  assert.match(fallback, /role="status">Se conserva el retrato clásico/);
});

test('editar o sortear cambia solo la apariencia del héroe activo', () => {
  const hero = { cls: 'barbaro', portrait: 6, weapon: 3, offhand: 'shield',
    gear: { armor: 2 }, attrs: [1, 0], learned: { charge: 1 }, talents: ['baIra'] };
  const original = structuredClone(hero);
  const camera = { type: 'select-one', dataset: { appearance: 'modelVariant' }, value: 'original' };
  const hairColor = { type: 'color', dataset: { appearance: 'hairColor' }, value: '#125689' };
  const random = {};
  let updates = 0;
  bindAppearanceOptions({
    querySelectorAll: () => [camera, hairColor],
    querySelector: () => random,
  }, hero, () => updates++, () => 0);
  camera.onchange();
  assert.equal(hero.appearance3d.modelVariant, 'original');
  hairColor.value = '#125689';
  hairColor.oninput();
  assert.equal(hero.appearance3d.hairColor, '#125689');
  assert.equal(hero.appearance3d.modelVariant, 'original');
  random.onclick();
  assert.ok(isValidAppearance(hero.appearance3d));
  assert.equal(hero.appearance3d.modelVariant, 'refined');
  assert.equal(updates, 3);
  const { appearance3d, ...gameplay } = hero;
  assert.deepEqual(gameplay, original);
});
