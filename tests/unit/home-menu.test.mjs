import test from 'node:test';
import assert from 'node:assert/strict';
import { HomeMenu } from '../../js/ui/home-menu.mjs';

function fixture() {
  const buttons = new Map();
  const shell = {
    root: {
      innerHTML: '',
      querySelectorAll() {
        buttons.clear();
        for (const [, home] of this.innerHTML.matchAll(/data-home="([^"]+)"/g)) {
          buttons.set(home, { dataset: { home } });
        }
        return [...buttons.values()];
      },
      querySelector: () => null
    },
    report() {},
    show() {}
  };
  const calls = [];
  const menu = new HomeMenu(shell, () => calls.push('online-playtest'));
  const render = view => menu.show(view, { archive: () => calls.push('archive'), manual: () => calls.push('manual') });
  const click = id => buttons.get(id).onclick();
  return { render, click, buttons, calls, shell, menu };
}

test('los modos vuelven a su submenú y solo la campaña solitaria abre el Archivo', () => {
  const { render, click, buttons, calls, shell } = fixture();
  render('root');
  assert.deepEqual([...buttons.keys()], ['solo', 'online', 'tutorial']);
  click('solo');
  assert.match(shell.root.innerHTML, /<strong>Campaña<\/strong>/);
  assert.match(shell.root.innerHTML, /Juego infinito/);
  click('solo-infinite');
  assert.match(shell.root.innerHTML, /Próximamente/);
  click('solo');
  click('archive');
  click('root');
  click('online');
  for (const mode of ['online-infinite']) {
    click(mode);
    assert.match(shell.root.innerHTML, /Próximamente/);
    click('online');
  }
  click('online-playtest');
  click('online-campaign');
  assert.deepEqual(calls, ['archive', 'online-playtest', 'online-playtest']);
});

test('el Tutorial permite desplegar los pasos y abrir el manual o la campaña', () => {
  const { render, click, calls, shell, menu } = fixture();
  render('tutorial');
  assert.equal(menu.view, 'tutorial');
  assert.equal([...shell.root.innerHTML.matchAll(/<details\b/g)].length, 4);
  for (const label of ['Crea tu expedición', 'Acciones libres', 'PS, FV', 'Exploración y progresión']) {
    assert.ok(shell.root.innerHTML.includes(label));
  }
  click('manual');
  click('archive');
  assert.deepEqual(calls, ['manual', 'archive']);
});
