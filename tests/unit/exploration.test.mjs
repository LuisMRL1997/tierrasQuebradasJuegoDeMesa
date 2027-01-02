import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { createAdventureStore } from '../../js/exploration/adventure-store.mjs';
import { battleOutcome, checkEncounter, DEMO_CAMPAIGN } from '../../js/exploration/campaign.mjs';
import { applyEffects, meets } from '../../js/exploration/conditions.mjs';
import { planDeployment, MIN_SEPARATION } from '../../js/exploration/deployment.mjs';
import { createEncounterRunner, prepareEncounter, settle } from '../../js/exploration/encounter.mjs';
import { createEventBus } from '../../js/exploration/events.mjs';
import { advance, clearLine, findPath, planWalk, SPACING, targetAt } from '../../js/exploration/path.mjs';
import { beginCombat, createState, endCombat, join, leave, MAX_PARTICIPANTS, move, parseState, setConnected, travel }
  from '../../js/exploration/state.mjs';
import { available, choose, discover, nearbyAmbush, open, pass, visible } from '../../js/exploration/story.mjs';
import { composeBattle } from '../../js/scenarios3d/battle-composition.mjs';
import { withRegion } from '../../js/scenarios3d/battle-region.mjs';
import { createWalker } from '../../js/scenarios3d/collision.mjs';
import { validateMap } from '../../js/scenarios3d/schema.mjs';
import { SaveRepository } from '../../js/storage/saves.mjs';

const read = name => JSON.parse(fs.readFileSync(new URL(`../../assets/scenarios/${name}.json`, import.meta.url)));
const load = name => validateMap(read(name));
const MAPS_IDS = ['alveric-office', 'cazal-streets', 'cazal-warehouse', 'academy-classroom', 'shipwreck-beach', 'desert-outpost'];
const group = () => ['Ada', 'Luz', 'Ena'].reduce(
  (state, name, index) => join(state, { id: `p${index + 1}`, name, x: index, z: 0, rotation: 0 }),
  createState('cazal-streets'));

test('conditions and effects read and change only the logical state', () => {
  const state = applyEffects(createState('a'), ['set:visto', 'give:llave', 'unlock:a/puerta', 'quest:q:accepted']);
  assert.ok(meets(state, ['flag:visto', 'item:llave', 'quest:q:accepted', '!quest:q:done']));
  assert.ok(!meets(state, ['encounter:x']));
  const done = applyEffects(state, ['quest:q:done']);
  assert.equal(applyEffects(done, ['quest:q:accepted']).quests.q, 'done');
  assert.deepEqual(createState('a').flags, []);
});

test('participants join, move, leave and reconnect where they were', () => {
  let state = move(group(), 'p2', { x: 4, z: -1, rotation: 90 });
  state = setConnected(state, 'p2', false);
  state = setConnected(state, 'p2', true);
  assert.deepEqual([state.participants[1].x, state.participants[1].z], [4, -1]);
  assert.equal(leave(state, 'p1').controlled, 'p2');
  const full = join(state, { id: 'p4', name: 'D', x: 0, z: 0, rotation: 0 });
  assert.equal(full.participants.length, MAX_PARTICIPANTS);
  assert.throws(() => join(full, { id: 'p5', name: 'E', x: 0, z: 0, rotation: 0 }));
});

test('saved exploration state is versioned, plain and validated', () => {
  const state = travel(group(), 'alveric-office', []);
  assert.deepEqual(parseState(JSON.stringify(state)), state);
  assert.throws(() => parseState('{'));
  assert.throws(() => parseState(JSON.stringify({ ...state, version: 99 })));
});

test('winning marks the encounter; losing leaves it pending; both restore positions', () => {
  const start = group();
  const fighting = beginCombat(start, 'e', [{ ref: 'p1', returnTo: { x: 0, z: 0 } }]);
  assert.ok(fighting.combat);
  for (const won of [true, false]) {
    const after = endCombat(fighting, won);
    assert.equal(after.combat, null);
    assert.deepEqual(after.encounters, won ? ['e'] : []);
    assert.equal(after.participants[0].x, start.participants[0].x);
  }
});

