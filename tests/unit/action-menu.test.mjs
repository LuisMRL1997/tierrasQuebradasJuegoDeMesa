import test from 'node:test';
import assert from 'node:assert/strict';
import { favoriteSkills, keyIntent, menuEntries, paginate, quickSkills } from '../../js/ui/action-menu-model.mjs';
import { ActionMenu } from '../../js/ui/action-menu.mjs';
import { changeCombatPreference, confirmsActions, recordSkillUse, validCombatPreferences } from '../../js/systems/combat-preferences.mjs';

const definitions = {
  charge: ['Carga', 'enemy'], stars: ['Estrellas', 'area'], heal: ['Curar', 'ally'], cry: ['Grito', 'self'],
  jet: ['Salto', 'empty'], throwStone: ['Piedra', 'enemy', 3, 0, 'Daño'], throwKnife: ['Cuchillo', 'enemy', 4, 0, 'Daño']
};
const button = (skillKey, disabled = false) => ({ idx: 0, skillKey, title: definitions[skillKey]?.[0] || skillKey, meta: '', disabled });
const catalog = (actor = { actions: 1 }, keys = ['charge', 'heal', 'stars', 'cry', 'jet']) => ({
  actor,
  buttons: ['move', 'hit', 'rest', 'repair', ...keys].map(key => button(key, key === 'repair')),
  skillDef: key => definitions[key],
  items: { bread: { name: 'Pan' }, water: { name: 'Agua' }, potion: { name: 'Poción' }, incense: { name: 'Incienso' }, gel: { name: 'Gel' } },
  conjured: { conjbread: { name: 'Pan conjurado' } },
  itemAllowed: (p, key) => p.inventory?.[key] > 0,
  itemEffect: () => '+4 PS'
});
const titles = entries => entries.map(entry => entry.title);
const keys = entries => entries.map(entry => entry.key ?? entry.path);

test('la barra principal tiene cuatro acciones y explica las que no están disponibles', () => {
  const root = menuEntries('', catalog());
  assert.deepEqual(titles(root), ['Habilidades', 'Consumibles', 'Descansar', 'Reparar armadura']);
  assert.equal(root[3].disabled, true);
  assert.equal(root[3].reason, 'Armadura intacta');
  assert.equal(menuEntries('', catalog({ actions: 0 }))[3].reason, 'Sin acciones');
});

test('toda habilidad aprendida queda en ofensivas u otras según su objetivo', () => {
  assert.deepEqual(keys(menuEntries('skills/offensive', catalog())), ['charge', 'stars']);
  assert.deepEqual(keys(menuEntries('skills/other', catalog())), ['heal', 'cry', 'jet']);
});

test('favoritas: las marcadas mandan; sin ellas, las más usadas y luego el orden aprendido', () => {
  const skills = ['charge', 'heal', 'stars'].map(key => ({ key }));
  assert.deepEqual(keys(favoriteSkills(skills)), ['charge', 'heal', 'stars']);
  assert.deepEqual(keys(favoriteSkills(skills, { uses: { stars: 3, heal: 1 } })), ['stars', 'heal', 'charge']);
  assert.deepEqual(keys(favoriteSkills(skills, { favorites: ['heal', 'perdida'], uses: { stars: 3 } })), ['heal']);
});

test('las acciones disponibles ocupan primero el acceso rápido, incluso con favoritas bloqueadas', () => {
  const model = catalog({ actions: 1, combatPrefs: { favorites: ['heal', 'charge'], uses: { stars: 3 } } });
  Object.assign(model.buttons.find(entry => entry.skillKey === 'heal'), {
    disabled: true, cost: '1 FV', reason: 'FV insuficiente'
  });
  assert.deepEqual(keys(quickSkills(model)), ['charge', 'stars', 'cry']);
  const favorite = menuEntries('skills/favorites', model)[0];
  assert.deepEqual([favorite.key, favorite.cost, favorite.reason, favorite.disabled], ['heal', '1 FV', 'FV insuficiente', true]);
  assert.deepEqual(quickSkills(catalog({ actions: 1 }, [])), []);
});

test('el acceso rápido completa espacios libres por frecuencia de uso sin duplicar favoritas', () => {
  const model = catalog({ actions: 1, combatPrefs: { favorites: ['heal', 'charge'], uses: { cry: 8, heal: 2 } } });
  assert.deepEqual(keys(quickSkills(model)), ['heal', 'charge', 'cry']);
  assert.deepEqual(model.actor.combatPrefs, { favorites: ['heal', 'charge'], uses: { cry: 8, heal: 2 } });
});

test('cuando no hay habilidades disponibles, conserva el orden preferido y los motivos', () => {
  const model = catalog({ actions: 0, combatPrefs: { favorites: ['heal', 'charge'], uses: { stars: 4 } } });
  for (const entry of model.buttons) entry.disabled = true;
  const quick = quickSkills(model);
  assert.deepEqual(keys(quick), ['heal', 'charge', 'stars']);
  assert.ok(quick.every(entry => entry.disabled && entry.reason === 'Sin acciones disponibles'));
});

test('sin favoritas válidas, mantiene la prioridad por disponibilidad y usos', () => {
  const model = catalog({ actions: 1, combatPrefs: { favorites: ['inexistente'], uses: { stars: 4, heal: 2 } } });
  model.buttons.find(entry => entry.skillKey === 'stars').disabled = true;
  assert.deepEqual(keys(quickSkills(model)), ['heal', 'charge', 'cry']);
});

