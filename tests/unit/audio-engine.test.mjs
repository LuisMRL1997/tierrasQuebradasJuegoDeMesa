import test from 'node:test';
import assert from 'node:assert/strict';
import { SOUND_CATALOG } from '../../js/audio/catalog/index.mjs';
import { AudioEngine, MAX_VOICES } from '../../js/audio/engine.mjs';
import { AUDIO_KEY, DEFAULTS } from '../../js/audio/settings.mjs';
import { fakeContext, memoryStorage, settle } from '../helpers/fake-audio.mjs';

function build({ catalog = SOUND_CATALOG, storage = memoryStorage(), fetcher = async () => ({ ok: false }) } = {}) {
  const context = fakeContext();
  const engine = new AudioEngine({ catalog, createContext: () => context, storage: () => storage, fetcher, random: () => 0.5 });
  return { engine, context, storage };
}

test('el volumen de cada canal se limita, se aplica y persiste entre motores', async () => {
  const { engine, storage } = build();
  await engine.unlock();
  engine.configure({ music: 0.25, sfx: 4, ui: -1 });
  assert.equal(engine.buses.music.gain.value, 0.25);
  assert.equal(engine.buses.sfx.gain.value, 1);
  assert.equal(engine.buses.ui.gain.value, 0);
  assert.equal(build({ storage }).engine.settings.music, 0.25);
  storage.setItem(AUDIO_KEY, '{roto');
  assert.equal(build({ storage }).engine.settings.music, DEFAULTS.music);
});

test('sin gesto del usuario no suena nada; después se activa y avisa', async () => {
  const { engine, context } = build();
  let notified = 0;
  engine.onUnlock(() => notified++);
  assert.equal(engine.play('combat.cut'), null);
  assert.equal(context.started.length, 0);
  assert.equal(await engine.unlock(), true);
  assert.equal(notified, 1);
  assert.ok(engine.play('combat.cut'));
  assert.ok(context.started.length > 0);
});

test('silenciado corta la salida y no lanza efectos', async () => {
  const { engine, context } = build();
  await engine.unlock();
  engine.configure({ muted: true });
  assert.equal(engine.buses.general.gain.value, 0);
  assert.equal(engine.play('ui.select'), null);
  assert.equal(context.started.length, 0);
});

test('limita las repeticiones de un sonido y el total de voces', async () => {
  const { engine } = build();
  await engine.unlock();
  for (let index = 0; index < 10; index++) engine.play('ui.select');
  assert.equal(engine.voices.size, SOUND_CATALOG['ui.select'].limit);
  for (const id of Object.keys(SOUND_CATALOG).filter(id => id.startsWith('combat.'))) engine.play(id);
  assert.ok(engine.voices.size <= MAX_VOICES);
  engine.stopAll();
  assert.equal(engine.voices.size, 0);
});

test('un fichero ausente usa el sonido procedural y no se vuelve a pedir', async () => {
  let requests = 0;
  const catalog = { hit: { ...SOUND_CATALOG['combat.cut'], files: ['assets/audio/combat/falta.ogg'] } };
  const { engine, context } = build({ catalog, fetcher: async () => { requests++; throw new Error('sin red'); } });
  await engine.unlock();
  engine.play('hit');
  await settle();
  assert.ok(context.started.length > 0);
  engine.play('hit');
  await settle();
  assert.equal(requests, 1);
  assert.equal(engine.play('inexistente'), null);
});

test('los ficheros disponibles se cargan una vez y se pueden descargar', async () => {
  let requests = 0;
  const catalog = { hit: { channel: 'sfx', files: ['a.ogg'] } };
  const fetcher = async () => { requests++; return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }; };
  const { engine, context } = build({ catalog, fetcher });
  await engine.unlock();
  engine.play('hit');
  await settle();
  engine.play('hit');
  await settle();
  assert.equal(requests, 1);
  assert.equal(context.started.length, 2);
  engine.unload();
  assert.equal(engine.buffers.size, 0);
});
