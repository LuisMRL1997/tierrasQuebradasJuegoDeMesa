import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../../js/audio/index.mjs';
import { createCampaignObserver } from '../../js/audio/campaign-sounds.mjs';
import { SOUND_CATALOG } from '../../js/audio/catalog/index.mjs';
import { AMBIENCES, SCENARIO_AMBIENCE } from '../../js/audio/catalog/ambience.mjs';
import { MUSIC_MAP } from '../../js/audio/catalog/music.mjs';
import { COMBAT_TAIL, planCombatSounds } from '../../js/audio/combat-sounds.mjs';
import { AudioEngine } from '../../js/audio/engine.mjs';
import { connectExploration } from '../../js/audio/exploration-sounds.mjs';
import { familyTracks } from '../../js/audio/music.mjs';
import { createStateObserver } from '../../js/audio/state-sounds.mjs';
import { createPlaybackGuard } from '../../js/combat3d/tile-highlights.mjs';
import { createCombatReplay, MAX_BACKLOG, playSteps } from '../../js/exploration/combat-replay.mjs';
import { collectSpoils } from '../../js/campaign/spoils.mjs';
import { createEventBus } from '../../js/exploration/events.mjs';
import { createFootsteps, heardFrom, STRIDE } from '../../js/exploration/footsteps.mjs';
import { createRecoverableRoomService, restoreRecoverableRoomService } from '../../server/room-checkpoint.mjs';
import { scenarioMaps } from '../../server/scenario-maps.mjs';
import { fakeContext, memoryStorage, settle } from '../helpers/fake-audio.mjs';
import { table } from '../helpers/campaign-room.mjs';

const snapshot = (seq, revision, presented = revision) => ({
  seq, gameRevision: revision, presentation: { revision: presented, events: [{ n: revision }], cast: null }
});

function replayer(ready = () => true) {
  const heard = [];
  const shown = [];
  const pending = [];
  const replay = createCombatReplay({
    ready,
    present: (steps, done) => { heard.push(steps.revision); pending.push(done); },
    show: (view, presented) => shown.push([view.seq, presented])
  });
  return { replay, heard, shown, finish: () => pending.shift()() };
}

test('cada acción confirmada se reproduce una vez y en orden', () => {
  const { replay, heard, shown, finish } = replayer();
  replay.accept(snapshot(1, 1));
  replay.accept(snapshot(2, 2));
  replay.accept(snapshot(3, 3));
  replay.accept(snapshot(3, 3));
  assert.deepEqual(heard, [2]);
  finish();
  finish();
  // Un cambio de sala sin acción de juego reenvía la presentación anterior.
  replay.accept(snapshot(4, 3));
  assert.deepEqual(heard, [2, 3]);
  assert.deepEqual(shown, [[1, false], [2, true], [3, true], [4, false]]);
});

test('ni la primera instantánea ni la de una reconexión reproducen acciones antiguas', () => {
  const { replay, heard } = replayer();
  replay.accept(snapshot(5, 5));
  replay.reset();
  replay.accept(snapshot(9, 8));
  assert.deepEqual(heard, []);
});

test('un retraso grande salta al estado actual y sin tablero 3D no se reproduce', () => {
  const late = replayer();
  late.replay.accept(snapshot(0, 0));
  for (let n = 1; n <= MAX_BACKLOG + 2; n++) late.replay.accept(snapshot(n, n));
  late.finish();
  assert.deepEqual(late.heard, [1]);
  assert.equal(late.shown.at(-1)[0], MAX_BACKLOG + 2);
  const flat = replayer(() => false);
  flat.replay.accept(snapshot(1, 1));
  flat.replay.accept(snapshot(2, 2));
  assert.deepEqual(flat.heard, []);
});

