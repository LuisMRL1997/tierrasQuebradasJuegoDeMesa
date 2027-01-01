import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COMBAT_INTENSITY, MUSIC_MAP, MUSIC_TRACKS } from '../../js/audio/catalog/music.mjs';
import { AudioEngine } from '../../js/audio/engine.mjs';
import { MusicDirector } from '../../js/audio/music.mjs';
import { fakeContext, memoryStorage, settle } from '../helpers/fake-audio.mjs';

const soundtrack = [
  'menu', 'creator', 'safe', 'exploration.default', 'exploration.cazal', 'exploration.interior',
  'exploration.sewers', 'exploration.mafia', 'combat.default', 'combat.boss', 'narrative', 'victory', 'defeat'
];

function mp3Seconds(data, filename) {
  assert.equal(data.toString('ascii', 0, 3), 'ID3', filename);
  let offset = 10 + [...data.subarray(6, 10)].reduce((size, byte) => size * 128 + byte, 0);
  let frames = 0;
  while (offset + 4 <= data.length) {
    const header = data.readUInt32BE(offset);
    assert.equal(header >>> 17, 0x7ffd, filename); // MPEG-1 Layer III
    assert.equal((header >>> 12) & 15, 8, filename); // 112 kbps
    assert.equal((header >>> 10) & 3, 0, filename); // 44,1 kHz
    assert.notEqual((header >>> 6) & 3, 3, filename); // Estéreo
    offset += Math.floor(144 * 112000 / 44100) + ((header >>> 9) & 1);
    frames++;
  }
  assert.equal(offset, data.length, filename);
  return frames * 1152 / 44100;
}

test('la banda sonora registra las pistas contextuales y las tres piezas de cada clase', () => {
  assert.deepEqual(Object.keys(MUSIC_TRACKS).filter(id => MUSIC_TRACKS[id].files.length).sort(),
    [...soundtrack.map(name => `music.${name}`), COMBAT_INTENSITY,
      ...Object.values(MUSIC_MAP.families).flatMap(Object.values), ...Object.values(MUSIC_MAP.motifs)].sort());
  for (const name of soundtrack) {
    const track = MUSIC_TRACKS[`music.${name}`];
    const filename = `assets/audio/music/${name.replaceAll('.', '-')}.mp3`;
    const stinger = name === 'victory' || name === 'defeat';
    assert.equal(track.loop ?? true, !stinger);
    assert.deepEqual(track.files, [filename]);
    const duration = mp3Seconds(readFileSync(new URL(`../../${filename}`, import.meta.url)), filename);
    assert.ok(stinger ? duration >= 10 && duration <= 12 : duration >= 75 && duration <= 120, filename);
  }
});

test('las 21 piezas de clase son MP3 estéreo; solo sus motivos breves no tienen bucle', () => {
  for (const [cls, family] of Object.entries(MUSIC_MAP.families)) {
    for (const [mode, id] of Object.entries({ ...family, motif: MUSIC_MAP.motifs[cls] })) {
      const filename = `assets/audio/music/class-${cls}-${mode}.mp3`;
      const motif = mode === 'motif';
      assert.deepEqual(MUSIC_TRACKS[id].files, [filename]);
      assert.equal(MUSIC_TRACKS[id].loop, !motif);
      const duration = mp3Seconds(readFileSync(new URL(`../../${filename}`, import.meta.url)), filename);
      if (cls === 'arcanista' && mode === 'combat') {
        assert.ok(duration >= 205 && duration <= 220, filename);
      } else {
        assert.ok(motif ? duration >= 5 && duration <= 15 : duration >= 120 && duration <= 180, filename);
      }
    }
  }
});

test('la capa de asedio tiene la misma duración codificada que la base de combate', () => {
  const duration = name => mp3Seconds(readFileSync(new URL(`../../assets/audio/music/${name}.mp3`, import.meta.url)), name);
  assert.equal(duration('combat-intense'), duration('combat-default'));
});

test('cada ubicación de Cazal elige su propia grabación', () => {
  const expected = {
    streets: 'music.exploration.cazal', warehouse: 'music.exploration.interior',
    sewers: 'music.exploration.sewers', 'mafia-house': 'music.exploration.mafia'
  };
  for (const [location, id] of Object.entries(expected)) assert.equal(MUSIC_MAP.exploration[`cazal-${location}`], id);
});

test('solo se descarga la pista elegida y los cambios de volumen y silencio no la reinician', async () => {
  const context = fakeContext();
  const requests = [];
  const storage = memoryStorage();
  const engine = new AudioEngine({
    catalog: MUSIC_TRACKS, createContext: () => context, storage: () => storage,
    fetcher: async url => {
      requests.push(url);
      return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) };
    }
  });
  const music = new MusicDirector(engine);
  music.set('screen', { name: 'menu' });
  music.set('scenario', { id: 'cazal-warehouse' });
  assert.deepEqual(requests, []);
  await engine.unlock();
  await settle();
  engine.configure({ music: .24, muted: true });
  assert.equal(engine.buses.music.gain.value, .24);
  assert.equal(engine.buses.general.gain.value, 0);
  music.set('scenario', { id: 'cazal-warehouse' });
  engine.configure({ muted: false });
  assert.ok(engine.buses.general.gain.value > 0);
  assert.equal(context.started.length, 1);
  assert.deepEqual(requests, MUSIC_TRACKS['music.exploration.interior'].files);
  engine.stopAll();
});

test('una grabación ausente no se descarga de nuevo al regresar al escenario', async () => {
  const context = fakeContext();
  const requests = [];
  const engine = new AudioEngine({
    catalog: MUSIC_TRACKS, createContext: () => context, storage: () => memoryStorage(),
    fetcher: async url => {
      requests.push(url);
      return { ok: false };
    }
  });
  const music = new MusicDirector(engine);
  await engine.unlock();
  music.set('scenario', { id: 'cazal-sewers' });
  await settle();
  music.set('scenario', null);
  assert.equal(music.track, null);
  music.set('scenario', { id: 'cazal-sewers' });
  assert.deepEqual(requests, MUSIC_TRACKS['music.exploration.sewers'].files);
  assert.deepEqual(context.started, []);
});
