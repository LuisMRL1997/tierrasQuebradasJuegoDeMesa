import test from 'node:test';
import assert from 'node:assert/strict';
import { createOnlineResults } from '../../js/exploration/online-results.mjs';

// DOM mínimo para leer lo que muestra la pantalla y pulsar sus salidas.
function fakeDocument() {
  const visited = [];
  const node = tag => ({
    tag, children: [], dataset: {}, className: '', textContent: '', open: false,
    append(...items) { this.children.push(...items); },
    replaceChildren(...items) { this.children = items; },
    setAttribute() {}, addEventListener() {},
    showModal() { this.open = true; }, close() { this.open = false; }
  });
  const body = node('body');
  const document = {
    body, createElement: node,
    querySelector: selector => body.children.find(item => `dialog.${item.className}` === selector && item.open) ?? null,
    defaultView: { parent: { location: { assign: url => visited.push(url) } } }
  };
  return { document, body, visited };
}
const text = item => [item.textContent, ...item.children.map(text)].join(' ');
const find = (item, id) => (item.dataset?.gameOver === id ? item : item.children.map(child => find(child, id)).find(Boolean));

test('every player sees the same Game Over from the shared state, once, and can only leave', () => {
  const { document, body, visited } = fakeDocument();
  const dialog = document.createElement('dialog');
  dialog.ownerDocument = document;
  const results = createOnlineResults({ dialog, api: { heroId: () => 'p1' } });
  const game = { phase: 'lost', stage: 1, encounterId: 'e2', party: [{ name: 'Ada', cls: 'barbaro', level: 2 }] };
  results.show(game);
  results.show(game);
  const screens = body.children.filter(item => item.className === 'game-over');
  assert.equal(screens.length, 1);
  assert.match(text(screens[0]), /Game Over.*terminado para siempre.*Encuentros superados: 1.*Ada/s);
  find(screens[0], 'menu').onclick();
  find(screens[0], 'restart').onclick();
  assert.deepEqual(visited, ['index.html', 'multiplayer.html?campana=nueva']);
});
