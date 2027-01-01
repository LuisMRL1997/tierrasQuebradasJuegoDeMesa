import test from 'node:test';
import assert from 'node:assert/strict';
import { SOUND_CATALOG } from '../../js/audio/catalog/index.mjs';
import { planCombatSounds } from '../../js/audio/combat-sounds.mjs';
import { createAudio } from '../../js/audio/index.mjs';
import { createInOverlay } from '../../js/exploration/combat-overlay.mjs';
import { createStateObserver } from '../../js/audio/state-sounds.mjs';
import { IMPACT_AT } from '../../js/vfx3d/timeline.mjs';
import { AmbiencePlayer } from '../../js/audio/ambience.mjs';
import { AudioEngine } from '../../js/audio/engine.mjs';
import { CombatPlayback } from '../../js/combat/playback.mjs';
import { createCharacterEvents } from '../../js/ui/character-events.mjs';
import { fakeContext, memoryStorage, settle } from '../helpers/fake-audio.mjs';

const units = new Map([
  ['a', { id: 'a', kind: 'character', grip: 'bow', ranged: true, x: 0, y: 0 }],
  ['b', { id: 'b', kind: 'character', x: 4, y: 0 }]
]);
const shot = { action: 'Ataque básico', sourceId: 'a', targetId: 'b', from: 9, to: 4, x: 4, y: 0 };

test('una mina de proximidad que alcanza a varios enemigos no repite la colocación', () => {
  const hero = { ...units.get('a'), hp: 10 };
  const enemies = [
    { ...units.get('b'), hp: 9 }, { id: 'c', hp: 9, x: 5, y: 1 }, { id: 'd', hp: 9, x: 5, y: 0 }
  ];
  const state = { party: [hero], enemies, fam: [] };
  const recorder = new CombatPlayback();
  recorder.begin(state, hero, 'Mina de proximidad', 'enProximity');
  for (const enemy of enemies) {
    const before = enemy.hp;
    if (enemy.id !== 'd') enemy.hp -= 4;
    recorder.impact(state, enemy, before, hero);
  }
  const hits = recorder.finish(state);
  assert.deepEqual(hits.map(hit => [hit.targetId, hit.to - hit.from]), [['b', -4], ['c', -4], ['d', 0]]);
  const combatUnits = new Map([hero, ...enemies].map(unit => [unit.id, unit]));
  for (const [index, hit] of hits.entries()) {
    const enemy = enemies[index];
    assert.deepEqual(planCombatSounds(hit, combatUnits), [
      { id: 'combat.explosion', at: IMPACT_AT, volume: 1, position: { x: enemy.x, z: enemy.y } }
    ]);
  }
});

test('el impacto de un proyectil suena al alcanzar el objetivo, no al confirmar el ataque', () => {
  const cues = planCombatSounds(shot, units);
  assert.equal(cues.find(cue => cue.id === 'combat.bow').at, 0);
  assert.equal(cues.find(cue => cue.id === 'combat.impact').at, IMPACT_AT);
  assert.deepEqual(cues.find(cue => cue.id === 'combat.impact').position, { x: 4, z: 0 });
  assert.ok(planCombatSounds({ ...shot, to: 0 }, units).find(cue => cue.id === 'combat.death').at > IMPACT_AT);
});

test('las habilidades de clase usan la familia mágica de su clase y todo sonido existe', () => {
  const skills = { arcanista: 'arcanista', barbaro: 'barbaro', aruspice: 'aruspice', conjurador: 'conjurador',
    evocador: 'evocador', encantador: 'encantador', mistico: 'mistico' };
  for (const cls of Object.values(skills)) {
    for (const stage of ['cast', 'travel', 'impact']) assert.ok(SOUND_CATALOG[`magic.${cls}.${stage}`]);
  }
  const cues = planCombatSounds({ ...shot, action: 'Habilidad', skillId: 'radPrayer', from: 4, to: 8 }, units);
  assert.ok(cues.some(cue => cue.id.startsWith('magic.aruspice.')), cues.map(cue => cue.id).join());
  for (const cue of cues) assert.ok(SOUND_CATALOG[cue.id], cue.id);
});

