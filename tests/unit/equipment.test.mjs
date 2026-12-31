import test from 'node:test';
import assert from 'node:assert/strict';
import { createEquipmentViews } from '../../js/ui/equipment.mjs';

function fixture(overrides = {}) {
  const picker = {};
  const state = {stock: {armor: [0]}};

  const api = {
    ATTR: ['Fuerza', 'Agilidad', 'Intelecto', 'Astucia'],
    WEAP: [
      ['Espada', 4, 1, 1, 'Arma ligera'],
      ['Mandoble', 6, 1, 2, 'Arma pesada'],
      ['Arco', 4, 0, 2, 'Arma a distancia']
    ],
    ARM: [
      {name: 'Tunica', req: 0, armor: 0, dur: 2},
      {name: 'Coraza', req: 2, armor: 2, dur: 5}
    ],
    OFFHAND: {
      none: {name: 'Ninguna', req: 0, desc: 'Mano libre'},
      shield: {name: 'Escudo', req: 1, desc: 'Proteccion'}
    },
    WREQ: [0, 2, 1],
    WEAPON_ATTRS: [{1: 2}, {}, {}],
    getPickerState: () => picker,
    getState: () => state,
    strengthUsed: () => 1,
    strengthTotal: () => 3,
    strengthFree: () => 2,
    gearValue: (p, k) => k === 'weapon'
      ? p.weapon
      : k === 'armor'
        ? p.gear.armor
        : p.offhand,
    pieceCost55: (p, k, v) => k === 'weapon'
      ? api.WREQ[v]
      : k === 'armor'
        ? api.ARM[v].req
        : api.OFFHAND[v].req,
    weaponPower: (p, k) => k === 'strike' ? 4 : 2,
    scaleArm: (n, close) => close ? n : Math.floor(n / 2),
    esc: s => String(s),
    weaponClassOK: () => true,
    gearLegal: (p, k, v, creation) =>
      k !== 'armor' || creation || state.stock.armor.includes(+v),
    getStats: () => ({dmg: 5, armor: 2, dur: 5}),
    offhandItem: p => api.OFFHAND[p.offhand],
    canOffhand: () => true,
    equippedRelicDefs: () => [],
    equipCap: () => 2,
    equipLv: () => 0,
    canUpgrade: () => false,
    gearPrice: () => 10,
    relicCap: () => 2,
    ...overrides
  };

  const p = {
    id: 'hero',
    weapon: 0,
    offhand: 'none',
    gear: {armor: 0, relics: []}
  };

  return {
    api, p, picker, state,
    views: createEquipmentViews(api)
  };
}

test('las descripciones conservan los atributos visibles', () => {
  const {views} = fixture();

  assert.equal(
    views.equipmentText({0: 3, 1: 2, 2: 4, 3: 1}),
    '+2 Agilidad \u00b7 +1 Astucia'
  );

  assert.equal(views.equipmentText({1: -1}), '');
  assert.equal(views.equipmentText(undefined), '');
});

test('la reserva de fuerza conserva los costes y avisos heredados', () => {
  const {p, views} = fixture();

  let html = views.strengthBadge(p);

  assert.match(html, /Fuerza de equipo: 1 \/ 3/);
  assert.match(html, /2 libre/);
  assert.doesNotMatch(html, /partida anterior/);

  p.legacy55 = {weapon: 0};

  html = views.strengthBadge(p);

  assert.match(html, /partida anterior/);
});

test('las piezas conservan sus costes y caracteristicas', () => {
  const {p, views} = fixture();

  const weapon = views.gearSlotInfo(p, 'weapon', 0);
  const armor = views.gearSlotInfo(p, 'armor', 1);
  const offhand = views.gearSlotInfo(p, 'offhand', 'shield');

  assert.equal(weapon.name, 'Espada');
  assert.equal(weapon.cost, 0);
  assert.match(weapon.extra, /\+2 Agilidad/);

  assert.equal(armor.name, 'Coraza');
  assert.equal(armor.cost, 2);
  assert.match(armor.detail, /Durabilidad 5/);

  assert.equal(offhand.name, 'Escudo');
  assert.equal(offhand.cost, 1);

  assert.match(views.armText(p), /\+4 cuerpo a cuerpo/);
  assert.match(views.armText(p), /\+2 a distancia/);
});

