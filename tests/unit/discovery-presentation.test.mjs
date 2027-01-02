import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { discoveryNotices } from '../../js/exploration/discovery-notices.mjs';
import { createDiscoveryBanner } from '../../js/exploration/discovery-banner.mjs';

const cave = {
  id: 'cazal-rat-caves', name: 'Las cuevas del Príncipe Rata',
  interactions: [
    { id: 'chest', hidden: true, kind: 'chest', title: 'Cofre de la grieta' },
    { id: 'pouch', hidden: true, title: 'Bolsa desgarrada' },
    { id: 'clue', hidden: true, kind: 'clue', title: 'Marca antigua' },
    { id: 'boss', hidden: true, kind: 'encounter', title: 'Príncipe Rata' },
    { id: 'merchant', kind: 'merchant', title: 'Comerciante' }
  ]
};
const city = { id: 'cazal-streets', name: 'Calles de Cazal', interactions: [] };
const state = (extra = {}) => ({
  scenario: city.id, visited: [city.id], discovered: [], combat: null, ...extra
});
const key = id => cave.id + '/' + id;

test('la primera entrada confirmada anuncia la mazmorra, no una puerta aún sin cruzar', () => {
  const before = state();
  const unlocked = state({ unlocked: ['cazal-streets/derrumbe-cuevas'] });
  assert.deepEqual(discoveryNotices(before, unlocked, city), []);
  const after = state({ scenario: cave.id, visited: [city.id, cave.id] });
  assert.deepEqual(discoveryNotices(before, after, cave), [
    { kind: 'dungeon', title: 'Mazmorra descubierta', name: cave.name }
  ]);
  assert.deepEqual(discoveryNotices(after, after, cave), []);
  assert.deepEqual(discoveryNotices(null, after, cave), []);
  assert.deepEqual(discoveryNotices(after, state({ visited: after.visited }), city), []);
});

test('lugares normales se anuncian solo al añadir su visita, también desde una partida nueva', () => {
  const before = state({ scenario: null, visited: [] });
  assert.deepEqual(discoveryNotices(before, state(), city), [
    { kind: 'place', title: 'Lugar descubierto', name: city.name }
  ]);
});

test('solo pistas y secretos confirmados de la zona; ni enemigos ni contenidos del botín', () => {
  const before = state({ scenario: cave.id, visited: [city.id, cave.id] });
  const after = { ...before, discovered: ['other/chest', key('merchant'), key('boss'), key('chest'), key('pouch'), key('clue')] };
  assert.deepEqual(discoveryNotices(before, after, cave), [
    { kind: 'secret', title: 'Secreto descubierto', name: 'Cofre de la grieta' },
    { kind: 'secret', title: 'Secreto descubierto', name: 'Bolsa desgarrada' },
    { kind: 'clue', title: 'Pista descubierta', name: 'Marca antigua' }
  ]);
  assert.deepEqual(discoveryNotices(after, structuredClone(after), cave), []);
  assert.deepEqual(discoveryNotices(before, { ...after, combat: {} }, cave), []);
  assert.deepEqual(discoveryNotices(before, after, city), []);
  assert.deepEqual(discoveryNotices(before, { ...before, surveyed: { [cave.id]: ['0,0'] } }, cave), []);
});

test('las tres mazmorras y los secretos de Cazal usan los títulos del contenido real', () => {
  const readMap = id => JSON.parse(readFileSync(new URL(`../../assets/scenarios/${id}.json`, import.meta.url)));
  for (const id of ['cazal-rat-caves', 'cazal-sewers', 'cazal-mafia-house']) {
    const map = readMap(id);
    const after = state({ scenario: id, visited: [city.id, id] });
    assert.equal(discoveryNotices(state(), after, map)[0].kind, 'dungeon');
  }
  const streets = readMap(city.id);
  const discovered = [city.id + '/cofre-callejon', city.id + '/acecho'];
  assert.deepEqual(discoveryNotices(state(), state({ discovered }), streets), [
    { kind: 'secret', title: 'Secreto descubierto', name: 'Cofre escondido' }
  ]);
  const actualCave = readMap(cave.id);
  const there = state({ scenario: cave.id, visited: [city.id, cave.id] });
  assert.deepEqual(discoveryNotices(there, { ...there, discovered: [key('bolsa-arrastrada')] }, actualCave), [
    { kind: 'secret', title: 'Secreto descubierto', name: 'Bolsa desgarrada' }
  ]);
});

function fakeView() {
  const node = () => ({
    children: [], textContent: '', hidden: false, dataset: {},
    append(...items) { this.children.push(...items); },
    setAttribute(key, value) { this[key] = value; },
    remove() { this.removed = true; }
  });
  const host = node();
  const document = { createElement: node };
  let seq = 0;
  const timers = new Map();
  const clock = {
    setTimeout(fn) { timers.set(++seq, fn); return seq; },
    clearTimeout(id) { timers.delete(id); }
  };
  const advance = () => {
    const [id, fn] = timers.entries().next().value;
    timers.delete(id);
    fn();
  };
  return { document, host, clock, timers, advance };
}

test('aviso discreto, accesible, cola acotada y limpieza al cambiar de mapa', () => {
  const { document, host, clock, timers, advance } = fakeView();
  const banner = createDiscoveryBanner(document, host, clock);
  const element = host.children[0];
  assert.equal(element.role, 'status');
  assert.equal(element['aria-live'], 'polite');
  assert.equal(element.dataset.active, 'false');
  const notice = name => ({ kind: 'secret', title: 'Secreto descubierto', name });
  banner.show([notice('Uno'), notice('Dos'), notice('Tres'), notice('Cuatro'), notice('Cinco'), notice('Seis')]);
  assert.equal(element.dataset.active, 'true');
  assert.equal(element.children[1].textContent, 'Uno');
  for (const name of ['Dos', 'Tres', 'Cuatro']) {
    advance();
    assert.equal(element.children[1].textContent, name);
  }
  advance();
  assert.equal(element.dataset.active, 'false');
  assert.equal(timers.size, 0);
  banner.show([notice('Nuevo'), notice('Pendiente')]);
  banner.clear();
  assert.equal(element.dataset.active, 'false');
  assert.equal(timers.size, 0);
  banner.show([notice('Otro')]);
  banner.dispose();
  assert.equal(element.removed, true);
  assert.equal(timers.size, 0);
});
