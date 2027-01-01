import { visibleArmor } from '../../js/data/armor.mjs';
import { visibleWeapon } from '../../js/data/weapons.mjs';
import { visibleOffhand } from '../../js/data/offhands.mjs';
﻿import test from 'node:test';
import assert from 'node:assert/strict';
import { createEquipmentViews } from '../../js/ui/equipment.mjs';
import { WEAP, WREQ, WEAPON_ATTRS, ARM, OFFHAND } from '../../js/data/catalogs.mjs';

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


test('el creador muestra solo escalones existentes hasta 5 F; la campaña conserva el catálogo completo', () => {
  const {p, picker, views} = fixture({WEAP, WREQ, WEAPON_ATTRS, ARM, OFFHAND});
  const cases = [
    ['weapon', 1, [0, 1, 3, 5]],
    ['weapon', 2, [1, 3, 5]],
    ['armor', 1, [0, 1, 3, 5]],
    ['offhand', 1, [1, 3, 5]]
  ];
  const costButtons = html => [...html.matchAll(/data-gear-cost="[^,]+,(\d+)"/g)].map(m => +m[1]);
  for (const [slot, hands, expected] of cases) {
    picker.s0 = {slot, hands, cost: 50};
    const html = views.equipmentPicker(p, 0, true);
    assert.deepEqual(costButtons(html), expected, slot + ' ' + hands);
    const picks = [...html.matchAll(/data-gear-pick="s0,[^,]+,([^"]+)"/g)].map(m => m[1]);
    assert.ok(picks.length > 0);
    for (const id of picks) {
      const cost = slot === 'weapon' ? WREQ[id] : slot === 'armor' ? ARM[id].req : OFFHAND[id].req;
      assert.ok(cost <= 5);
    }
    picker.chero = {slot, hands, cost: 50};
    const camp = views.equipmentPicker(p, 'hero', false);
    assert.ok(costButtons(camp).includes(50));
    assert.match(camp, /data-gear-pick="chero,/);
  }
});

test('la mano libre es una acción directa, también cuando se consulta equipo auxiliar de 5 F', () => {
  const {p, picker, views} = fixture({WEAP, WREQ, WEAPON_ATTRS, ARM, OFFHAND});
  p.offhand = 'wardShield';
  for (const cost of [0, 1, 3, 5]) {
    picker.s0 = {slot: 'offhand', cost};
    const html = views.equipmentPicker(p, 0, true);
    assert.match(html, /data-gear-pick="s0,offhand,none"[^>]*>Dejar mano libre/);
    assert.doesNotMatch(html, /data-gear-cost="s0,0"/);
    assert.match(html, /data-gear-pick="s0,offhand,wardShield/);
  }
  const legacy = views.equipmentExtra(p, 0, true);
  for (const [id, item] of Object.entries(OFFHAND)) {
    assert.equal(legacy.includes('value="' + id + '"'), visibleOffhand(id) && item.req <= 5, id);
  }
});


test('cada grado inicial conserva todos los modelos de su categoría sin inventar variantes', () => {
  const {p,picker,views}=fixture({WEAP,WREQ,WEAPON_ATTRS,ARM,OFFHAND});
  for (const [slot,hands] of [['weapon',1],['weapon',2],['armor',1],['offhand',1]]) {
    for (const cost of [0,1,3,5]) {
      if(cost===0&&(slot==='offhand'||slot==='weapon'&&hands===2))continue;
      picker.s0={slot,hands,cost};
      const html=views.equipmentPicker(p,0,true);
      const actual=[...html.matchAll(/data-gear-pick="s0,[^,]+,([^"]+)"/g)].map(m=>m[1]).filter(id=>id!=='none');
      const expected=slot==='weapon'?WEAP.flatMap((w,i)=>visibleWeapon(i)&&w[3]===hands&&WREQ[i]===cost?[String(i)]:[])
        :slot==='armor'?ARM.flatMap((a,i)=>visibleArmor(i)&&a.req===cost?[String(i)]:[])
        :Object.keys(OFFHAND).filter(k=>visibleOffhand(k)&&OFFHAND[k].req===cost);
      assert.deepEqual(actual,expected);
    }
  }
});

test('el creador conserva las restricciones de armas de la clase',()=>{
  const {p,picker,views}=fixture({WEAP,WREQ,WEAPON_ATTRS,ARM,OFFHAND,
    weaponClassOK:(p,i)=>WEAP[i][2]===1||WEAP[i][0].startsWith('Pistola')});
  p.cls='encantador';
  picker.s0={slot:'weapon',hands:2,cost:1};
  const html=views.equipmentPicker(p,0,true);
  assert.match(html,/Hacha de guerra/);
  assert.match(html,/Lanza/);
  assert.doesNotMatch(html,/Bastón canalizador|Arco moderno/);
});

test('el creador muestra la varita y su Maestría una sola vez; la gestión ofrece grados avanzados', () => {
  const {p,picker,views}=fixture({WEAP,WREQ,WEAPON_ATTRS,ARM,OFFHAND,ATTR:['Fuerza','Agilidad','Intelecto','Astucia','Aguante','Espíritu','Versatilidad','Suerte','Maestría','Pericia']});
  for(const cost of [0,1,3,5]){
    picker.s0={slot:'weapon',hands:1,cost};
    const html=views.equipmentPicker(p,0,true);
    const i=WEAP.findIndex((w,i)=>w[0].startsWith('Varita mágica')&&WREQ[i]===cost);
    const button=html.match(new RegExp('data-gear-pick="s0,weapon,'+i+'"[^>]*>.*?</button>'))?.[0];
    assert.ok(button);
    assert.equal((button.match(/\+1 Maestría/g)||[]).length,1);
  }
  picker.chero={slot:'weapon',hands:1,cost:50};
  assert.match(views.equipmentPicker(p,'hero',false),/Varita mágica Mk XXI.*?\+5 Maestría/);
});
