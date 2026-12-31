import assert from 'node:assert/strict';
import test from 'node:test';
import { isGearKey, validUniqueGear } from '../../js/systems/unique-gear.mjs';
import { createManagePanel } from '../../js/ui/manage-panel.mjs';

const HOSTILE = 'accessory:"><img src=x onerror=alert(1)>';

test('solo se admiten claves de equipo único conocidas', () => {
  assert.ok(isGearKey('accessory:crocodileGloves'));
  for (const bad of [HOSTILE, 'weapon:0', 'armor:1', 'accessory:constructor']) assert.equal(validUniqueGear({ uniqueGear: [bad] }), false, bad);
  assert.equal(validUniqueGear({ uniqueGear: 'accessory:crocodileGloves' }), false);
});

test('el panel escapa las claves de las piezas al pintarlas', () => {
  const nodes = new Map();
  const node = selector => nodes.get(selector) ?? nodes.set(selector, { innerHTML: '' }).get(selector);
  const esc = value => String(value).replace(/[<>"]/g, '_');
  const views = { esc, equipmentPicker: () => '', gearControls: () => '', bindEquipmentExtra() {}, bindWisdom() {}, bindTalents() {} };
  const state = { gold: 0, party: [{ id: 'p0', name: 'Ada', uniqueGear: ['weapon:"><img>'] }] };
  createManagePanel({ document: { querySelector: node, querySelectorAll: () => [] }, views, domain: {}, catalogs: {},
    getState: () => state, save() {}, close() {} }).render();
  assert.doesNotMatch(node('#campbody').innerHTML, /<img/);
});