test('un acecho oculto dentro del radio solicita comprobación sin descubrirse en el cliente', () => {
  const map = load('cazal-streets');
  const state = createState(map.id);
  const ambush = map.interactions.find(item => item.id === 'acecho');
  const inside = { x: 1.9, z: 1.4 };
  assert.equal(nearbyAmbush(state, map, inside), ambush);
  assert.equal(visible(state, map, ambush), false);
  assert.equal(nearbyAmbush(state, map, { x: 1.9, z: 2.75 }), null);
  assert.equal(nearbyAmbush({ ...state, encounters: [ambush.encounter] }, map, inside), null);
});

test('shipped exploration maps are valid, connected and start on free ground', () => {
  for (const id of MAPS_IDS) {
    const map = load(id);
    for (const link of map.transitions.filter(item => item.target)) {
      const target = load(link.target);
      assert.ok(target.spawns.some(spawn => spawn.id === link.spawn), `${id} -> ${link.target}/${link.spawn}`);
    }
    const walker = createWalker(map);
    for (const spawn of map.spawns) assert.ok(walker.free(spawn.x, spawn.z), `${id}/${spawn.id}`);
    for (const zone of map.combatRegions) assert.ok(withRegion(map, zone.id).combat);
  }
});

test('dialogue offers the quest once and records acceptance', () => {
  const map = load('alveric-office');
  const alveric = map.interactions.find(item => item.id === 'hablar-alveric');
  const first = open(createState(map.id), map, alveric);
  const accept = first.page.options.find(option => option.text === 'Aceptamos el encargo.');
  const accepted = choose(first.state, alveric, accept);
  assert.equal(accepted.state.quests['nino-desaparecido'], 'accepted');
  const again = open(accepted.state, map, alveric);
  assert.ok(!again.page.options.some(option => option.text === accept.text));
});

test('hidden clues are discovered by proximity and pickups disappear once taken', () => {
  const streets = load('cazal-streets');
  const clue = streets.interactions.find(item => item.id === 'nota-barriles');
  let state = createState(streets.id);
  assert.ok(!visible(state, streets, clue));
  state = discover(state, streets, { x: clue.x, z: clue.z }).state;
  assert.ok(visible(state, streets, clue));
  assert.deepEqual(open(state, streets, clue).state.items, ['nota-con-hollin']);
  const academy = load('academy-classroom');
  const book = academy.interactions.find(item => item.id === 'cuaderno');
  const taken = open(createState(academy.id), academy, book).state;
  assert.ok(!available(taken, academy, book));
});

test('locked transitions stay closed until their conditions hold', () => {
  const map = { id: 'a' };
  const door = { id: 'd', target: 'b', requires: ['item:llave'] };
  assert.equal(pass(createState('a'), map, door).allowed, false);
  const opened = pass(applyEffects(createState('a'), ['give:llave']), map, door);
  assert.equal(opened.allowed, true);
  assert.deepEqual(opened.state.unlocked, ['a/d']);
});

test('deployment is deterministic, on free cells and keeps the party away from enemies', () => {
  const map = load('cazal-streets');
  const participants = [{ ref: 'p1', x: 3, z: 1 }, { ref: 'p2', x: 3, z: 1 }, { ref: 'p3', x: 2, z: 1 }];
  const plan = planDeployment(map, participants, 3);
  assert.deepEqual(planDeployment(map, participants, 3), plan);
  const walls = new Set(plan.obstacles.map(([x, y]) => `${x},${y}`));
  const cells = [...plan.participants.map(item => item.cell), ...plan.enemies];
  assert.equal(new Set(cells.map(cell => `${cell.column},${cell.row}`)).size, 6);
  for (const cell of cells) assert.ok(!walls.has(`${cell.column},${cell.row}`));
  for (const { cell } of plan.participants) {
    for (const enemy of plan.enemies) {
      assert.ok(Math.abs(cell.column - enemy.column) + Math.abs(cell.row - enemy.row) >= MIN_SEPARATION);
    }
  }
  assert.throws(() => planDeployment(load('academy-classroom'), participants, 3), /región/);
});

