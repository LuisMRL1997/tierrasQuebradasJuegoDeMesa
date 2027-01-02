import assert from 'node:assert/strict';
import test from 'node:test';
import { COMBAT_BARKS } from '../../js/data/combat-barks.mjs';
import { captureBarkCast, CombatBarkTracker, renderBark } from '../../js/combat/combat-barks.mjs';
import { CombatPlayback } from '../../js/combat/playback.mjs';
import { CombatNoticeView } from '../../js/ui/combat-notice-view.mjs';

const classes = ['arcanista', 'aruspice', 'evocador', 'conjurador', 'barbaro', 'encantador', 'mistico'];
const game = (cls = 'barbaro', body = 'humanoid_female') => ({
  party: [{ id: 'p0', name: 'Ada', cls, appearance3d: { body } }],
  enemies: [{ id: 'e0', name: 'Malandro', foeKind: 'thug' }, { id: 'e1', name: 'Rata', foeKind: 'rat' }]
});
const attack = (extra = {}) => ({ side: 'Enemigo', sourceId: 'e0', targetId: 'p0',
  action: 'Ataque básico', from: 5, to: 3, round: 1, ...extra });
const cast = () => captureBarkCast(game());

test('cinco personalidades humanas, al menos dos frases distintas para las siete clases y sin tokens pendientes', () => {
  assert.deepEqual(Object.keys(COMBAT_BARKS).sort(), ['thug', 'knifer', 'burglar', 'bruiser', 'mobster'].sort());
  for (const profile of Object.values(COMBAT_BARKS)) {
    for (const cls of classes) {
      assert.ok(new Set(profile[cls]).size >= 2);
      for (const text of profile[cls]) {
        for (const gender of ['male', 'female', 'neutral']) {
          assert.doesNotMatch(renderBark(text, cls, gender), /\{[^}]*\}/);
        }
      }
    }
  }
});

test('concordancia de clase, insulto y adjetivos por el cuerpo elegido, no por el nombre', () => {
  const line = 'Eres {desdichado}, {clase}. No seas {estupido}.';
  assert.equal(renderBark(line, 'barbaro', 'female'), 'Eres desdichada, bárbara. No seas estúpida.');
  assert.equal(renderBark(line, 'evocador', 'male'), 'Eres desdichado, hechicero. No seas estúpido.');
  assert.equal(renderBark(line, 'mistico', 'neutral'), 'Eres una persona sin suerte, viajante. No seas idiota.');
  assert.equal(captureBarkCast(game('mistico', 'humanoid_male')).party.get('p0').gender, 'male');
  assert.equal(captureBarkCast(game('mistico', 'unknown')).party.get('p0').gender, 'neutral');
  assert.equal(renderBark('Estoy {hambre}, {clase}.', 'mistico', 'male', 'female'), 'Estoy hambrienta, místico.');
  assert.equal(renderBark('Estoy {hambre}.', 'mistico', 'female'), 'Estoy pasando hambre.');
});

test('solo ataques humanos contra héroes identificados, no animales, movimiento, curación o efectos periódicos', () => {
  const tracker = new CombatBarkTracker({ now: () => 0, sample: () => 0 });
  const state = cast();
  for (const event of [
    attack({ sourceId: 'e1' }), attack({ side: 'Aliado' }), attack({ targetId: 'f0' }),
    attack({ moved: true }), attack({ to: 7 }), attack({ action: 'Turno enemigo' }),
    attack({ from: 0, to: 0 }), attack({ targetId: 'e1' })
  ]) assert.equal(tracker.consider([event], state), null);
  const first = tracker.consider([attack()], state);
  assert.equal(first.speaker, 'Malandro');
  assert.equal(first.targetId, 'p0');
  assert.match(first.text, /desdichada|bárbara/);
});

test('probabilidad limitada, pausa global, máximo por hablante y no repetir frases ni eventos', () => {
  let time = 0;
  const silent = new CombatBarkTracker({ now: () => time, sample: () => .99 });
  assert.equal(silent.consider([attack()], cast()), null);
  const tracker = new CombatBarkTracker({ now: () => time, sample: () => 0 });
  const firstEvent = attack();
  const first = tracker.consider([firstEvent], cast());
  assert.ok(first);
  assert.equal(tracker.consider([attack()], cast()), null);
  time += 7000;
  assert.equal(tracker.consider([firstEvent], cast()), null);
  const second = tracker.consider([attack({ round: 2 })], cast());
  assert.ok(second);
  assert.notEqual(second.text, first.text);
  time += 7000;
  assert.equal(tracker.consider([attack({ round: 3 })], cast()), null);
  tracker.reset();
  assert.ok(tracker.consider([attack()], cast()));
});

test('cartela de diálogo sin cola, con nombre seguro y prioridad de los avisos de combate', () => {
  const node = () => ({
    children: [], textContent: '', setAttribute() {},
    append(child) { child.remove(); this.children.push(child); child.parentNode = this; },
    remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(child => child !== this); this.parentNode = null; }
  });
  let timer = 0;
  const view = new CombatNoticeView({ createElement: node }, { setTimeout: () => ++timer, clearTimeout() {} });
  const center = node();
  const speech = { speaker: '<Malandro>', text: '¡Alto!' };
  assert.equal(view.say(speech), false);
  view.mount(center);
  assert.equal(view.say(speech), true);
  assert.equal(view.say(speech), false);
  assert.equal(center.children[0].children[0].children[0].textContent, '<Malandro>');
  view.add([{ kind: 'danger', text: 'Tienes poca vida.' }]);
  assert.equal(center.children[0].children.length, 1);
  assert.equal(center.children[0].children[0].textContent, 'Tienes poca vida.');
  view.clear();
  assert.equal(center.children.length, 0);
});

test('el registrador real atribuye la frase al destinatario efectivo de un impacto interceptado', () => {
  const state = game('arcanista', 'humanoid_male');
  state.party.push({ id: 'p1', name: 'Guardaespaldas', cls: 'barbaro',
    appearance3d: { body: 'humanoid_female' }, hp: 5, x: 2, y: 1 });
  Object.assign(state.party[0], { hp: 5, x: 1, y: 1 });
  Object.assign(state.enemies[0], { hp: 7, x: 2, y: 2 });
  Object.assign(state.enemies[1], { hp: 3, x: 4, y: 4 });
  state.round = 1;
  state.fam = [];
  const tracker = new CombatBarkTracker({ now: () => 0, sample: () => 0 });
  const playback = new CombatPlayback();
  playback.begin(state, state.enemies[0], 'Turno enemigo');
  playback.label(state, state.enemies[0], 'Ataque básico');
  state.party[1].hp = 3;
  playback.impact(state, state.party[1], 5, state.enemies[0]);
  const phrase = tracker.consider(playback.finish(state), captureBarkCast(state));
  assert.equal(phrase.targetId, 'p1');
  assert.match(phrase.text, /desdichada|bárbara/);
});