test('consumibles separados y arrojadizas con la siguiente munición según la prioridad', () => {
  const actor = { actions: 1, inventory: { bread: 2, knife: 3, potion: 1 }, combatPrefs: { ammo: ['throwStone'] } };
  assert.deepEqual(titles(menuEntries('items/food', catalog(actor))), ['Pan ×2', 'Agua ×0']);
  assert.equal(menuEntries('items/food', catalog(actor))[1].reason, 'No te quedan');
  assert.deepEqual(titles(menuEntries('items/potions', catalog(actor))), ['Poción ×1', 'Incienso ×0']);
  const ammo = menuEntries('items/throwables', catalog(actor));
  assert.deepEqual(titles(ammo), ['Piedra ×∞', 'Cuchillo ×3']);
  assert.deepEqual(ammo.map(entry => entry.next), [true, false]);
});

test('como mucho cuatro opciones por página, sin salirse de los extremos', () => {
  const list = Array.from({ length: 9 }, (_, index) => index);
  assert.deepEqual(paginate(list, 0).visible, [0, 1, 2, 3]);
  assert.deepEqual(paginate(list, 9), { page: 2, pages: 3, visible: [8] });
  assert.equal(paginate(list, -1).page, 0);
  assert.equal(paginate([], 0).pages, 1);
});

test('los atajos ignoran repeticiones, modificadores y campos de texto', () => {
  const press = (key, more) => keyIntent({ key, target: { tagName: 'BUTTON' }, ...more });
  assert.deepEqual(press('3'), { type: 'option', slot: 2 });
  assert.deepEqual(press('A'), { type: 'page', delta: -1 });
  assert.deepEqual(press('ArrowRight'), { type: 'page', delta: 1 });
  assert.deepEqual(press('Escape'), { type: 'cancel' });
  assert.equal(press('1', { repeat: true }), null);
  assert.equal(press('1', { ctrlKey: true }), null);
  assert.equal(press('5'), null);
  assert.equal(keyIntent({ key: 'a', target: { tagName: 'INPUT', type: 'text' } }), null);
  assert.deepEqual(keyIntent({ key: '1', target: { tagName: 'INPUT', type: 'checkbox' } }), { type: 'option', slot: 0 });
});

test('secuencias de teclas, favorita con F y cancelación sin ejecutar nada', () => {
  let listener;
  const document = { addEventListener: (_, handler) => { listener = handler; }, querySelector: () => null, activeElement: null };
  const host = { isConnected: true, offsetParent: {}, innerHTML: '', querySelectorAll: () => [], querySelector: () => null };
  const menu = new ActionMenu(document);
  const done = [];
  menu.mount(host, {
    catalog: catalog(), confirm: true, selected: '', pending: () => false,
    run: entry => done.push(entry.key), cancel: () => done.push('cancel'), preference: change => done.push(change)
  });
  const press = (...list) => list.forEach(key => listener({ key, target: {}, preventDefault() {}, stopPropagation() {} }));
  press('1', '2', '1');
  assert.deepEqual(done.splice(0), ['charge']);
  press('1', '3', '2');
  assert.deepEqual(done.splice(0), ['cry']);
  press('3');
  assert.deepEqual(done.splice(0), ['rest']);
  press('4');
  assert.deepEqual(done, [], 'reparar no disponible');
  press('1', '1');
  menu.data.catalog.buttons.find(item => item.skillKey === 'charge').active = true;
  press('f');
  assert.deepEqual(done.splice(0), [{ op: 'favorite', value: 'charge' }]);
  press('d');
  assert.match(host.innerHTML, /2 \/ 2/);
  press('Escape');
  assert.equal(menu.path, '');
  assert.deepEqual(done, []);
});

test('el menú de un compañero se consulta sin cambiar favoritas ni prioridad', () => {
  let listener;
  const document = { addEventListener: (_, handler) => { listener = handler; }, querySelector: () => null, activeElement: null };
  const host = { isConnected: true, offsetParent: {}, innerHTML: '', querySelectorAll: () => [], querySelector: () => null };
  const menu = new ActionMenu(document);
  const done = [];
  const actor = { actions: 1, inventory: { knife: 2 }, combatPrefs: { ammo: ['throwKnife'] } };
  menu.mount(host, {
    catalog: catalog(actor), editable: false, confirm: true, selected: '', pending: () => false,
    run: entry => done.push(entry.key), cancel() {}, preference: change => done.push(change)
  });
  const press = (...list) => list.forEach(key => listener({ key, target: {}, preventDefault() {}, stopPropagation() {} }));
  press('2', '3');
  assert.match(host.innerHTML, /Cuchillo/);
  assert.doesNotMatch(host.innerHTML, /data-menu-star|data-menu-move/);
  menu.favorite(0);
  assert.deepEqual(done, []);
});

test('preferencias: alternar, priorizar, contar usos y validar lo guardado', () => {
  const p = {};
  assert.equal(confirmsActions(p), true);
  changeCombatPreference(p, { op: 'confirm', value: false });
  assert.equal(confirmsActions(p), false);
  for (const value of ['throwStone', 'throwKnife']) changeCombatPreference(p, { op: 'ammoFavorite', value });
  changeCombatPreference(p, { op: 'ammoUp', value: 'throwKnife' });
  assert.deepEqual(p.combatPrefs.ammo, ['throwKnife', 'throwStone']);
  changeCombatPreference(p, { op: 'favorite', value: 'charge' });
  changeCombatPreference(p, { op: 'favorite', value: 'charge' });
  assert.deepEqual(p.combatPrefs.favorites, []);
  recordSkillUse(p, 'charge');
  assert.equal(p.combatPrefs.uses.charge, 1);
  assert.equal(changeCombatPreference(p, { op: 'otra', value: 1 }), false);
  assert.equal(validCombatPreferences(p.combatPrefs), true);
  assert.equal(validCombatPreferences({ uses: { charge: -1 } }), false);
  assert.equal(validCombatPreferences({ extra: true }), false);
});