test('encounters check their conditions before anything changes', () => {
  const map = load('cazal-streets');
  const state = group();
  assert.equal(prepareEncounter(map, state, 'acecho-cazal').scenario, 'cazal-streets');
  assert.throws(() => prepareEncounter(map, state, 'no-existe'));
  assert.throws(() => prepareEncounter(map, { ...state, encounters: ['acecho-cazal'] }, 'acecho-cazal'));
});

test('the explored street keeps its buildings in combat instead of stand-in props', () => {
  const map = load('cazal-streets');
  const walls = map.combat.obstacles.map(({ column, row }) => ({ x: column, y: row }));
  const composed = composeBattle(map, walls);
  assert.equal(composed.tiles.size, 0);
  assert.equal(composed.covered.size, walls.length);
  assert.ok(composed.map.objects.length >= map.objects.length - 1);
  assert.ok(composeBattle(map, []).map.objects.length < composed.map.objects.length);
});

test('story references to unknown encounters and dialogue lines are rejected', () => {
  const map = read('cazal-streets');
  map.encounters = [];
  assert.throws(() => validateMap(map), /encuentro/);
  const office = read('alveric-office');
  office.interactions.find(item => item.nodes).nodes[0].options[0].next = 'nada';
  assert.throws(() => validateMap(office));
});

test('maps may unlock a transition of another map, and only unlock takes a slash', () => {
  const office = read('alveric-office');
  const [option] = office.interactions.find(item => item.nodes).nodes[0].options;
  option.effects = ['unlock:cazal-streets/fabrica', 'unlock:fabrica'];
  assert.doesNotThrow(() => validateMap(office));
  for (const effect of ['unlock:a/', 'unlock:/b', 'unlock:a/b/c', 'set:a/b', 'give:a/b']) {
    option.effects = [effect];
    assert.throws(() => validateMap(office), effect);
  }
});

test('events carry their detail to subscribers', () => {
  const bus = createEventBus(new EventTarget());
  const heard = [];
  const off = bus.on('door', detail => heard.push(detail));
  bus.emit('door', { id: 'x' });
  off?.();
  assert.equal(heard[0].id, 'x');
});

function browser() {
  const values = new Map();
  const storage = {
    get length() { return values.size; },
    key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
  const repository = new SaveRepository(() => storage);
  return { repository, store: createAdventureStore(() => storage, repository) };
}

const campaign = (extra = {}) => ({
  stage: 0, phase: 'camp', gold: 24, resolvedEncounters: [],
  party: ['Ada', 'Luz', 'Ena'].map(name => ({ name, cls: 'barbaro', portrait: 1, level: 1, hp: 5, x: 1, y: 2 })),
  ...extra
});

test('each party keeps its own saved adventure', () => {
  const { store } = browser();
  assert.equal(store.load('demo'), null);
  const demo = travel(applyEffects(group(), ['give:llave']), 'cazal-streets', []);
  store.save('demo', demo);
  store.save('otra', createState('alveric-office'));
  assert.equal(store.lastGroup(), 'otra');
  assert.deepEqual(store.load('demo'), demo);
  store.clear('otra');
  assert.equal(store.load('otra'), null);
  assert.deepEqual(store.load('demo'), demo);
});

test('the adventure travels inside the campaign record and restarting it keeps the campaign', () => {
  const { repository, store } = browser();
  repository.write('real', campaign({ stage: 2 }), 'Mi campaña');
  const state = travel(group(), 'cazal-streets', []);
  store.save('real', state);
  assert.deepEqual(repository.read('real').exploration, state);
  assert.equal(repository.list()[0].title, 'Mi campaña');
  assert.deepEqual(store.load('real'), state);
  store.clear('real');
  assert.equal(store.load('real'), null);
  assert.equal(repository.read('real').stage, 2);
  // La demostración sí se borra entera, campaña incluida.
  repository.write(DEMO_CAMPAIGN, campaign(), 'Demo');
  store.clear('demo');
  assert.equal(store.game('demo'), null);
});

test('practice victories of an older save do not hide the campaign encounter', () => {
  const storage = new Map();
  const port = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key),
    key: index => [...storage.keys()][index] ?? null,
    get length() { return storage.size; }
  };
  const repository = new SaveRepository(() => port);
  const store = createAdventureStore(() => port, repository);
  const { visited, ...old } = { ...travel(group(), 'cazal-streets', []), encounters: ['acecho-cazal'], items: ['nota'] };
  for (const id of ['demo', 'real']) port.setItem(`tq:exploration:v1:${id}`, JSON.stringify(old));
  repository.write('real', campaign(), 'Mi campaña');
  for (const id of ['demo', 'real']) {
    assert.deepEqual(store.load(id).encounters, []);
    assert.deepEqual(store.load(id).items, ['nota']);
  }
  store.save('real', { ...store.load('real'), encounters: ['acecho-cazal'] });
  assert.deepEqual(store.load('real').encounters, ['acecho-cazal']);
});

