import test from 'node:test';
import assert from 'node:assert/strict';
import { createAttributeViews } from '../../js/ui/attributes.mjs';

function fixture(overrides = {}) {
  const api = {
    ATTR: Array.from({length: 10}, (_, i) => `Atributo ${i}`),
    ADESC: Array.from({length: 10}, (_, i) => `Descripcion ${i}`),
    equipmentBonus: () => 0,
    traitAttribute: () => 0,
    partyAura: () => 0,
    synergy: () => 0,
    remaining: p => 5 - p.attrs.reduce((a, b) => a + b, 0),
    getStats: () => ({
      hp: 20, fv: 10, move: 3, actions: 2,
      saves: 1, dur: 4, dmg: 3, hpRegen: 0,
      general: 1, single: 2, area: 1,
      regen: 2, critEvery: 5, crit: 2, relicSlots: 1
    }),
    masteryHeal: () => 2,
    conjMastery: () => 2,
    evMastery: () => 3,
    acStarCount: () => 2,
    talRank: () => 0,
    devotionRest: () => 0,
    cjAdaptBonus: () => 0,
    ...overrides
  };

  const p = {
    cls: 'barbaro',
    attrs: Array(10).fill(0)
  };

  return {api, p, views: createAttributeViews(api)};
}

test('la etiqueta conserva los bonos y su orden historico', () => {
  const {p, views} = fixture({
    equipmentBonus: () => 2,
    traitAttribute: () => 1,
    partyAura: () => 3,
    synergy: () => 4
  });

  p.attrs[9] = 5;
  p.bookAttrs = {9: 2};

  const html = views.attrLabel(p, 9);

  assert.equal(html,
    '5' +
    ' <small class="gear-bonus">+2 equipo</small>' +
    ' <small class="gear-bonus">+2 libro</small>' +
    ' <small class="gear-bonus">+1 rasgo</small>' +
    ' <small class="gear-bonus">+4 Potencia f\u00edsica</small>' +
    ' <small class="gear-bonus">+3 Aura</small>'
  );
});

test('la asignacion representa la reserva y los controles disponibles', () => {
  const {p, views} = fixture();

  let html = views.allocationUI(p, 0);

  assert.match(html, /5 \/ 5 disponibles/);
  assert.equal((html.match(/class="alloc-row"/g) || []).length, 10);
  assert.match(html, /data-alloc="0,0,-1"[^>]*disabled/);
  assert.doesNotMatch(html, /data-alloc="0,0,1"[^>]*disabled/);

  p.attrs[0] = 5;
  html = views.allocationUI(p, 0);

  assert.match(html, /0 \/ 5 disponibles/);
  assert.equal((html.match(/class="filled"/g) || []).length, 5);
  assert.match(html, /data-alloc="0,0,1"[^>]*disabled/);
  assert.doesNotMatch(html, /data-alloc="0,0,-1"[^>]*disabled/);
});

test('las siete clases conservan sus descripciones de maestria', () => {
  const {p, views} = fixture();

  const cases = [
    ['barbaro', /Presencia/],
    ['encantador', /Sobremarcha/],
    ['aruspice', /sana 1 PS/],
    ['conjurador', /familiar/],
    ['evocador', /detonaciones de Resonancia/],
    ['arcanista', /daño directo/],
    ['mistico', /recuperas 1 FV/]
  ];

  for (const [cls, expected] of cases) {
    p.cls = cls;
    assert.match(views.masteryDesc(p), expected, cls);
  }
});

test('la vista previa conserva las estadisticas y extensiones de clase', () => {
  const {p, views} = fixture();

  assert.match(views.previewStats(p), /PS 20/);
  assert.match(views.previewStats(p), /FV 10/);
  assert.match(views.previewStats(p), /Alc. distancia 4/);

  const cases = [
    ['aruspice', /2 PS\/turno/],
    ['conjurador', /2 PS propios/],
    ['evocador', /3 daño de Resonancia/],
    ['arcanista', /2 daño directo/]
  ];

  for (const [cls, expected] of cases) {
    p.cls = cls;
    assert.match(views.previewStats(p), expected, cls);
  }
});

test('las vistas consultan las dependencias vigentes sin modificar al heroe', () => {
  const {api, p, views} = fixture();

  const before = structuredClone(p);

  api.equipmentBonus = () => 7;
  assert.match(views.attrLabel(p, 0), /\+7 equipo/);

  api.talRank = () => 1;
  api.devotionRest = () => 2;
  api.cjAdaptBonus = (p,i) => i === 6 ? 3 : 0;

  const html = views.previewStats(p);

  assert.match(html, /Devoci.n: \+2 FV/);
  assert.match(html, /Especializaciones: \+3 Atributo 6/);
  assert.deepEqual(p, before);
});