test('el servidor presenta las acciones admitidas, no las rechazadas, y no las guarda', () => {
  const options = { rulesVersion: 'test', makeSeed: () => 'semilla' };
  const service = createRecoverableRoomService(options);
  const room = table(service);
  room.toStreet();
  const street = scenarioMaps()['cazal-streets'];
  const ambush = street.interactions.find(item => item.kind === 'encounter' && item.encounter);
  assert.equal(room.interact(1, ambush.id).accepted, true);
  const before = room.snapshot().presentation;
  const owner = room.snapshot().actorId === 'p0' ? 1 : 2;
  assert.equal(room.act(3 - owner, { kind: 'endTurn' }).accepted, false);
  assert.equal(room.act(owner, { kind: 'act', action: 'move', target: { x: 99, y: 99 }, choices: {} }).accepted, false);
  assert.deepEqual(room.snapshot().presentation, before);
  assert.equal(room.act(owner, { kind: 'endTurn' }).accepted, true);
  const { presentation, gameRevision } = room.snapshot();
  assert.equal(presentation.revision, gameRevision);
  assert.ok(presentation.events.length);
  const restored = restoreRecoverableRoomService(JSON.parse(JSON.stringify(service.checkpoint())), options);
  assert.equal(restored.snapshot('s1', room.roomId()).snapshot.presentation, undefined);
});

test('los estados aplicados y los bloqueos tienen su propio sonido', () => {
  const units = new Map([['a', { id: 'a', x: 0, y: 0 }], ['b', { id: 'b', x: 1, y: 0 }]]);
  const hit = { action: 'Golpe', sourceId: 'a', targetId: 'b', from: 9, to: 7, x: 1, y: 0 };
  const ids = detail => planCombatSounds({ ...hit, detail }, units).map(cue => cue.id);
  assert.ok(ids('b queda envenenado').includes('combat.status'));
  assert.ok(ids('b bloquea parte del daño').includes('combat.block'));
  assert.ok(!ids('').some(id => id === 'combat.status' || id === 'combat.block'));
});

test('con acciones reproducidas la comparación de estados solo añade invocaciones', () => {
  const played = [];
  const observer = createStateObserver(id => played.push(id));
  const state = { phase: 'battle', party: [{ id: 'p0', hp: 10 }], enemies: [{ id: 'e0', hp: 5 }], fam: [] };
  observer.observe(state, { id: 'online', combat: 'summons' });
  observer.observe({ ...state, enemies: [{ id: 'e0', hp: 0 }], fam: [{ id: 'f', hp: 3 }] },
    { id: 'online', combat: 'summons' });
  assert.deepEqual(played, ['combat.summon']);
});

const game = (patch = {}, exploration = {}) => ({
  gold: 10, party: [{ id: 'p0', inventory: {} }], wallets: {}, containers: {},
  exploration: { quests: {}, items: [], unlocked: [], encounters: [], discovered: [], visited: [], ...exploration },
  ...patch
});

test('la campaña solo suena con cambios confirmados y no repite al volver a recibirlos', () => {
  const played = [];
  const observer = createCampaignObserver(id => played.push(id));
  observer.observe(game(), { id: 'online' });
  const after = game({
    containers: { dump: { loot: { category: 'item', key: 'bread' } } },
    party: [{ id: 'p0', inventory: { bread: 1 } }], spoils: { pelea: { xp: 100 } }
  }, { quests: { limpieza: 'accepted' }, unlocked: ['puerta'], pingCount: 1, discovered: ['mercado'] });
  observer.observe(after, { id: 'online' });
  observer.observe(after, { id: 'online' });
  assert.deepEqual(played.sort(), ['campaign.discover', 'campaign.food', 'campaign.ping', 'campaign.quest',
    'campaign.search', 'campaign.unlock', 'campaign.xp']);
  for (const id of played) assert.ok(SOUND_CATALOG[id], id);
  played.length = 0;
  observer.reset();
  observer.observe(game({ gold: 99 }), { id: 'online' });
  assert.deepEqual(played, []);
});

test('comprar, cobrar monedas y empezar un combate suenan cada uno a lo suyo', () => {
  const played = [];
  const observer = createCampaignObserver(id => played.push(id));
  observer.observe(game());
  observer.observe(game({ gold: 8, party: [{ id: 'p0', inventory: { knife: 1 } }] }));
  assert.deepEqual(played.splice(0), ['campaign.trade']);
  observer.observe(game({ gold: 12, party: [{ id: 'p0', inventory: { knife: 1 } }] }));
  assert.deepEqual(played.splice(0), ['campaign.coins']);
  observer.observe(game({ gold: 12 }, { combat: {} }));
  observer.observe(game({ gold: 30 }, { combat: {} }));
  assert.deepEqual(played, ['campaign.encounter']);
});