test('el selector conserva las tres ranuras y las estadisticas', () => {
  const {p, views} = fixture();

  const html = views.equipmentPicker(p, 0, true);

  assert.match(html, /data-gear-open="s0,armor"/);
  assert.match(html, /data-gear-open="s0,weapon"/);
  assert.match(html, /data-gear-open="s0,offhand"/);
  assert.match(html, /Da.o b.sico 5/);
  assert.match(html, /P\/D 2\/5/);
});

test('las armas de dos manos bloquean la ranura auxiliar', () => {
  const {p, views} = fixture();

  p.weapon = 1;

  const html = views.equipmentPicker(p, 0, true);

  assert.match(html, /data-gear-open="s0,offhand"[^>]*disabled/);
  assert.match(html, /Ocupada por arma de dos manos/);

  assert.match(
    views.equipmentExtra(p, 0, true),
    /data-offhand="0"[^>]*disabled/
  );
});

test('los filtros conservan la fuerza y el numero de manos', () => {
  const {p, picker, views} = fixture();

  picker.s0 = {slot: 'weapon', hands: 2, cost: 2};

  const html = views.equipmentPicker(p, 0, true);

  assert.match(html, /data-gear-hands="s0,2"/);
  assert.match(html, /data-gear-cost="s0,2"/);
  assert.match(html, /data-gear-pick="s0,weapon,1"/);
  assert.doesNotMatch(html, /data-gear-pick="s0,weapon,0"/);
});

test('el refugio consulta el inventario vigente y la creacion no lo exige', () => {
  const {p, picker, state, views} = fixture();

  picker.chero = {slot: 'armor', cost: 2};
  picker.s0 = {slot: 'armor', cost: 2};

  let html = views.equipmentPicker(p, 'hero', false);

  assert.match(html, /Disponible en el mercader/);
  assert.match(html, /data-gear-pick="chero,armor,1"[^>]*disabled/);

  const creation = views.equipmentPicker(p, 0, true);

  assert.doesNotMatch(creation, /Disponible en el mercader/);
  assert.doesNotMatch(creation, /data-gear-pick="s0,armor,1"[^>]*disabled/);

  state.stock.armor.push(1);

  html = views.equipmentPicker(p, 'hero', false);

  assert.doesNotMatch(html, /Disponible en el mercader/);
  assert.doesNotMatch(html, /data-gear-pick="chero,armor,1"[^>]*disabled/);
});

test('las vistas conservan los controles de reliquias sin modificar al heroe', () => {
  const {p, views} = fixture();

  const before = structuredClone(p);

  views.equipmentPicker(p, 0, true);
  views.equipmentExtra(p, 0, true);

  const controls = views.gearControls(p);

  assert.match(controls, /Reliquias \(0\/2\)/);
  assert.match(controls, /Ninguna equipada/);
  assert.match(controls, /data-open-relics/);

  assert.deepEqual(p, before);
});

test('la armadura única solo se ofrece a quien la posee', () => {
  const {api, p, picker, views} = fixture();
  api.ARM.push({name: 'Pechera única', armor: 4, dur: 3, req: 0, unique: true});
  const id = api.ARM.length - 1;
  const option = new RegExp(`data-gear-pick="chero,armor,${id}"`);
  picker.chero = {slot: 'armor', cost: 0};

  assert.doesNotMatch(views.equipmentPicker(p, 'hero', false), option);

  p.uniqueGear = [`armor:${id}`];
  const html = views.equipmentPicker(p, 'hero', false);

  assert.match(html, option);
  assert.doesNotMatch(html.split(`armor,${id}"`)[1].split('</button>')[0], /Disponible en el mercader/);
});
