import test from 'node:test';
import assert from 'node:assert/strict';
import { AudioEngine, MAX_BUFFERS } from '../../js/audio/engine.mjs';
import { AmbiencePlayer } from '../../js/audio/ambience.mjs';
import { planCastSound, planCombatSounds } from '../../js/audio/combat-sounds.mjs';
import { combatDanger } from '../../js/audio/danger.mjs';
import { MusicDirector } from '../../js/audio/music.mjs';
import { SOUND_CATALOG } from '../../js/audio/catalog/index.mjs';
import { fakeContext, memoryStorage, settle } from '../helpers/fake-audio.mjs';
import { createGameEffects } from '../../js/vfx3d/catalog.mjs';

test('el peligro sube al perder PS o aliados, y no oscila al cruzar el umbral de entrada', () => {
  const observed = new Map();
  const foe = { hp: 20 };
  const healthy = { party: [{ id: 'p', hp: 20 }], enemies: [foe] };
  assert.equal(combatDanger({}, false, observed).intensity, 0);
  assert.equal(combatDanger(healthy, false, observed).intensity, 0);
  const wounded = hp => ({ ...healthy, party: [{ id: 'p', hp }] });
  assert.ok(combatDanger(wounded(3), false, observed).intensity > 0);
  assert.equal(combatDanger(wounded(10), false, observed).difficult, false);
  assert.equal(combatDanger(wounded(10), true, observed).difficult, true);
  assert.equal(combatDanger(wounded(0), true, observed).intensity, 1);
  assert.equal(combatDanger({ ...healthy, enemies: [{ hp: 20, name: 'Custodio Mayor' }] }).boss, true);
  assert.equal(combatDanger({ ...healthy, enemies: [{ hp: 24, foeKind: 'mobster' }] }).boss, true);
  assert.equal(combatDanger({ ...healthy, enemies: [{ hp: 22, name: 'Cocodrilo de las alcantarillas' }] }).boss, true);
  assert.ok(combatDanger({ ...healthy, enemies: Array(4).fill(foe) }).intensity > 0);
});

function makeEngine(catalog = SOUND_CATALOG) {
  const context = fakeContext();
  const requests = [];
  const engine = new AudioEngine({
    catalog, createContext: () => context, storage: () => memoryStorage(),
    fetcher: async url => {
      requests.push(url);
      return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) };
    }
  });
  return { engine, context, requests };
}

test('la capa entra en la posición de la base y los cambios de peligro no reinician fuentes', async () => {
  const { engine, context, requests } = makeEngine();
  const music = new MusicDirector(engine);
  await engine.unlock();
  music.set('combat', { intensity: 0 });
  await settle();
  context.currentTime = 2.25;
  music.set('combat', { intensity: .4 });
  await settle();
  assert.equal(context.sources[1].offset, .25);
  music.set('combat', { intensity: .8 });
  music.set('combat', { intensity: 0 });
  music.set('combat', { intensity: .4 });
  assert.equal(context.sources.length, 2);
  assert.equal(requests.length, 2);
  music.set('combat', { boss: true, intensity: 1 });
  assert.equal(music.track, 'music.combat.boss');
  assert.equal(music.intense, null);
  engine.stopAll();
});

test('bajar Ambiente a cero conserva el eco de los pasos hasta salir del interior', async () => {
  const { engine, context } = makeEngine();
  const timers = { setTimeout: run => run, clearTimeout() {} };
  const ambience = new AmbiencePlayer(engine, { timers });
  const createDelay = context.createDelay;
  const reflections = [];
  context.createDelay = (...args) => {
    const node = createDelay(...args);
    reflections.push(node.delayTime);
    return node;
  };
  await engine.unlock();
  ambience.enter('cazal-warehouse');
  assert.ok(engine.play('step.stone'));
  assert.equal(reflections.length, 1);
  engine.configure({ ambience: 0 });
  assert.equal(ambience.pending.size, 0);
  assert.equal(engine.play('amb.chain'), null);
  assert.ok(engine.play('step.stone'));
  assert.equal(reflections.length, 2);
  assert.equal(reflections[1].value, reflections[0].value);
  ambience.enter(null);
  assert.ok(engine.play('step.stone'));
  assert.equal(reflections.length, 2);
  engine.stopAll();
});

test('avenida, mercado y callejón conservan la misma voz de viento', async () => {
  const { engine } = makeEngine();
  const pending = new Set();
  const timers = { setTimeout: run => { pending.add(run); return run; }, clearTimeout: run => pending.delete(run) };
  const ambience = new AmbiencePlayer(engine, { timers });
  const voice = id => [...engine.voices].find(item => item.id === id);
  await engine.unlock();
  ambience.enter('cazal-streets');
  const wind = voice('amb.wind');
  const machines = voice('amb.machines');
  const avenueTimers = [...pending];
  assert.ok(wind && machines);

  ambience.enter('cazal-streets', 'market');
  assert.equal(voice('amb.wind'), wind);
  assert.equal(wind.ended, false);
  assert.ok(engine.fading.has(machines));
  assert.ok(avenueTimers.every(timer => !pending.has(timer)));
  assert.equal(pending.size, 3);

  ambience.enter('cazal-streets', 'alley');
  assert.equal(voice('amb.wind'), wind);
  assert.equal(pending.size, 3);
  ambience.enter('cazal-streets');
  assert.equal(voice('amb.wind'), wind);
  assert.notEqual(voice('amb.machines'), machines);
  ambience.enter(null);
  assert.equal(pending.size, 0);
  assert.ok(engine.fading.has(wind));
  assert.equal(voice('amb.wind'), undefined);
  engine.stopAll();
});