test('older exploration saves gain the list of visited scenarios', () => {
  const { visited, ...old } = travel(group(), 'cazal-streets', []);
  assert.deepEqual(parseState(JSON.stringify(old)).visited, ['cazal-streets']);
  assert.deepEqual(travel(travel(old.visited ? old : { ...old, visited }, 'alveric-office', []), 'cazal-streets', []).visited,
    ['cazal-streets', 'alveric-office']);
});

test('a chapter is fought once: the campaign decides what can start', () => {
  assert.equal(checkEncounter(null, 0), null);
  assert.equal(checkEncounter(null, 1).done, false);
  assert.equal(checkEncounter(campaign(), 0), null);
  assert.equal(checkEncounter(campaign({ phase: 'lost' }), 0).done, false);
  assert.equal(checkEncounter(campaign({ phase: 'victory' }), 1), null);
  assert.equal(checkEncounter(campaign({ phase: 'victory' }), 0).done, true);
  assert.equal(checkEncounter(campaign({ phase: 'won', stage: 4 }), 4).done, true);
  assert.equal(checkEncounter(campaign({ phase: 'battle' }), 0).done, false);
});

test('the outcome is read from the campaign, even after it moved on', () => {
  const combat = { encounterId: 1, stage: 0 };
  assert.deepEqual(battleOutcome(campaign({ phase: 'battle', encounterId: 1 }), combat), { pending: true });
  assert.equal(battleOutcome(campaign(), combat), null);
  const won = campaign({ phase: 'victory', encounterId: 1, resolvedEncounters: [1] });
  assert.equal(battleOutcome(won, combat).won, true);
  assert.equal(battleOutcome(won, combat).units.length, 3);
  assert.equal(battleOutcome({ ...won, phase: 'lost' }, combat).won, false);
  const later = campaign({ phase: 'victory', stage: 1, encounterId: 2, resolvedEncounters: [1, 2] });
  assert.deepEqual(battleOutcome(later, combat), { pending: false, won: true, units: null });
});

test('the fallen are out until the next encounter', () => {
  const { repository, store } = browser();
  const game = campaign({ phase: 'victory' });
  game.party[1].hp = 0;
  repository.write('real', game, 'Mi campaña');
  assert.deepEqual([...store.fallen('real')], ['p2']);
  repository.write('real', { ...game, phase: 'camp' }, 'Mi campaña');
  assert.equal(store.fallen('real').size, 0);
});

test('winners stay where the battle left them and defeats return the group', () => {
  const map = load('cazal-streets');
  const [definition] = map.encounters;
  const state = travel(group(), map.id, ['p1', 'p2', 'p3', 'p4'].slice(0, group().participants.length)
    .map((id, i) => ({ id: group().participants[i].id, x: map.spawns[0].x + i * 0.7, z: map.spawns[0].z })));
  const fighting = beginCombat(state, definition.id, prepareEncounter(map, state, definition.id).participants
    .map(({ ref, x, z }) => ({ ref, returnTo: { x, z } })));
  const units = [{ x: 4, y: 4, hp: 3 }, { x: 4, y: 4, hp: 2 }, { x: 8, y: 8, hp: 0 }];
  const after = settle(map, definition, fighting, { won: true, units });
  assert.deepEqual(after.encounters, [definition.id]);
  assert.equal(after.combat, null);
  const walker = createWalker(map);
  for (const { x, z } of after.participants) assert.ok(walker.free(x, z));
  const [a, b] = after.participants;
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= SPACING);
  assert.notDeepEqual(after.participants.map(({ x, z }) => [x, z]), state.participants.map(({ x, z }) => [x, z]));
  const lost = settle(map, definition, fighting, { won: false, units });
  assert.deepEqual(lost.participants, state.participants);
  assert.deepEqual(lost.encounters, []);
});