const state = (patch = {}) => ({
  stage: 0, phase: 'battle', order: ['p0', 'e0'], active: 0, gold: 0,
  party: [{ id: 'p0', hp: 10, level: 1 }], enemies: [{ id: 'e0', hp: 5 }], fam: [], ...patch
});

test('una instantánea repetida, una recarga o una reconexión no repiten sonidos', () => {
  const heard = [];
  const observer = createStateObserver(id => heard.push(id));
  const hurt = state({ enemies: [{ id: 'e0', hp: 2 }] });
  observer.observe(state(), { id: 'online', seq: 1, combat: true });
  observer.observe(hurt, { id: 'online', seq: 2, combat: true });
  observer.observe(hurt, { id: 'online', seq: 2, combat: true });
  assert.deepEqual(heard, ['combat.damage']);
  observer.reset();
  observer.observe(state({ enemies: [{ id: 'e0', hp: 0 }] }), { id: 'online', seq: 3, combat: true });
  observer.observe(state({ enemies: [{ id: 'e0', hp: 5 }] }), { id: 'online', seq: 30, combat: true });
  assert.deepEqual(heard, ['combat.damage']);
});

test('turno, subida de nivel, recompensa y final del combate suenan una vez', () => {
  const heard = [];
  const observer = createStateObserver(id => heard.push(id));
  observer.observe(state({ active: 1 }));
  observer.observe(state());
  observer.observe(state({ phase: 'victory', gold: 20, party: [{ id: 'p0', hp: 10, level: 2 }] }));
  assert.deepEqual(heard, ['ui.turn', 'ui.levelup', 'ui.reward', 'combat.victory', 'ui.combatend']);
});

test('el combate fija una sola música y al cerrar la pantalla se retira', () => {
  const layers = {};
  const audio = createAudio({}, {
    engine: { play: () => null, catalog: SOUND_CATALOG },
    music: { set: (layer, value) => { layers[layer] = value; } },
    ambience: { enter() {} }
  });
  audio.observer().observe(state(), { id: 'local' });
  assert.equal(layers.combat.boss, false);
  audio.closed('tqExploreCombat');
  assert.equal(layers.combat, null);
});

test('confirmar, cancelar o fallar en el creador de sala restaura el tema del menú', async () => {
  const engine = new AudioEngine({ catalog: SOUND_CATALOG, createContext: fakeContext,
    storage: memoryStorage, fetcher: async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }) });
  const audio = createAudio({}, { engine });
  await engine.unlock();
  audio.music.showScreen({ name: 'menu' });
  const sheet = { cls: 'arcanista' };
  for (const result of [sheet, null, new Error('falló el creador')]) {
    const frame = {
      classList: { add() {} }, focus() {}, addEventListener() {}, remove() {},
      contentWindow: { tqRoomCreator: { async start() {
        audio.music.showScreen({ name: 'creator', cls: sheet.cls });
        assert.equal(audio.music.track, 'music.class.arcanista.exploration');
        if (result instanceof Error) throw result;
        return result;
      } } }
    };
    const host = { ownerDocument: { createElement: () => frame, defaultView: { tqAudio: audio } }, append() {} };
    const editing = createInOverlay(host, { hero: sheet });
    if (result instanceof Error) await assert.rejects(editing, result);
    else assert.equal(await editing, result);
    assert.equal(audio.music.track, 'music.menu');
  }
  engine.stopAll();
});