test('los pasos ajenos cuentan zancadas, ignoran saltos y se sitúan respecto a la cámara', () => {
  const steps = createFootsteps();
  assert.equal(steps.track('a', { x: 0, z: 0 }), false);
  assert.equal(steps.track('a', { x: STRIDE, z: 0 }), true);
  assert.equal(steps.track('a', { x: 30, z: 0 }), false);
  const turned = heardFrom({ x: 1, z: 1 }, { x: 3, z: 1 }, Math.PI);
  assert.ok(Math.abs(turned.x + 2) < 1e-9 && Math.abs(turned.z) < 1e-9);
});

test('los pasos ajenos se limitan en número y distancia, y dependen de la superficie', () => {
  const events = createEventBus();
  const played = [];
  const ends = [];
  connectExploration(events, {
    play: (id, options) => { const voice = { id }; played.push([id, options]); ends.push(() => options.onEnd(voice)); return voice; },
    ambience: {}, music: {}
  });
  const step = (x, run = false) => events.emit('footstep', { surface: 'metal', run, x, z: 0 });
  step(40);
  for (let n = 0; n < 5; n++) step(2, true);
  assert.equal(played.length, 3);
  assert.equal(played[0][0], 'step.metal');
  assert.deepEqual(played[0][1].listener, { x: 0, z: 0 });
});

test('un canal en silencio no crea voces', async () => {
  const context = fakeContext();
  const engine = new AudioEngine({ createContext: () => context, catalog: SOUND_CATALOG, storage: memoryStorage() });
  await engine.unlock();
  await settle();
  engine.configure({ sfx: 0 });
  assert.equal(engine.play('step.stone'), null);
  assert.equal(context.started.length, 0);
});

test('Cazal tiene ambientes propios y el Zahorí cae en la familia de su clase', () => {
  assert.notEqual(SCENARIO_AMBIENCE['cazal-sewers'], SCENARIO_AMBIENCE['cazal-mafia-house']);
  for (const preset of Object.values(AMBIENCES)) {
    for (const id of [...preset.loops, ...preset.scatter.map(item => item[0])]) assert.ok(SOUND_CATALOG[id], id);
  }
  assert.deepEqual(familyTracks(MUSIC_MAP, 'combat', 'conjurador', 'fire'),
    ['music.class.conjurador.fire.combat', 'music.class.conjurador.combat']);
  for (const track of familyTracks(MUSIC_MAP, 'combat', 'conjurador', 'fire')) assert.ok(SOUND_CATALOG[track]);
});

test('actuar durante la reproducción la corta y muestra la situación más reciente', () => {
  const shown = [];
  let cancelled = 0;
  const replay = createCombatReplay({
    present: () => () => { cancelled++; }, show: (view, presented) => shown.push([view.seq, presented])
  });
  replay.accept(snapshot(1, 1));
  replay.accept(snapshot(2, 2));
  replay.accept(snapshot(3, 3));
  replay.skip();
  assert.equal(cancelled, 1);
  assert.equal(replay.playing, false);
  assert.deepEqual(shown.at(-1), [3, true]);
});

test('la reproducción omite anotaciones sin efecto y se puede interrumpir', () => {
  const played = [];
  const queue = [];
  const timers = { setTimeout: run => queue.push(run), clearTimeout: () => { queue.length = 0; } };
  const scene = { play: event => played.push(event.n), cast: () => played.push('cast') };
  let finished = 0;
  const events = [{ n: 1, from: 3 }, { n: 2 }, { n: 3, detail: 'b esquiva' }];
  playSteps({ events, cast: {} }, { scene, still: false, timers }, () => finished++);
  while (queue.length) queue.shift()();
  assert.deepEqual(played, ['cast', 1, 3]);
  assert.equal(finished, 1);
  playSteps({ events }, { scene, still: true, timers }, () => finished++)();
  assert.equal(queue.length, 0);
  assert.equal(finished, 1);
});

test('el golpe que cierra el combate termina de sonar antes de cerrar la pantalla', () => {
  const units = new Map([['a', { id: 'a', x: 0, y: 0 }], ['b', { id: 'b', x: 1, y: 0 }]]);
  const blow = { action: 'Golpe', sourceId: 'a', targetId: 'b', from: 4, to: 0, x: 1, y: 0 };
  for (const cue of planCombatSounds(blow, units)) assert.ok(cue.at < COMBAT_TAIL, cue.id);
  for (const still of [true, false]) {
    const waits = [];
    let finished = 0;
    const queue = [];
    const timers = { setTimeout: (run, ms) => { waits.push(ms); queue.push(run); }, clearTimeout: () => {} };
    playSteps({ events: [blow] }, { scene: { play: () => {} }, still, closing: true, timers }, () => finished++);
    queue.shift()();
    assert.equal(finished, 0);
    assert.equal(waits.at(-1), COMBAT_TAIL * 1000);
    queue.shift()();
    assert.equal(finished, 1);
  }
});

