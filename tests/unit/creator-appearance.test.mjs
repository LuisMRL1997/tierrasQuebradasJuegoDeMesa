import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultAppearanceForClass, isValidAppearance } from '../../js/characters3d/appearance-contract.mjs';
import { bindAppearanceOptions, renderAppearanceOptions } from '../../js/ui/creator-appearance.mjs';
import { CreatorPreview } from '../../js/ui/creator-preview.mjs';

test('la apariencia 3D está siempre disponible, sin selector de modo, por grupos', () => {
  const hero = { cls: 'barbaro', portrait: 4, appearance3d: { hair: '<imagen>' } };
  const html = renderAppearanceOptions({ hero, openGroups: new Set(['hair']), escape: value => String(value) });
  assert.doesNotMatch(html, /data-appearance-mode|clásico|modelVariant/i);
  assert.equal((html.match(/data-appearance="/g) || []).length, 20);
  assert.deepEqual([...html.matchAll(/data-appearance-group="(\w+)"/g)].map(match => match[1]),
    ['body', 'hair', 'clothes', 'extras']);
  assert.match(html, /data-appearance-group="hair" open/);
  assert.doesNotMatch(html, /<imagen>/);
});

test('editar o sortear cambia solo la apariencia del héroe activo', () => {
  const hero = { cls: 'barbaro', portrait: 6, weapon: 3, offhand: 'shield',
    gear: { armor: 2 }, attrs: [1, 0], learned: { charge: 1 }, talents: ['baIra'] };
  const original = structuredClone(hero);
  const body = { type: 'select-one', dataset: { appearance: 'body' }, value: 'humanoid_female' };
  const hairColor = { type: 'color', dataset: { appearance: 'hairColor' }, value: '#125689' };
  const random = {};
  let updates = 0;
  bindAppearanceOptions({
    querySelectorAll: () => [body, hairColor],
    querySelector: () => random,
  }, hero, () => updates++, () => 0);
  body.onchange();
  assert.equal(hero.appearance3d.body, 'humanoid_female');
  hairColor.value = '#125689';
  hairColor.oninput();
  assert.equal(hero.appearance3d.hairColor, '#125689');
  assert.equal(hero.appearance3d.body, 'humanoid_female');
  random.onclick();
  assert.ok(isValidAppearance(hero.appearance3d));
  assert.equal(Object.hasOwn(hero.appearance3d, 'modelVariant'), false);
  assert.equal(updates, 3);
  const { appearance3d, ...gameplay } = hero;
  assert.deepEqual(gameplay, original);
});

test('abrir la vista previa sin editar conserva la apariencia sin guardar y sigue la clase activa', async t => {
  const hero = { cls: 'barbaro', name: 'Ada', portrait: 3 };
  const rendered = [];
  const preview = new CreatorPreview(async () => ({
    createCreatorPreviewScene: () => ({
      async apply(config) {
        rendered.push(config);
        return config;
      },
      dispose() {},
    }),
  }));
  t.after(() => preview.close());

  const camera = {};
  const frame = {
    isConnected: true,
    setAttribute() {},
    querySelector: selector => selector === 'select' ? camera : {},
    remove() {},
  };
  const slot = { append() {}, contains: node => node === frame };
  const root = {
    ownerDocument: {
      createElement: () => frame,
      defaultView: {
        MutationObserver: class {
          observe() {}
          disconnect() {}
        },
      },
    },
    querySelector: () => slot,
    contains: node => node === frame,
  };
  const onError = () => assert.fail('La vista previa debería renderizarse');

  preview.show(root, hero, onError);
  await new Promise(setImmediate);
  assert.equal(camera.disabled, false);
  assert.equal(rendered[0].body, defaultAppearanceForClass('barbaro').body);
  assert.equal(Object.hasOwn(hero, 'appearance3d'), false);

  hero.cls = 'aruspice';
  preview.show(root, hero, onError);
  await new Promise(setImmediate);
  const expected = defaultAppearanceForClass('aruspice');
  assert.equal(rendered[1].body, expected.body);
  assert.equal(rendered[1].shirtColor, expected.shirtColor);
  assert.notEqual(rendered[1].body, rendered[0].body);
  assert.equal(Object.hasOwn(hero, 'appearance3d'), false);
});
