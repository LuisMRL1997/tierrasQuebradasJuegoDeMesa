import test from 'node:test';
import assert from 'node:assert/strict';
import { audioDialogOpen, bindAudioControls } from '../../js/ui/audio-settings.mjs';
import { AmbiencePlayer } from '../../js/audio/ambience.mjs';
import { AMBIENCES, SCENARIO_AMBIENCE } from '../../js/audio/catalog/ambience.mjs';
import { SOUND_CATALOG } from '../../js/audio/catalog/index.mjs';
import { MUSIC_MAP } from '../../js/audio/catalog/music.mjs';
import { connectExploration } from '../../js/audio/exploration-sounds.mjs';
import { chooseTrack, CROSSFADE, MusicDirector } from '../../js/audio/music.mjs';
import { uiSoundFor } from '../../js/audio/ui-sounds.mjs';
import { createEventBus } from '../../js/exploration/events.mjs';
import { STEP_MATERIALS } from '../../js/audio/catalog/exploration.mjs';
import { surfaceAt } from '../../js/scenarios3d/floor-surface.mjs';

function fakeEngine(catalog = SOUND_CATALOG) {
  const played = [];
  return {
    played, catalog, unlocked: true, onUnlock() {},
    play(id, options) {
      const voice = { id, options, stopped: false, stop(fade) { this.stopped = true; this.fade = fade; } };
      played.push(voice);
      return voice;
    }
  };
}

test('la música no se reinicia mientras el contexto elige la misma pista', () => {
  const engine = fakeEngine();
  const music = new MusicDirector(engine);
  music.set('screen', { name: 'menu' });
  music.set('scenario', { id: 'cazal-streets' });
  music.set('combat', { cls: 'barbaro' });
  music.set('combat', { cls: 'mistico' });
  assert.deepEqual(engine.played.map(voice => voice.id),
    ['music.menu', 'music.exploration.cazal', 'music.combat.default']);
  assert.deepEqual(engine.played.map(voice => voice.stopped), [true, true, false]);
  music.set('combat', null);
  assert.equal(music.track, 'music.exploration.cazal');
});

test('jefes, narrativa, desenlaces, refugios y familias de clase siguen la prioridad', () => {
  const tracks = { ...SOUND_CATALOG, 'music.class.barbaro.combat': { files: ['x.ogg'] } };
  const choose = (layers, priority) => chooseTrack(layers, { tracks, priority, musicMode: 'class' });
  const combat = { cls: 'barbaro' };
  assert.equal(choose({ combat }), 'music.class.barbaro.combat');
  assert.equal(choose({ combat: { ...combat, boss: true } }), 'music.combat.boss');
  assert.equal(choose({ combat, narrative: {} }), 'music.narrative');
  assert.equal(choose({ combat, outcome: 'defeat' }), 'music.defeat');
  assert.equal(choose({ scenario: { id: 'alveric-office' } }), 'music.safe');
  assert.equal(choose({ scenario: { id: 'nuevo' } }), 'music.exploration.default');
  assert.equal(choose({ screen: { name: 'creator', cls: 'barbaro' } }), 'music.class.barbaro.exploration');
  assert.equal(choose({ combat }, ['combat', 'classCombat']), 'music.combat.default');
  assert.equal(Object.keys(MUSIC_MAP.families).length, 7);
});

test('el modo de clase conserva el contexto regional y usa el tema personal cuando no hay prioridad superior', () => {
  const choose = (layers, musicMode) => chooseTrack(layers, { tracks: SOUND_CATALOG, musicMode });
  const identity = { cls: 'conjurador', specialization: 'water' };
  assert.equal(choose({ identity, scenario: { id: 'new-map' } }, 'class'), 'music.class.conjurador.exploration');
  assert.equal(choose({ identity, scenario: { id: 'new-map' } }), 'music.exploration.default');
  assert.equal(choose({ identity, scenario: { id: 'cazal-sewers' } }, 'class'), 'music.exploration.sewers');
  assert.equal(choose({ combat: identity }, 'class'), 'music.class.conjurador.combat');
  assert.equal(choose({ combat: identity }), 'music.combat.default');
  assert.equal(choose({ combat: { cls: 'invalid' } }, 'class'), 'music.combat.default');
  assert.equal(choose({ preview: 'not-a-track' }, 'class'), null);
});

test('el desenlace interrumpe el combate una sola vez, no se repite y devuelve la música al escenario', () => {
  for (const outcome of ['victory', 'defeat']) {
    const engine = fakeEngine();
    const music = new MusicDirector(engine);
    music.set('scenario', { id: 'cazal-sewers' });
    music.set('combat', {});
    music.set('outcome', outcome);
    music.set('combat', null);
    music.set('outcome', outcome);
    music.set('outcome', null);
    assert.deepEqual(engine.played.map(({ id, options, fade }) => [id, options, fade]), [
      ['music.exploration.sewers', { loop: true, fade: CROSSFADE }, CROSSFADE],
      ['music.combat.default', { loop: true, fade: CROSSFADE }, CROSSFADE],
      [MUSIC_MAP[outcome], { loop: false, fade: CROSSFADE }, CROSSFADE],
      ['music.exploration.sewers', { loop: true, fade: CROSSFADE }, undefined]
    ]);
  }
});