test('la reproducción recibe la instantánea para saber si cierra el combate', () => {
  const seen = [];
  const replay = createCombatReplay({ present: (steps, done, view) => seen.push(view.seq), show: () => {} });
  replay.accept(snapshot(1, 1));
  replay.accept(snapshot(2, 2));
  assert.deepEqual(seen, [2]);
});

for (const still of [false, true]) {
  test(`un clic en el tablero salta la reproducción ${still ? 'solo sonora' : 'animada'} sin elegir casilla`, () => {
    const shown = [];
    const calls = [];
    const guard = createPlaybackGuard();
    const scene = { play: (event, { onPick }) => guard.hold(onPick), skip: () => calls.push('skip') };
    const timers = { setTimeout: () => 1, clearTimeout: () => calls.push('clear') };
    const replay = createCombatReplay({
      present: (steps, done) => playSteps(steps, { scene, still, onSkip: () => replay.skip(), timers }, done),
      show: view => { guard.release(); shown.push(view.seq); }
    });
    const click = dragged => guard.click({ dragged, select: () => calls.push('select') });
    replay.accept(snapshot(1, 1));
    replay.accept({ ...snapshot(2, 2), presentation: { revision: 2, events: [{ from: 3 }] } });
    click(true);
    assert.equal(replay.playing, true);
    click(false);
    assert.equal(replay.playing, false);
    assert.deepEqual(calls, ['clear', 'skip']);
    assert.deepEqual(shown, [1, 2]);
    click(false);
    assert.equal(calls.at(-1), 'select');
  });
}

test('pulsar un enemigo lejano presenta la arrojadiza lanzada, no «Mover»', () => {
  const service = createRecoverableRoomService({ rulesVersion: 'test', makeSeed: () => 'semilla' });
  const room = table(service);
  room.toStreet();
  const ambush = scenarioMaps()['cazal-streets'].interactions.find(item => item.kind === 'encounter' && item.encounter);
  room.interact(1, ambush.id);
  let events;
  for (let turn = 0; turn < 20 && !events; turn++) {
    const { actorId, game: state } = room.snapshot();
    const player = Number(actorId.slice(1)) + 1;
    const hero = state.party.find(unit => unit.id === actorId);
    const far = state.enemies.filter(foe => foe.hp > 0 && Math.abs(foe.x - hero.x) + Math.abs(foe.y - hero.y) > 1);
    if (far.some(({ x, y }) => room.act(player, { kind: 'act', action: 'move', target: { x, y }, choices: {} }).accepted &&
      room.snapshot().presentation.events.some(event => event.target && event.skillId !== 'move'))) {
      events = room.snapshot().presentation.events;
    } else room.act(player, { kind: 'endTurn' });
  }
  assert.ok(events, 'ningún héroe llegó a lanzar');
  const hit = events.find(event => event.sourceId && event.targetId?.startsWith('e'));
  assert.match(hit.skillId, /^throw/);
  assert.notEqual(hit.action, 'Mover');
  const units = new Map([[hit.sourceId, { id: hit.sourceId, x: 0, y: 0 }], [hit.targetId, { id: hit.targetId, x: 3, y: 0 }]]);
  assert.ok(planCombatSounds(hit, units).some(cue => cue.id === 'combat.throw'));
});

test('la experiencia de una victoria en campaña suena al volver del combate', () => {
  const played = [];
  const observer = createCampaignObserver(id => played.push(id));
  const state = game({ party: [{ id: 'p0', level: 1, inventory: {} }] });
  observer.observe(state, { id: 'online' });
  observer.observe({ ...state, exploration: { ...state.exploration, combat: {} } }, { id: 'online' });
  const won = structuredClone(state);
  assert.equal(collectSpoils(won, { encounterId: 'pelea', goldBefore: won.gold }), true);
  played.length = 0;
  observer.observe(won, { id: 'online' });
  observer.observe(won, { id: 'online' });
  assert.deepEqual(played, ['campaign.xp']);
});
