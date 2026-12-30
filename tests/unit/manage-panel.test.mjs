import assert from 'node:assert/strict';
import test from 'node:test';
import { createManagePanel } from '../../js/ui/manage-panel.mjs';

// Documento mínimo: cada selector devuelve elementos estables según el HTML pintado.
function fakeDocument() {
  const single = new Map();
  let lists = new Map();
  const node = () => ({ innerHTML: '', dataset: {}, focus() {} });
  const get = selector => single.get(selector) ?? single.set(selector, node()).get(selector);
  return {
    html: () => get('#campbody').innerHTML,
    querySelector: get,
    querySelectorAll(selector) {
      const name = selector.slice(6, -1);
      const found = [...(get('#app').innerHTML + get('#campbody').innerHTML).matchAll(new RegExp(`data-${name}(?:="([^"]*)")?`, 'g'))];
      const key = name.replace(/-(\w)/g, (_, letter) => letter.toUpperCase());
      lists.set(selector, found.map(match => ({ ...node(), dataset: { [key]: match[1] ?? '' } })));
      return lists.get(selector);
    },
    bound: selector => lists.get(selector)
  };
}

test('the equipment tab offers the refuge upgrade and relic controls', () => {
  const document = fakeDocument();
  const calls = [];
  const state = { gold: 0, party: [{ id: 'p0', name: 'Ada' }] };
  const views = {
    esc: String,
    equipmentPicker: () => '',
    gearControls: unit => `<button data-gearup="${unit.id},weapon"></button><button data-open-relics></button>`,
    bindEquipmentExtra() {}, bindWisdom() {}, bindTalents() {},
    renderProgression: tab => calls.push(tab)
  };
  const domain = { upgradeGear: (unit, slot) => calls.push(`${unit.id}:${slot}`) };
  createManagePanel({
    document, views, domain, catalogs: {}, getState: () => state, save: () => calls.push('save'), close() {}
  }).render();
  assert.match(document.html(), /data-gearup="p0,weapon"/);
  document.bound('[data-gearup]')[0].onclick();
  assert.deepEqual(calls, ['p0:weapon', 'save']);
  document.querySelector('#relicTarget').onchange = () => {};
  document.bound('[data-open-relics]')[0].onclick();
  assert.equal(calls.at(-1), 'relics');
});
