import test from 'node:test';
import assert from 'node:assert/strict';
import { captureNoticeState, resourceNotices, defeatNotices, CombatNoticeTracker } from '../../js/combat/combat-notices.mjs';
import { playSteps } from '../../js/exploration/combat-replay.mjs';
import { CombatNoticeView } from '../../js/ui/combat-notice-view.mjs';

const stats = () => ({ hp: 10 });
const party = () => [
  { id: 'p0', name: 'Ada', hp: 5, fv: 4, armorDur: 2 },
  { id: 'p1', name: 'Juanito', hp: 8, fv: 2, armorDur: 1 }
];
const state = () => ({ phase: 'battle', party: party(), enemies: [{ id: 'e0', name: 'Rata', hp: 3 }], fam: [] });

test('avisa al cruzar los umbrales y usa el nombre del aliado, sin modificar el estado', () => {
  const game = state();
  const before = captureNoticeState(game, stats);
  Object.assign(game.party[0], { hp: 3, fv: 1, armorDur: 0 });
  Object.assign(game.party[1], { hp: 2, fv: 0, armorDur: 0 });
  const copy = structuredClone(game);
  const after = captureNoticeState(game, stats);
  const notices = resourceNotices(before, after, 'p0');
  assert.deepEqual(notices.map(n => n.text), [
    'Tienes poca vida.', 'Tu armadura se rompió. Intenta repararla.',
    'Te queda poca fuerza de voluntad. Intenta descansar para recuperarla.',
    'Juanito tiene poca vida.', 'La armadura de Juanito se rompió.',
    'Juanito se quedó sin fuerza de voluntad. Necesita descansar.'
  ]);
  assert.deepEqual(game, copy);
  assert.deepEqual(resourceNotices(after, after, 'p0'), []);
  game.party[0].hp = 2;
  assert.deepEqual(resourceNotices(after, captureNoticeState(game, stats), 'p0'), []);
  game.party[0].fv = 0;
  assert.equal(resourceNotices(after, captureNoticeState(game, stats), 'p0')[0].text,
    'Te quedaste sin fuerza de voluntad. Intenta descansar para recuperarla.');
});

test('curarse, descansar y reparar permiten nuevos avisos; no avisa a héroes caídos ni recomienda descanso para aura agotada', () => {
  const game = state();
  Object.assign(game.party[0], { hp: 2, fv: 0, armorDur: 0 });
  const low = captureNoticeState(game, stats);
  Object.assign(game.party[0], { hp: 8, fv: 4, armorDur: 2 });
  const restored = captureNoticeState(game, stats);
  assert.deepEqual(resourceNotices(low, restored, 'p0'), []);
  Object.assign(game.party[0], { hp: 3, fv: 0, armorDur: 0, auraSpent: true });
  const lowAgain = captureNoticeState(game, stats);
  assert.equal(resourceNotices(restored, lowAgain, 'p0').length, 3);
  assert.match(resourceNotices(restored, lowAgain, 'p0')[2].text, /Aura agotada/);
  game.party[0].hp = 0;
  assert.deepEqual(resourceNotices(restored, captureNoticeState(game, stats), 'p0'), []);
  assert.deepEqual(resourceNotices(null, lowAgain, 'p0'), []);
});

test('los golpes letales usan el origen real registrado; los repetidos no se anuncian otra vez', () => {
  const game = state();
  game.enemies.push({ id: 'e1', name: 'Serpiente', hp: 2 }, { id: 'e2', name: 'Malandro', hp: 4 });
  const before = captureNoticeState(game, stats);
  const events = [
    { sourceId: 'p0', targetId: 'e0', target: 'Rata', from: 3, to: 1 },
    { sourceId: 'p0', targetId: 'e0', target: 'Rata', from: 1, to: 0 },
    { sourceId: 'p1', targetId: 'e1', target: 'Serpiente', from: 2, to: -1 },
    { sourceId: 'e1', targetId: 'e2', target: 'Malandro', from: 4, to: 0 },
    { sourceId: 'e2', targetId: 'p1', target: 'Juanito', from: 8, to: 0 }
  ];
  const seen = new Set();
  const notices = defeatNotices(events, before, before, 'p0', seen);
  assert.deepEqual(notices.map(n => n.text), [
    'Has derrotado a Rata.', 'Juanito ha derrotado a Serpiente.', 'Malandro ha sido derrotado.'
  ]);
  assert.deepEqual(defeatNotices(events, before, before, 'p0', seen), []);
});