test('a resumed fight that cannot open stays linked until the campaign resolves it', async () => {
  const map = load('cazal-streets');
  const [definition] = map.encounters;
  const combat = { encounter: definition.id, scenario: map.id, returnTo: [], encounterId: 'e1', stage: 0 };
  const state = { ...travel(group(), map.id, []), combat };
  let pending = true;
  const run = createEncounterRunner({
    check: () => null,
    fight: async () => { throw new Error('sin marco'); },
    outcome: () => (pending ? { pending: true, combat } : { pending: false, won: false, units: null })
  });
  const call = () => run({ id: definition.id, map, state, resume: true, events: createEventBus() });
  const failed = await call();
  assert.deepEqual(failed.state.combat, combat);
  assert.match(failed.message, /sigue pendiente.*sin marco/);
  pending = false;
  assert.equal((await call()).state.combat, null);
});

test('a route corner is kept until the next point is in sight, so the walk gets there', () => {
  const map = {
    size: { width: 12, depth: 12 }, ground: 'stone', terrain: [], objects: [], npcs: [],
    colliders: [{ id: 'bloque', x: 0, z: 0, width: 2, depth: 2 }]
  };
  const walker = createWalker(map);
  const corner = [{ x: -1.3, z: -1.3 }, { x: 1.3, z: -1.3 }];
  const early = [...corner];
  advance(early, { x: -1.3, z: -1.19 });
  assert.equal(early.length, 2);
  for (const dt of [1 / 60, 1 / 20]) {
    const goal = { x: 3, z: 0.4 };
    let at = { x: -3, z: -0.3 };
    const route = findPath(map, walker, at, goal);
    for (let frame = 0; frame < 600; frame++) {
      advance(route, at);
      if (!route.length) break;
      const distance = Math.hypot(route[0].x - at.x, route[0].z - at.z);
      const stride = Math.min(3.4 * dt, distance);
      const next = walker.move(at, (route[0].x - at.x) / distance * stride, (route[0].z - at.z) / distance * stride);
      assert.ok(Math.hypot(next.x - at.x, next.z - at.z) >= stride * 0.2, 'no se atasca en la esquina');
      at = next;
    }
    assert.ok(Math.hypot(at.x - goal.x, at.z - goal.z) < 0.12);
  }
});

test('every leg of a route can be walked, also past rotated obstacles', () => {
  for (const [id, from, to] of [
    ['shipwreck-beach', { x: 3.5, z: -1.4 }, { x: -8, z: -5 }],
    ['desert-outpost', { x: -8, z: 5.5 }, { x: 2, z: -7.3 }]
  ]) {
    const map = validateMap(read(id));
    const walker = createWalker(map);
    const route = findPath(map, walker, from, to);
    let at = from;
    for (let frame = 0; frame < 600 && route.length; frame++) {
      const distance = Math.hypot(route[0].x - at.x, route[0].z - at.z);
      const stride = Math.min(0.17, distance);
      const next = walker.move(at, (route[0].x - at.x) / distance * stride, (route[0].z - at.z) / distance * stride);
      assert.ok(Math.hypot(next.x - at.x, next.z - at.z) >= stride * 0.2, `${id}: atascado`);
      at = next;
      advance(route, at);
    }
    assert.equal(route.length, 0, id);
  }
});

test('a solid object within reach is used without needing a route to its centre', () => {
  const map = {
    size: { width: 12, depth: 12 }, ground: 'stone', terrain: [], objects: [], npcs: [],
    colliders: [{ id: 'arcon', x: 0, z: 0, width: 1, depth: 1 }]
  };
  const walker = createWalker(map);
  const entries = [{ kind: 'interaction', item: { id: 'arcon', x: 0, z: 0, radius: 1 } }];
  const from = { x: -0.75, z: 0 };
  assert.deepEqual(findPath(map, walker, from, entries[0].item), []);
  const near = planWalk(map, walker, from, entries, { x: 0.1, z: 0 });
  assert.equal(near.reached, true);
  assert.equal(near.target, entries[0]);
  const far = planWalk(map, walker, { x: -4, z: 0 }, entries, { x: 0.1, z: 0 });
  assert.equal(far.reached, false);
  assert.ok(far.route.length);
});

