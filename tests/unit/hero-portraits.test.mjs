import assert from 'node:assert/strict';
import test from 'node:test';
import { isValidAppearance } from '../../js/characters3d/appearance-contract.mjs';
import { heroPortrait, portraitRequest, watchHeroPortraits } from '../../js/ui/hero-portraits.mjs';

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

function image(hero) {
  const html = heroPortrait(hero, escape);
  const data = html.match(/data-hero3d="([^"]*)"/)[1].replaceAll('&quot;', '"').replaceAll('&amp;', '&');
  return { dataset: { hero3d: data }, isConnected: true };
}

test('el retrato nunca usa arte 2D y acepta partidas sin apariencia', () => {
  const html = heroPortrait({ cls: 'barbaro', portrait: 3, weapon: 0, gear: { armor: 1 } }, escape, '"Ada"');
  assert.match(html, /^<img class="hero-portrait" data-hero3d=/);
  assert.doesNotMatch(html, /src=|assets\//);
  assert.match(html, /alt="&quot;Ada&quot;"/);
  const request = portraitRequest({ cls: 'barbaro', portrait: 3 });
  assert.ok(isValidAppearance(request.config) || request.config.body);
});

test('las imágenes nuevas se rellenan con el render 3D, con caché y estado de error', async () => {
  const images = [image({ cls: 'barbaro' }), image({ cls: 'barbaro' }), image({ cls: 'aruspice' })];
  const rendered = [];
  let observe;
  let pending = images;
  const document = {
    documentElement: {},
    defaultView: { MutationObserver: class {
      constructor(callback) { observe = callback; }
      observe() {}
    } },
    querySelectorAll: () => pending.filter(item => !item.dataset.hero3dState)
  };
  watchHeroPortraits(document, async () => ({ createPortraitRenderer: async () => async config => {
    rendered.push(config);
    if (rendered.length > 1) throw Error('sin WebGL');
    return 'data:image/png;base64,AA';
  } }));
  for (let turn = 0; turn < 5; turn++) await new Promise(setImmediate);
  observe([]);
  assert.equal(rendered.length, 2);
  assert.deepEqual(images.map(item => item.dataset.hero3dState), ['ready', 'ready', 'error']);
  assert.equal(images[1].src, images[0].src);
});