test('cambiar de escenario sustituye el ambiente y salir lo detiene', () => {
  const engine = fakeEngine();
  const pending = new Set();
  const timers = { setTimeout: run => { pending.add(run); return run; }, clearTimeout: run => pending.delete(run) };
  const ambience = new AmbiencePlayer(engine, { timers });
  ambience.enter('alveric-office');
  const office = [...engine.played];
  ambience.enter('alveric-office');
  assert.equal(engine.played.length, office.length);
  ambience.enter('cazal-streets');
  assert.ok(office.every(voice => voice.stopped));
  assert.equal(pending.size, AMBIENCES.streets.scatter.length);
  ambience.enter(null);
  assert.equal(pending.size, 0);
});

test('todo ambiente declarado existe en el catálogo', () => {
  for (const preset of Object.values(SCENARIO_AMBIENCE)) assert.ok(AMBIENCES[preset], preset);
  for (const { loops, scatter } of Object.values(AMBIENCES)) {
    for (const id of [...loops, ...scatter.map(item => item[0])]) assert.ok(SOUND_CATALOG[id], id);
  }
});

test('los anuncios de la exploración producen pasos, puertas y cambios de escenario', () => {
  const events = createEventBus();
  const played = [];
  const scenes = [];
  const audio = {
    play: id => played.push(id),
    ambience: { enter: id => scenes.push(id) },
    music: { set() {} }
  };
  const disconnect = connectExploration(events, audio);
  events.emit('enter', { scenario: 'cazal-streets' });
  events.emit('step', { surface: 'water', run: true });
  events.emit('door', { scenario: 'cazal-streets', id: 'puerta' });
  events.emit('interaction', { scenario: 'cazal-streets', id: 'cofre', kind: 'chest' });
  assert.deepEqual(played, ['world.enter', 'step.water', 'world.door.open', 'world.door.close', 'world.pickup']);
  assert.deepEqual(scenes, ['cazal-streets']);
  disconnect();
  events.emit('step', { surface: 'wood', run: false });
  assert.equal(played.length, 5);
});

test('los botones distinguen confirmar, cancelar, navegar e inválido', () => {
  const control = (textContent, extra = {}) =>
    ({ textContent, getAttribute: () => null, matches: () => false, ...extra });
  assert.equal(uiSoundFor(control('Cerrar')), 'ui.cancel');
  assert.equal(uiSoundFor(control('Confirmar')), 'ui.confirm');
  assert.equal(uiSoundFor(control('Atacar')), 'ui.select');
  assert.equal(uiSoundFor(control('Ficha', { matches: () => true })), 'ui.navigate');
  assert.equal(uiSoundFor(control('Atacar', { disabled: true })), 'ui.invalid');
});

test('el material pisado sale de las piezas colocadas y alcanza los seis sonidos de paso', () => {
  const map = {
    size: { width: 20, depth: 20 }, ground: 'grass', terrain: [], models: {},
    objects: [
      { type: 'rejilla_paso', x: 0, z: 0 },
      { type: 'suelo', x: 0, z: 0, size: [4, 0.03, 4], options: { material: 'madera' } }
    ]
  };
  assert.equal(surfaceAt(map, 0, 0), 'metal');
  assert.equal(surfaceAt(map, 1.5, 0), 'wood');
  assert.equal(surfaceAt(map, 5, 5), 'grass');
  for (const surface of ['stone', 'wood', 'dirt', 'grass', 'water', 'metal']) {
    assert.ok(SOUND_CATALOG[STEP_MATERIALS[surface]], surface);
  }
});

test('el recorrido sabe si el diálogo de audio está abierto', () => {
  const doc = dialog => ({ querySelector: selector => (selector === '.audio-dialog' ? dialog : null) });
  assert.equal(audioDialogOpen(doc({ open: true })), true);
  assert.equal(audioDialogOpen(doc({ open: false })), false);
  assert.equal(audioDialogOpen(doc(null)), false);
});

test('si no se puede guardar el volumen se avisa, y el aviso se retira al lograrlo', () => {
  const slider = { dataset: { audioChannel: 'music' }, value: '20', nextElementSibling: {} };
  const warning = { dataset: { unsaved: 'No se pudo guardar.' }, textContent: '' };
  const container = {
    querySelector: selector => (selector === '.audio-warning' ? warning : null),
    querySelectorAll: () => [slider]
  };
  let saved = false;
  bindAudioControls(container, { configure: () => saved });
  slider.oninput();
  assert.equal(warning.textContent, 'No se pudo guardar.');
  assert.equal(slider.nextElementSibling.textContent, '20%');
  saved = true;
  slider.oninput();
  assert.equal(warning.textContent, '');
});
