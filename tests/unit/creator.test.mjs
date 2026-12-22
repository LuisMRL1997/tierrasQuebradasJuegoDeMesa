import test from 'node:test';
import assert from 'node:assert/strict';
import { C } from '../../js/data/class-catalog.mjs';
import {
  renderAttributesStep,
  renderIdentityStep,
  renderReviewStep,
  renderRoster,
  renderSidebar
} from '../../js/ui/creator-steps.mjs';
import {
  buildBaselineHero,
  computeStatDeltas,
  filterSkillItems,
  filterTalentItems,
  formatDeltaValue,
  generateHeroName,
  movePartyMember,
  paginateList,
  removePartyMember,
  stepOrderForClass
} from '../../js/ui/creator-cards.mjs';

test('calcula los deltas base +incremento y base -decremento sin alterar los datos originales', () => {
  const base = { hp: 5, fv: 1, dmg: 3, move: 1, actions: 2, armor: 1, dur: 3, relicSlots: 1 };
  const current = { hp: 9, fv: 2, dmg: 4, move: 2, actions: 1, armor: 3, dur: 3, relicSlots: 2 };
  const deltas = computeStatDeltas(base, current);
  const byKey = Object.fromEntries(deltas.map(d => [d.key, d]));

  assert.equal(byKey.hp.delta, 4);
  assert.equal(formatDeltaValue(byKey.hp.base, byKey.hp.delta), '5 +4');
  assert.equal(byKey.actions.delta, -1);
  assert.equal(formatDeltaValue(byKey.actions.base, byKey.actions.delta), '2 −1');
  assert.equal(byKey.dur.delta, 0);
  assert.equal(formatDeltaValue(byKey.dur.base, byKey.dur.delta), '3');
});

