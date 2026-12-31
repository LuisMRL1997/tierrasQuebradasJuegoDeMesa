import assert from 'node:assert/strict';
import test from 'node:test';
import { creatorShortcut } from '../../js/ui/creator-keys.mjs';

function creator({ step = 1, dialog = null } = {}) {
  const clicked = [];
  const button = (name, extra = {}) => ({ ...extra, click: () => clicked.push(name) });
  const nodes = Array.from({ length: 6 }, (_, index) => button(`paso${index + 1}`,
    { getAttribute: () => index === step ? 'step' : null }));
  const buttons = { '#prevStep': button('anterior'), '#nextStep': button('siguiente'),
    '#older': button('pagina-', { disabled: true }), '#newer': button('pagina+') };
  const shell = { querySelector: selector => selector === '.creator-step-node' ? nodes[0] : buttons[selector],
    querySelectorAll: () => nodes };
  const root = { querySelector: () => shell, ownerDocument: { querySelector: () => dialog } };
  const press = (key, extra = {}) => creatorShortcut(root, { key, ...extra });
  return { press, clicked };
}

test('los atajos pulsan paso, anterior, siguiente y página del creador', () => {
  const { press, clicked } = creator();
  for (const key of ['3', 's', 'A', 'ArrowRight']) assert.equal(press(key), true);
  assert.equal(press('ArrowLeft'), false);
  assert.deepEqual(clicked, ['paso3', 'siguiente', 'anterior', 'pagina+']);
});

test('los atajos no actúan al escribir, con modificadores, con diálogo ni salen del creador', () => {
  const { press, clicked } = creator();
  assert.equal(press('s', { target: { matches: () => true } }), false);
  assert.equal(press('s', { ctrlKey: true }), false);
  assert.equal(creator({ dialog: {} }).press('s'), false);
  assert.equal(creator({ step: 0 }).press('a'), false);
  assert.deepEqual(clicked, []);
});
