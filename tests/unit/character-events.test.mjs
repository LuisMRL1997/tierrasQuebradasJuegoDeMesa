import test from 'node:test';
import assert from 'node:assert/strict';
import {createCharacterEvents} from '../../js/ui/character-events.mjs';

function fixture(overrides = {}) {
  const calls = [];
  const controls = new Map();
  const picker = {};
  const hero = {id: 'hero', weapon: 0};
  const apprentice = {id: 'draft', weapon: 0};

  let draft = [apprentice];
  let state = {party: [hero]};

  const document = {
    querySelectorAll: selector => controls.get(selector) || [],
    querySelector: selector => ({
      focus: options => calls.push(['focus', selector, options])
    })
  };

  const actions = {
    changeSkill: (...args) => {
      calls.push(['skill', ...args]);
      return true;
    },
    changeTalent: (...args) => {
      calls.push(['talent', ...args]);
      return true;
    },
    changeOffhand: (...args) => {
      calls.push(['offhand', ...args]);
    },
    changeEquipment: (...args) => {
      calls.push(['equipment', ...args]);
      return true;
    },
    ...overrides
  };

  const events = createCharacterEvents({
    picker,
    actions,
    getDocument: () => document,
    getDraft: () => draft,
    getState: () => state,
    setup: () => calls.push(['setup']),
    save: () => calls.push(['save']),
    camp: () => calls.push(['camp']),
    gearSlotInfo: () => ({cost: 1}),
    gearValue: p => p.weapon,
    weaponHands: () => 1
  });

  function control(name, value, extra = {}) {
    const element = {
      dataset: {[name]: value},
      getAttribute: () => value,
      ...extra
    };

    controls.set(`[data-${name}]`, [element]);

    return element;
  }

  return {
    calls,
    picker,
    hero,
    apprentice,
    events,
    control,
    setState: value => {state = value;},
    setDraft: value => {draft = value;}
  };
}

test('aprender en el creador actualiza la pantalla y restaura el foco', () => {
  const f = fixture();
  const button = f.control('wisdom', '0,skill,1');

  f.events.bindWisdom(true);
  button.onclick();

  assert.deepEqual(f.calls, [
    ['skill', f.apprentice, 'skill', '1', true],
    ['setup'],
    ['focus', '[data-wisdom="0,skill,1"]', {preventScroll: true}]
  ]);
});

test('aprender en el refugio guarda antes de actualizar', () => {
  const f = fixture();
  const button = f.control('wisdom', 'hero,skill,1');

  f.events.bindWisdom(false);
  button.onclick();

  assert.deepEqual(f.calls, [
    ['skill', f.hero, 'skill', '1', false],
    ['save'],
    ['camp']
  ]);
});

test('una habilidad sin personaje valido no actualiza la pantalla', () => {
  const f = fixture({changeSkill: () => false});
  const button = f.control('wisdom', 'missing,skill,1');

  f.events.bindWisdom(false);
  button.onclick();

  assert.deepEqual(f.calls, []);
});

test('elegir talento inicial no guarda la partida', () => {
  const f = fixture();
  const button = f.control('talent', '0,talent');

  f.events.bindTalents(true);
  button.onclick();

  assert.deepEqual(f.calls, [
    ['talent', f.apprentice, 'talent', true],
    ['setup'],
    ['focus', '[data-talent="0,talent"]', {preventScroll: true}]
  ]);
});

test('aprender talento en el refugio guarda y actualiza', () => {
  const f = fixture();
  const button = f.control('talent', 'hero,talent');

  f.events.bindTalents(false);
  button.onclick();

  assert.deepEqual(f.calls, [
    ['talent', f.hero, 'talent', false],
    ['save'],
    ['camp']
  ]);
});

test('rechazar talento en el refugio no guarda ni actualiza', () => {
  const f = fixture({changeTalent: () => false});
  const button = f.control('talent', 'hero,invalid');

  f.events.bindTalents(false);
  button.onclick();

  assert.deepEqual(f.calls, []);
});

test('cambiar equipo auxiliar durante la creacion no guarda', () => {
  const f = fixture();
  const select = f.control('offhand', '0', {value: 'shield'});

  f.events.bindEquipmentExtra(true);
  select.onchange();

  assert.deepEqual(f.calls, [
    ['offhand', f.apprentice, 'shield'],
    ['setup']
  ]);
});

test('cambiar equipo auxiliar en el refugio guarda y actualiza', () => {
  const f = fixture();
  const select = f.control('offhand', 'hero', {value: 'shield'});

  f.events.bindEquipmentExtra(false);
  select.onchange();

  assert.deepEqual(f.calls, [
    ['offhand', f.hero, 'shield'],
    ['save'],
    ['camp']
  ]);
});

test('el selector de equipo conserva apertura y cierre', () => {
  const f = fixture();
  const button = f.control('gear-open', 'd0,weapon');

  f.events.bindEquipmentExtra(true);
  button.onclick();

  assert.deepEqual(f.picker.d0, {
    slot: 'weapon',
    cost: 1,
    hands: 1
  });

  button.onclick();

  assert.deepEqual(f.picker.d0, {});
  assert.deepEqual(f.calls, [['setup'], ['setup']]);
});

test('los filtros conservan numero de manos y coste', () => {
  const f = fixture();

  f.picker.d0 = {slot: 'weapon', hands: 1, cost: 0};

  const hands = f.control('gear-hands', 'd0,2');
  const cost = f.control('gear-cost', 'd0,3');

  f.events.bindEquipmentExtra(true);

  hands.onclick();

  assert.equal(f.picker.d0.hands, 2);
  assert.equal(f.picker.d0.cost, 1);

  cost.onclick();

  assert.equal(f.picker.d0.cost, 3);
  assert.deepEqual(f.calls, [['setup'], ['setup']]);
});

test('elegir equipo valido cierra el selector y actualiza', () => {
  const f = fixture();

  f.picker.d0 = {slot: 'weapon'};
  const button = f.control('gear-pick', 'd0,weapon,1');

  f.events.bindEquipmentExtra(true);
  button.onclick();

  assert.deepEqual(f.picker.d0, {});
  assert.deepEqual(f.calls, [
    ['equipment', f.apprentice, 'weapon', '1', true],
    ['setup']
  ]);
});

test('elegir equipo invalido conserva el selector abierto', () => {
  const f = fixture({changeEquipment: () => false});

  f.picker.d0 = {slot: 'weapon'};
  const button = f.control('gear-pick', 'd0,weapon,invalid');

  f.events.bindEquipmentExtra(true);
  button.onclick();

  assert.deepEqual(f.picker.d0, {slot: 'weapon'});
  assert.deepEqual(f.calls, []);
});

test('los eventos consultan la partida vigente al ejecutarse', () => {
  const f = fixture();
  const button = f.control('wisdom', 'hero,skill,1');
  const replacement = {id: 'hero', level: 5};

  f.events.bindWisdom(false);
  f.setState({party: [replacement]});

  button.onclick();

  assert.equal(f.calls[0][1], replacement);
});

test('los eventos consultan el borrador vigente al ejecutarse', () => {
  const f = fixture();
  const button = f.control('talent', '0,talent');
  const replacement = {id: 'new-draft'};

  f.events.bindTalents(true);
  f.setDraft([replacement]);

  button.onclick();

  assert.equal(f.calls[0][1], replacement);
});