test('a route does not stop at a nearby point whose last leg to the goal is blocked', () => {
  const map = {
    size: { width: 12, depth: 12 }, ground: 'stone', terrain: [], objects: [], npcs: [],
    colliders: [{ id: 'bloque', x: 0, z: 0, width: 2, depth: 2 }]
  };
  const walker = createWalker(map);
  // El nodo (1.23, 0.95) queda a menos de una celda del destino, pero la esquina los separa.
  const from = { x: 1.23, z: -0.65 };
  const goal = { x: 0.95, z: 1.23 };
  assert.ok(walker.free(goal.x, goal.z));
  assert.equal(clearLine(walker, { x: 1.23, z: 0.95 }, goal), false);
  const route = findPath(map, walker, from, goal);
  assert.deepEqual(route.at(-1), goal);
  route.reduce((at, next) => {
    assert.ok(clearLine(walker, at, next), 'cada tramo es transitable');
    return next;
  }, from);
});

test('at 30 FPS the leader walks past the shipwreck hull without snagging on it', () => {
  const map = validateMap(read('shipwreck-beach'));
  const walker = createWalker(map);
  for (const [from, goal] of [
    [{ x: -7.35, z: 0.58 }, { x: 0.51, z: -4.82 }],
    [{ x: -6.65, z: 0.71 }, { x: 0.53, z: -3.6 }],
    [{ x: -8.528, z: 6.051 }, { x: -0.801, z: -4.663 }]
  ]) {
    const route = findPath(map, walker, from, goal);
    let at = from;
    for (let frame = 0; frame < 900; frame++) {
      advance(route, at);
      if (!route.length) break;
      const distance = Math.hypot(route[0].x - at.x, route[0].z - at.z);
      const speed = distance > 4 || route.length > 3 ? 3.4 : 1.8;
      const stride = Math.min(speed / 30, distance);
      const next = walker.move(at, (route[0].x - at.x) / distance * stride, (route[0].z - at.z) / distance * stride);
      assert.ok(Math.hypot(next.x - at.x, next.z - at.z) >= stride * 0.2, 'no se engancha');
      at = next;
    }
    assert.ok(Math.hypot(at.x - goal.x, at.z - goal.z) < 0.01);
  }
  // Un pico de la caja que un muestreo de la recta se salta.
  assert.equal(clearLine(walker, { x: -2.1279, z: -0.349 }, { x: -2.1279, z: -0.749 }), false);
});

test('two water zones that touch at a corner leave no way through', () => {
  const water = (x, z) => ({ type: 'water', x, z, width: 2, depth: 2 });
  const map = {
    size: { width: 4, depth: 4 }, ground: 'stone', terrain: [water(1, -1), water(-1, 1)],
    objects: [], npcs: [], colliders: []
  };
  const walker = createWalker(map);
  for (const offset of [0, 0.01, -0.03]) {
    const from = { x: -1, z: -1 + offset };
    const goal = { x: 1, z: 1 };
    let at = from;
    for (let frame = 0; frame < 90; frame++) {
      const distance = Math.hypot(goal.x - at.x, goal.z - at.z);
      at = walker.move(at, (goal.x - at.x) / distance * 0.11, (goal.z - at.z) / distance * 0.11);
      assert.ok(at.x < 0 && at.z < 0, `cruza con desvío ${offset}`);
    }
    assert.equal(clearLine(walker, from, goal), false);
    assert.ok(findPath(map, walker, from, goal).every(point => point.x < 0 && point.z < 0));
  }
});