test('dos avisos visibles, cola acotada y limpieza al salir; la vista no usa HTML de nombres', () => {
  const timers = new Map();
  let id = 0;
  const node = () => ({
    children: [], attrs: {}, textContent: '',
    setAttribute(key, value) { this.attrs[key] = value; },
    append(element) { element.remove(); this.children.push(element); element.parent = this; },
    remove() { if (this.parent) this.parent.children = this.parent.children.filter(child => child !== this); this.parent = null; }
  });
  const document = { createElement: node };
  const view = new CombatNoticeView(document, {
    setTimeout(fn) { timers.set(++id, fn); return id; },
    clearTimeout(key) { timers.delete(key); }
  });
  const host = node();
  view.mount(host);
  view.add(Array.from({ length: 20 }, (_, i) => ({ kind: 'warning', text: '<b>' + i + '</b>' })));
  assert.equal(host.children[0].children.length, 2);
  assert.equal(host.children[0].children[0].textContent, '<b>0</b>');
  assert.equal(view.pending.length, 6);
  const [first, expire] = timers.entries().next().value;
  timers.delete(first);
  expire();
  assert.equal(host.children[0].children.length, 2);
  const replacement = node();
  view.mount(replacement);
  assert.equal(host.children.length, 0);
  assert.equal(replacement.children.length, 1);
  view.clear();
  assert.equal(replacement.children.length, 0);
  assert.equal(timers.size, 0);
  assert.equal(view.pending.length, 0);
});

test('cooperativo: avisa al héroe local, deduplica revisiones y descarta el historial al reconectar', () => {
  const tracker = new CombatNoticeTracker('p1');
  const game = state();
  const oldEvent = { sourceId: 'p1', targetId: 'e0', from: 3, to: 0 };
  const snapshot = (revision, events = []) => ({ game: structuredClone(game), gameRevision: revision, presentation: { revision, events } });
  assert.deepEqual(tracker.defeats(snapshot(1, [oldEvent]), [oldEvent]), []);
  assert.deepEqual(tracker.confirm(snapshot(1), stats), []);
  game.party[1].hp = 2;
  game.enemies[0].hp = 0;
  const second = snapshot(2, [oldEvent]);
  assert.equal(tracker.defeats(second, [oldEvent])[0].text, 'Has derrotado a Rata.');
  assert.deepEqual(tracker.defeats(second, [oldEvent]), []);
  assert.equal(tracker.confirm(second, stats)[0].text, 'Tienes poca vida.');
  assert.deepEqual(tracker.confirm(second, stats), []);
  assert.deepEqual(tracker.defeats(second, [oldEvent]), []);
  tracker.reset();
  assert.deepEqual(tracker.defeats(second, [oldEvent]), []);
  assert.deepEqual(tracker.confirm(second, stats), []);
});

test('en la reproducción cooperativa los avisos siguen cada golpe sin retraso adicional', () => {
  const callbacks = [];
  const event = { sourceId: 'p0', targetId: 'e0', from: 3, to: 0 };
  const seen = [];
  playSteps({ events: [event] }, {
    scene: { play: () => seen.push('golpe') },
    still: false,
    onBeat: beat => seen.push(beat),
    timers: { setTimeout: fn => callbacks.push(fn), clearTimeout() {} }
  }, () => seen.push('fin'));
  assert.deepEqual(seen, [[event], 'golpe']);
  assert.equal(callbacks.length, 1);
  callbacks[0]();
  assert.deepEqual(seen, [[event], 'golpe', 'fin']);
});

test('una vida restante también cuenta como crítica en personajes con pocos PS máximos', () => {
  const game = state();
  game.party[0].hp = 2;
  const small = () => ({ hp: 3 });
  const before = captureNoticeState(game, small);
  game.party[0].hp = 1;
  assert.equal(resourceNotices(before, captureNoticeState(game, small), 'p0')[0].text, 'Tienes poca vida.');
});