test('construye una ficha base limpia para comparar el impacto sin mutar al héroe', () => {
  const hero = {
    name: 'Ada',
    cls: 'barbaro',
    level: 1,
    attrs: [3, 2, 0, 0, 0, 0, 0, 0, 0, 0],
    weapon: 4,
    offhand: 'buckler',
    learned: { strike: 1 },
    talents: ['tough'],
    gear: { armor: 3, relics: ['r1'] }
  };
  const base = buildBaselineHero(hero);

  assert.deepEqual(base.attrs, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.equal(base.weapon, 0);
  assert.equal(base.offhand, 'none');
  assert.equal(base.gear.armor, 1);
  assert.deepEqual(base.talents, []);
  assert.equal(hero.attrs[0], 3);
  assert.equal(hero.gear.armor, 3);
});

test('respeta el orden de pasos de Zahorí (talento antes que habilidades)', () => {
  assert.deepEqual(stepOrderForClass('barbaro'), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(stepOrderForClass('conjurador'), [0, 1, 3, 2, 4, 5]);
});

test('filtra y pagina cartas de habilidades y talentos dentro de los límites', () => {
  const skills = [
    { name: 'A', tag: 'Virtud', learned: true, canLearn: true },
    { name: 'B', tag: 'Pecado', learned: false, canLearn: true },
    { name: 'C', tag: 'Definitiva', learned: false, canLearn: false }
  ];
  assert.equal(filterSkillItems(skills, 'learned').length, 1);
  assert.equal(filterSkillItems(skills, 'sin')[0].name, 'B');
  assert.equal(filterSkillItems(skills, 'ult')[0].name, 'C');

  const talents = [
    { name: 'T1', learned: true, canChoose: true },
    { name: 'T2', learned: false, canChoose: true }
  ];
  assert.equal(filterTalentItems(talents, 'learned').length, 1);
  assert.equal(filterTalentItems(talents, 'available')[0].name, 'T2');

  const page = paginateList(skills, 99, 2);
  assert.equal(page.page, 1);
  assert.equal(page.totalPages, 2);
  assert.equal(page.items.length, 1);
});

test('genera nombres de Cazal de forma determinista con azar inyectado', () => {
  const first = generateHeroName('arcanista', () => 0);
  const last = generateHeroName('arcanista', () => 0.99);
  assert.ok(first.length > 0);
  assert.notEqual(first, last);
});

test('cada tarjeta de clase y atributo expone un botón ? independiente con su información', () => {
  const esc = s => String(s ?? '');
  const idHtml = renderIdentityStep({
    hero: { name: 'Ada', cls: 'barbaro', portrait: 1 },
    classes: {
      barbaro: { name: 'Bárbaro', energy: 'Aura', color: '#c48341', role: 'Combate cuerpo a cuerpo.' },
      arcanista: { name: 'Arcanista', energy: 'Energía Arcana', color: '#5b8cc4', role: 'Control y daño arcano.' }
    },
    portraits: { barbaro: ['a.png'], arcanista: ['b.png'] },
    escape: esc
  });
  assert.equal((idHtml.match(/class="card-help-btn"/g) || []).length, 2);
  assert.match(idHtml, /data-card-info-title="Arcanista"/);
  assert.match(idHtml, /data-card-info-body="Control y daño arcano\."/);

  const attrHtml = renderAttributesStep({
    hero: { attrs: [2, 0] },
    heroIndex: 0,
    attrData: {
      remaining: 3,
      rows: [
        { index: 0, name: 'Fuerza', valueHtml: '2', desc: 'Aumenta el daño físico.', minusAttr: '0,0,-1', plusAttr: '0,0,1', minusDisabled: false, plusDisabled: false },
        { index: 1, name: 'Agilidad', valueHtml: '0', desc: 'Mejora la iniciativa.', minusAttr: '0,1,-1', plusAttr: '0,1,1', minusDisabled: true, plusDisabled: false }
      ]
    },
    escape: esc
  });
  assert.equal((attrHtml.match(/class="card-help-btn"/g) || []).length, 2);
  assert.match(attrHtml, /data-card-info-title="Fuerza"/);
  assert.match(attrHtml, /data-card-info-body="Aumenta el daño físico\."/);
});

test('la identidad separa el nombre de clase de su fuente de poder y muestra el códice seleccionado', () => {
  const hero = { name: 'Ada', cls: 'encantador', portrait: 1, attrs: [] };
  const options = { classes: C, portraits: {}, escape: String };
  const html = renderIdentityStep({ hero, ...options });
  const card = html.match(/data-pick-class="encantador"[\s\S]*?<\/button>/)[0];
  assert.match(card, /<strong>Encantador<\/strong>/);
  assert.doesNotMatch(card, /Aura/);
  assert.match(html, /Códice de clase: Encantador/);
  assert.match(html, /Aura externa/);
  const codex = html.match(/<section class="creator-section class-codex"[\s\S]*?<\/section>/)[0];
  assert.match(codex, /Canalizan el Aura hacia objetos inanimados/);
  assert.doesNotMatch(codex, /Faceta oscura|<dt>Riesgo<\/dt>/);
  const theurge = renderIdentityStep({ hero: { ...hero, cls: 'aruspice' }, ...options });
  assert.match(theurge, /<dt>Faceta oscura<\/dt><dd>Su faceta oscura, el Pecado/);
  assert.match(theurge, /<dt>Riesgo<\/dt><dd>El abuso de la Radiancia provoca un intenso calor corporal\./);

  const review = renderReviewStep({
    ...options, party: [hero], heroIndex: 0, title: 'Prueba', attrData: { rows: [], remaining: 0 },
    skillData: { cards: [] }, talentData: { cards: [] }, gearData: { slots: [] }, problems: []
  });
  assert.match(review, /Ada \(Encantador\)/);
  assert.doesNotMatch(review, /· Aura/);
});

test('reordena y elimina integrantes de la expedición preservando el héroe activo', () => {
  const party = [{ name: 'A' }, { name: 'B' }, { name: 'C' }];

  const moved = movePartyMember(party, 2, -1, 2);
  assert.equal(moved.changed, true);
  assert.equal(moved.activeIndex, 1);
  assert.deepEqual(party.map(p => p.name), ['A', 'C', 'B']);

  const outOfBounds = movePartyMember(party, 0, -1, 1);
  assert.equal(outOfBounds.changed, false);
  assert.equal(outOfBounds.activeIndex, 1);

  const removedBefore = removePartyMember(party, 0, 1);
  assert.equal(removedBefore.changed, true);
  assert.equal(removedBefore.activeIndex, 0);
  assert.deepEqual(party.map(p => p.name), ['C', 'B']);

  const removedLast = removePartyMember(party, 1, 1);
  assert.equal(removedLast.changed, true);
  assert.equal(removedLast.activeIndex, 0);
  assert.deepEqual(party.map(p => p.name), ['C']);

  const blocked = removePartyMember(party, 0, 0);
  assert.equal(blocked.changed, false);
  assert.equal(party.length, 1);
});

test('la banda de expedición conserva cuatro ranuras y permite gestionar a sus integrantes', () => {
  const esc = s => String(s ?? '');
  const html = renderRoster({
    party: [
      { name: 'Ada', cls: 'barbaro', portrait: 1, attrs: [0, 0, 0, 0] },
      { name: 'Bram', cls: 'barbaro', portrait: 2, attrs: [0, 0, 0, 0] }
    ],
    heroIndex: 0,
    classes: { barbaro: { name: 'Bárbaro', color: '#c48341' } },
    portraits: { barbaro: ['a.png', 'b.png'] },
    missingByHero: [[], []],
    escape: esc
  });
  assert.equal((html.match(/data-remove-hero=/g) || []).length, 2);
  assert.equal((html.match(/data-move-hero=/g) || []).length, 4);
  assert.equal((html.match(/data-add-hero/g) || []).length, 1);
  assert.equal((html.match(/roster-slot--empty/g) || []).length, 1);
});

test('la ficha refleja las tres ranuras de equipo y todos los atributos en secciones estables', () => {
  const party = [{ name: 'Ada', cls: 'barbaro', portrait: 1, attrs: [5, 0, 0, 0, 0, 0] }];
  const view = {
    party, heroIndex: 0, classes: C, portraits: {}, deltas: [],
    attrData: { rows: Array.from({ length: 6 }, (_, index) => ({ name: `Atributo ${index + 1}`, index })) },
    skillCount: 0, chosenTalent: '', sidebarOpen: true, escape: value => String(value).replace(/</g, '&lt;')
  };
  const gearData = { slots: [
    { slotKey: 'armor', label: 'Armadura', name: 'Cuero', costText: '1 F' },
    { slotKey: 'weapon', label: 'Arma principal', name: 'Espada', costText: '1 F' },
    { slotKey: 'offhand', label: 'Mano secundaria', name: 'Sin equipo', costText: '0 F' }
  ] };
  const before = renderSidebar({ ...view, gearData });
  const equipped = { slots: gearData.slots.map((slot, index) => index === 2 ? { ...slot, name: '<Broquel>', costText: '1 F' } : slot) };
  const after = renderSidebar({ ...view, gearData: equipped });
  for (const html of [before, after]) {
    assert.equal((html.match(/data-sheet-slot=/g) || []).length, 3);
    assert.equal((html.match(/class="sheet-attr-row"/g) || []).length, 6);
    assert.match(html, /aria-controls="creatorSheet"/);
    assert.match(html, /class="sidebar-scroll"[^>]*tabindex="0"/);
  }
  assert.match(before, /Sin equipo/);
  assert.match(after, /&lt;Broquel>/);
  assert.doesNotMatch(after, /data-gear-open/);
});