test('a narrow dry diagonal corridor between two water zones can be walked', () => {
  const water = (x, z) => ({ type: 'water', x, z, width: 2, depth: 2 });
  const map = {
    size: { width: 4, depth: 4 }, ground: 'stone', terrain: [water(1.005, -1.005), water(-1.005, 1.005)],
    objects: [], npcs: [], colliders: []
  };
  const walker = createWalker(map);
  const from = { x: -1, z: -1 };
  const goal = { x: 1, z: 1 };
  assert.ok(clearLine(walker, from, goal));
  const route = findPath(map, walker, from, goal);
  assert.deepEqual(route, [goal]);
  let at = from;
  for (let frame = 0; frame < 90; frame++) {
    const distance = Math.hypot(goal.x - at.x, goal.z - at.z);
    const stride = Math.min(0.11, distance);
    if (stride) at = walker.move(at, (goal.x - at.x) / distance * stride, (goal.z - at.z) / distance * stride);
  }
  assert.ok(Math.hypot(at.x - goal.x, at.z - goal.z) < 0.01);
});

test('two consecutive stair steps are climbed in a single stride', () => {
  const step = (x, width, elevation) => ({ type: 'stone', x, z: 0, width, depth: 4, elevation });
  const map = {
    size: { width: 4, depth: 4 }, ground: 'stone', terrain: [step(0.02, 0.04, 0.3), step(1.02, 1.96, 0.6)],
    objects: [], npcs: [], colliders: []
  };
  const walker = createWalker(map);
  const low = { x: -0.02, z: 0 };
  const high = { x: 0.07, z: 0 };
  const up = walker.move(low, 0.09, 0);
  assert.ok(Math.abs(up.x - high.x) < 1e-9);
  assert.equal(up.y, 0.6);
  assert.ok(Math.abs(walker.move(high, -0.09, 0).x - low.x) < 1e-9);
  const route = findPath(map, walker, { x: -1, z: 0 }, { x: 1, z: 0 });
  assert.deepEqual(route, [{ x: 1, z: 0 }]);
  // Sin el peldaño intermedio el salto sigue siendo demasiado alto.
  const wall = createWalker({ ...map, terrain: [step(1.02, 1.96, 0.6)] });
  assert.ok(wall.move(low, 0.09, 0).x < 0.04);
});

test('touching the corner of a step does not help to climb the ledge behind it', () => {
  const quarter = (x, z, elevation) => ({ type: 'stone', x, z, width: 2, depth: 2, elevation });
  // El peldaño se declara el último: es el que manda en el vértice compartido.
  const map = {
    size: { width: 4, depth: 4 }, ground: 'stone', terrain: [quarter(1, 1, 0.6), quarter(-1, 1, 0.3)],
    objects: [], npcs: [], colliders: []
  };
  const walker = createWalker(map);
  const from = { x: -0.03, z: -0.03 };
  assert.equal(clearLine(walker, from, { x: 0.03, z: 0.03 }), false);
  assert.equal(walker.passableLine(from.x, from.z, 0.03, 0.03), false);
  const moved = walker.move(from, 0.06, 0.06);
  assert.equal(moved.y, 0);
  assert.ok(moved.z < 0);
});

test('click routes go around obstacles and never cross them', () => {
  const map = validateMap({ ...read('cazal-streets') });
  const walker = createWalker(map);
  // Un bulto con sitio libre a ambos lados y que impide cruzar en línea recta.
  const [from, to] = walker.solids.flatMap(box => {
    const reach = box.halfW + box.halfD + 0.4;
    const ends = [walker.nearestFree(box.x - reach, box.z), walker.nearestFree(box.x + reach, box.z)];
    return ends.every(Boolean) && !clearLine(walker, ...ends) ? [ends] : [];
  })[0];
  const route = findPath(map, walker, from, to);
  assert.ok(route.length);
  route.reduce((at, next) => {
    assert.ok(clearLine(walker, at, next), 'cada tramo es transitable');
    return next;
  }, from);
  assert.ok(Math.hypot(route.at(-1).x - to.x, route.at(-1).z - to.z) < 0.5);
  assert.equal(targetAt([{ item: { x: 0, z: 0, radius: 1 } }], { x: 3, z: 0 }), null);
});

test('un guardado con la oficina anterior conserva el recorrido', () => {
  const old = { ...createState('albrecht-office'), used: ['hablar-albrecht'], visited: ['albrecht-office', 'cazal-streets'] };
  const state = parseState(JSON.stringify(old));
  assert.equal(state.scenario, 'alveric-office');
  assert.deepEqual(state.used, ['hablar-alveric']);
  assert.deepEqual(state.visited, ['alveric-office', 'cazal-streets']);
});