test('tras muchos cambios se sueltan voces y nodos y se acota la caché; en silencio no hay efectos', async () => {
  const { engine, context } = makeEngine();
  await engine.unlock();
  const steadyNodes = context.connected.size;
  for (let turn = 0; turn < 30; turn++) {
    engine.acoustics = turn % 2 ? 'damp' : 'metal';
    const ambience = engine.play('amb.room', { loop: true });
    assert.equal(engine.play('amb.room', { loop: true }), ambience);
    const hit = engine.play('combat.cut');
    assert.ok(hit);
    for (const source of context.sources.slice(1)) source.onended?.();
    await engine.load('escena-' + turn);
    engine.stopAll();
    assert.equal(engine.voices.size + engine.fading.size, 0);
    assert.equal(context.connected.size, steadyNodes);
  }
  assert.equal(engine.buffers.size, MAX_BUFFERS);
  engine.configure({ muted: true });
  assert.equal(engine.play('combat.death'), null);
  engine.duck();
  assert.equal(engine.buses.general.gain.value, 0);
  engine.unload();
  assert.equal(engine.buffers.size + engine.loading.size, 0);
});

test('los nueve elementos mantienen su firma tanto al lanzar como al impactar', () => {
  const skills = { fire: 'fireball', water: 'waterlash', air: 'vortex', earth: 'stonehit', wild: 'arachbomb',
    frost: 'icecone', electric: 'shockstrike', normality: 'protoray', distortion: 'chaosblast' };
  const registry = createGameEffects();
  for (const [element, skillId] of Object.entries(skills)) {
    const prefix = `magic.conjurador.${element}`;
    assert.equal(planCastSound(skillId, registry).id, `${prefix}.cast`);
    assert.ok(planCombatSounds({ skillId, from: 10, to: 8 }, new Map(), registry)
      .some(cue => cue.id === `${prefix}.impact`));
    for (const part of ['cast', 'travel', 'impact']) assert.ok(SOUND_CATALOG[`${prefix}.${part}`]?.synth.length);
  }
  assert.equal(planCastSound('familiar_wild', registry).special, 'combat.summon');
  assert.equal(planCastSound('unknown', registry).id, 'combat.shield');
  assert.deepEqual(planCombatSounds({}, new Map(), registry), []);
  assert.deepEqual(planCombatSounds({ detail: 'Ada · Sobremarcha +1' }, new Map(), registry).map(cue => cue.id),
    ['magic.detail.drive']);
});

test('los ataques básicos de tajo pesado usan el sonido de corte', () => {
  const registry = createGameEffects();
  const event = { sourceId: 'p', targetId: 'e', skillId: 'hit', from: 10, to: 7 };
  const units = new Map([['e', { x: 3, y: 2 }]]);
  for (const weapon of ['espadon', 'hacha_guerra', 'cuchilla_verdugo', 'cuchilla_demolicion']) {
    units.set('p', { kind: 'hero', grip: 'two_hand', config: { weapon }, x: 2, y: 2 });
    assert.deepEqual(planCombatSounds(event, units, registry).map(cue => cue.id),
      ['combat.swing', 'combat.cut'], weapon);
  }
});

test('las dos minas y la torreta suenan a mecanismo al colocarlas', () => {
  const registry = createGameEffects();
  for (const skillId of ['enContact', 'enProximity', 'turret']) {
    assert.deepEqual(planCastSound(skillId, registry), {
      id: 'magic.encantador.cast', special: 'magic.detail.device'
    }, skillId);
  }
  assert.equal(planCastSound('enGrenade', registry).special, 'combat.explosion');
  assert.equal(planCastSound('familiar_fire', registry).special, 'combat.summon');
});

test('al silenciar no se pide música o ambiente nuevo; al volver se retoma el contexto presente', async () => {
  const { engine, context, requests } = makeEngine();
  const pending = new Set();
  const timers = { setTimeout: run => { pending.add(run); return run; }, clearTimeout: run => pending.delete(run) };
  const ambience = new AmbiencePlayer(engine, { timers, random: () => .5 });
  const music = new MusicDirector(engine);
  engine.configure({ muted: true });
  music.set('screen', { name: 'menu' });
  ambience.enter('cazal-sewers');
  await engine.unlock();
  await settle();
  assert.equal(context.started.length + pending.size + requests.length, 0);
  music.set('outcome', 'victory');
  engine.configure({ muted: false });
  assert.equal(requests.length, 0);
  music.set('outcome', null);
  assert.deepEqual(requests, ['assets/audio/music/menu.mp3']);
  const [drip] = pending;
  pending.delete(drip);
  drip();
  const nextDrip = [...pending].at(-1);
  const before = engine.history.length;
  pending.delete(nextDrip);
  nextDrip();
  assert.equal(engine.history.length, before);
  engine.configure({ ambience: 0 });
  assert.equal(pending.size, 0);
  engine.stopAll();
});