test('el desenlace toma prioridad antes de retirar el combate, sin cargar la pista intermedia', async () => {
  const context = fakeContext();
  const requested = [];
  const engine = new AudioEngine({
    catalog: SOUND_CATALOG, createContext: () => context, storage: () => memoryStorage(),
    fetcher: async url => {
      requested.push(url);
      return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) };
    }
  });
  const audio = createAudio({}, { engine });
  await engine.unlock();
  const observer = audio.observer();
  observer.observe(state());
  audio.music.set('scenario', { id: 'cazal-mafia-house' });
  observer.observe(state({ phase: 'victory' }));
  observer.observe(state({ phase: 'victory' }));
  await settle();
  assert.equal(audio.music.track, 'music.victory');
  assert.equal(audio.music.voice.loop, false);
  observer.observe(state());
  assert.equal(audio.music.track, 'music.combat.default');
  assert.deepEqual(requested, ['assets/audio/music/combat-default.mp3', 'assets/audio/music/victory.mp3']);
  engine.stopAll();
});

test('dos clientes eligen música local sin depender del turno ni de los eventos anteriores', async () => {
  const local = cls => ({ id: cls, cls, hp: 10, max: 10 });
  const game = state({ party: [local('barbaro'), local('mistico')] });
  const clients = game.party.map(hero => {
    const storage = memoryStorage();
    const engine = new AudioEngine({ catalog: SOUND_CATALOG, createContext: fakeContext,
      storage: () => storage, fetcher: async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }) });
    const audio = createAudio({}, { engine });
    return { audio, observer: audio.observer({ heroId: hero.id }) };
  });
  for (const { audio, observer } of clients) {
    await audio.engine.unlock();
    audio.engine.configure({ musicMode: 'class' });
    observer.observe(game, { id: 'online' });
    const voice = audio.music.voice;
    observer.observe({ ...game, active: 1 }, { id: 'online' });
    assert.equal(audio.music.voice, voice);
  }
  assert.deepEqual(clients.map(({ audio }) => audio.engine.history), [
    ['music.class.barbaro.combat'], ['music.class.mistico.combat']
  ]);
  clients[1].audio.engine.configure({ musicMode: 'contextual' });
  assert.equal(clients[1].audio.music.track, 'music.combat.default');
  assert.equal(clients[0].audio.music.track, 'music.class.barbaro.combat');
  for (const { audio } of clients) audio.engine.stopAll();
});

test('la armadura rota, la reparación y el aprendizaje se oyen con los campos reales del estado', () => {
  const broken = { action: 'Ataque básico', detail: 'Ada · armadura rota.', sourceId: 'a' };
  assert.deepEqual(planCombatSounds(broken, units).map(cue => cue.id), ['combat.armorbreak']);
  assert.ok(planCombatSounds({ action: 'Reparar armadura', sourceId: 'a' }, units).some(cue => cue.id === 'combat.repair'));
  const heard = [];
  const observer = createStateObserver(id => heard.push(id));
  const hero = patch => state({ phase: 'camp', party: [{ id: 'p0', hp: 10, level: 1, armorDur: 2, learned: {}, ...patch }] });
  observer.observe(hero());
  observer.observe(hero({ learned: { radPrayer: 1 } }));
  observer.observe(hero({ learned: { radPrayer: 1 }, armorDur: 0 }), { combat: true });
  assert.deepEqual(heard, ['ui.learn', 'combat.armorbreak']);
});

test('al volver del combate compartido el mapa no repite la recompensa ya anunciada por el tablero', () => {
  const heard = [];
  const audio = createAudio({}, {
    engine: { play: id => { heard.push(id); }, catalog: SOUND_CATALOG },
    music: { set() {} },
    ambience: { enter() {} }
  });
  const exploring = audio.observer();
  const online = { id: 'online' };
  const won = state({ phase: 'victory', gold: 20, party: [{ id: 'p0', hp: 10, level: 2 }] });
  exploring.follow(state({ phase: 'camp' }), online);
  exploring.follow(state(), online);
  exploring.follow(won, online);
  assert.deepEqual(heard, []);
  exploring.follow({ ...won, gold: 35 }, online);
  assert.deepEqual(heard, ['ui.reward']);
});

test('teletransportarse sin perder PS suena a magia y caminar suena a pasos', () => {
  const moved = { action: 'Movimiento', sourceId: 'a', targetId: 'a', from: 9, to: 9, moved: true,
    fromX: 0, fromY: 0, x: 3, y: 0 };
  const ids = event => planCombatSounds(event, units).map(cue => cue.id);
  assert.deepEqual(ids({ ...moved, skillId: 'move' }), ['step.stone', 'step.stone']);
  assert.deepEqual(ids(moved), ['step.stone', 'step.stone']);
  for (const jump of [{ ...moved, skillId: 'acTeleport' }, { ...moved, x: 7 }]) {
    assert.ok(ids(jump).includes('magic.arcanista.cast'), ids(jump).join());
    assert.ok(!ids(jump).includes('step.stone'), ids(jump).join());
  }
});

test('los sonidos de combate terminados o cortados no quedan retenidos', async () => {
  const storage = memoryStorage();
  const engine = new AudioEngine({ catalog: SOUND_CATALOG, createContext: fakeContext, storage: () => storage });
  await engine.unlock();
  const audio = createAudio({}, { engine, music: { set() {} }, ambience: { enter() {} } });
  audio.combat(shot, units);
  assert.ok(audio.pendingCombatVoices > 0);
  for (const source of engine.context.sources) source.onended?.();
  assert.equal(audio.pendingCombatVoices, 0);
  audio.combat(shot, units);
  engine.stopAll();
  assert.equal(audio.pendingCombatVoices, 0);
  audio.combat(shot, units);
  audio.cancelCombat();
  assert.equal(audio.pendingCombatVoices, 0);
  assert.equal(engine.voices.size, 0);
});

test('aprender una habilidad o un talento desde la gestión suena, y al crear el héroe no', () => {
  const heard = [];
  const observer = createStateObserver(id => heard.push(id));
  const hero = { id: 'p0', level: 1, learned: {}, talents: [] };
  const game = { phase: 'camp', party: [hero] };
  const buttons = {
    '[data-wisdom]': [{ dataset: { wisdom: 'p0,laser,1' } }],
    '[data-talent]': [{ dataset: { talent: 'p0,acJump' } }]
  };
  const events = createCharacterEvents({
    picker: {},
    actions: {
      changeSkill: () => (hero.learned.laser = 1, true),
      changeTalent: () => (hero.talents.push('acJump'), true)
    },
    getDocument: () => ({ querySelectorAll: selector => buttons[selector] ?? [], querySelector: () => null }),
    getDraft: () => [hero], getState: () => game,
    save() {}, camp() {}, setup() {}, observe: () => observer.observe(game, { id: 'slot' })
  });
  events.bindWisdom(false);
  events.bindTalents(false);
  buttons['[data-wisdom]'][0].onclick();
  buttons['[data-talent]'][0].onclick();
  assert.deepEqual(heard, ['ui.learn', 'ui.learn']);
  events.bindWisdom(true);
  buttons['[data-wisdom]'][0].onclick();
  assert.deepEqual(heard, ['ui.learn', 'ui.learn']);
});

test('un Mover largo, como con Estampida, suena a pasos y no a magia', () => {
  const run = { action: 'Estampida · Mover', skillId: 'move', sourceId: 'a', targetId: 'a', from: 9, to: 9,
    moved: true, fromX: 0, fromY: 0, x: 7, y: 0 };
  assert.deepEqual(planCombatSounds(run, units).map(cue => cue.id), ['step.stone', 'step.stone']);
});

test('el audio no consume el azar de la partida: ni ruido, ni tono, ni ambientación', async t => {
  const game = t.mock.method(Math, 'random');
  const storage = memoryStorage();
  const engine = new AudioEngine({
    catalog: SOUND_CATALOG, createContext: fakeContext, storage: () => storage,
    fetcher: async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })
  });
  await engine.unlock();
  for (const id of Object.keys(SOUND_CATALOG)) engine.play(id)?.stop();
  new AmbiencePlayer(engine, { timers: { setTimeout: () => 0, clearTimeout() {} } }).enter('cazal-streets');
  await settle();
  assert.equal(game.mock.callCount(), 0);
});
