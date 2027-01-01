import test from 'node:test';
import assert from 'node:assert/strict';
import {createRecoverableRoomService, restoreRecoverableRoomService} from '../../server/room-checkpoint.mjs';
import {scenarioMaps} from '../../server/scenario-maps.mjs';
import {freeSpot} from '../../js/exploration/path.mjs';
import {createWalker} from '../../js/scenarios3d/collision.mjs';
import {createCampaignCommandSession} from '../../js/engine/campaign-command-session.mjs';

const options = {rulesVersion: 'test', makeSeed: () => 'semilla'};
const hero = name => ({name, cls: 'barbaro', portrait: 1, weapon: 0, attrs: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  learned: {charge: 1}, talents: ['baIra']});

function table(service, players = 2) {
  let counter = 0;
  let roomId;
  let seq;
  const send = (subject, type, payload = {}, extra = null) => {
    const command = {protocol: 1, commandId: `c${++counter}`, type, payload, ...(extra ?? {roomId, expectedSeq: seq})};
    const response = service.dispatch(subject, command);
    if (response.accepted) seq = response.seq;
    return {...response, command};
  };
  const created = send('s1', 'room.createCampaign', {name: 'Ana'}, {});
  roomId = created.snapshot.id;
  for (let index = 2; index <= players; index++) {
    send(`s${index}`, 'room.join', {name: `J${index}`, inviteCode: created.inviteCode}, {});
  }
  for (let index = 1; index <= players; index++) {
    assert.equal(send(`s${index}`, 'party.setHero', {hero: hero(`H${index}`)}).accepted, true);
    send(`s${index}`, 'room.ready', {ready: true});
  }
  const started = send('s1', 'room.start');
  assert.equal(started.accepted, true, started.error);
  const game = () => service.snapshot('s1', roomId).snapshot.game;
  const act = (player, intent, actorId = `p${player - 1}`) => send(`s${player}`, 'game.campaign', {actorId, intent});
  const at = (player, id) => game().exploration.participants.find(item => item.id === id);
  const interact = (player, target) => {
    const map = scenarioMaps()[at(player, `p${player}`).scenario ?? game().exploration.scenario];
    const item = [...map.interactions, ...map.transitions].find(entry => entry.id === target);
    const current = at(player, `p${player}`);
    const near = Math.hypot(item.x - current.x, item.z - current.z) <= item.radius;
    const spot = near ? current : freeSpot(map, createWalker(map), item, []);
    return act(player, {kind: 'interact', x: spot.x, z: spot.z, rotation: 0, target});
  };
  return {send, act, game, interact, roomId: () => roomId};
}

test('la campaña compartida empieza en la oficina de Alveric con un héroe por jugador', () => {
  const room = table(createRecoverableRoomService(options), 4);
  const {exploration, party} = room.game();
  assert.equal(exploration.scenario, 'alveric-office');
  assert.deepEqual(party.map(unit => unit.id), ['p0', 'p1', 'p2', 'p3']);
  assert.deepEqual(exploration.participants.map(item => item.name), ['H1', 'H2', 'H3', 'H4']);
});

test('cada jugador solo mueve a su héroe y las posiciones imposibles se rechazan', () => {
  const room = table(createRecoverableRoomService(options));
  const [, second] = room.game().exploration.participants;
  const move = {kind: 'move', x: second.x, z: second.z, rotation: 90};
  assert.equal(room.act(1, move, 'p1').error, 'NOT_YOUR_HERO');
  assert.equal(room.act(2, {...move, x: 999}).error, 'INVALID_TARGET');
  assert.equal(room.act(2, move).accepted, true);
  assert.equal(room.act(2, {kind: 'move', x: 0, z: 0}).error, 'INVALID_COMMAND');
});

test('cada jugador cruza las puertas por su cuenta y el estado se recupera sin repetir órdenes', () => {
  const service = createRecoverableRoomService(options);
  const room = table(service);
  const office = scenarioMaps()['alveric-office'];
  const talk = office.interactions.find(item => item.id === 'hablar-alveric');
  assert.equal(room.interact(1, talk.id).accepted, true);
  assert.ok(room.game().exploration.talks.p1.page.text);
  const door = office.transitions.find(item => item.target === 'cazal-streets');
  for (let guard = 0; room.game().exploration.talks.p1 && guard < 8; guard++) {
    const pending = room.game().exploration.talks.p1;
    room.act(1, {kind: 'choose', option: pending.page.options.length ? 0 : -1});
  }
  assert.equal(room.interact(2, door.id).error, undefined);
  const {exploration} = room.game();
  assert.equal(exploration.participants.find(item => item.id === 'p2').scenario, 'cazal-streets');
  assert.equal(exploration.participants.find(item => item.id === 'p1').scenario, undefined);
  assert.equal(exploration.scenario, 'alveric-office');

  const checkpoint = JSON.parse(JSON.stringify(service.checkpoint()));
  assert.equal(checkpoint.state.rooms[0].room.game.kind, 'campaign');
  assert.equal('commands' in checkpoint.state.rooms[0].room.game, false);
  const restored = restoreRecoverableRoomService(checkpoint, options);
  assert.deepEqual(restored.snapshot('s2', room.roomId()).snapshot, service.snapshot('s2', room.roomId()).snapshot);
});

// Con «mover» sobre un enemigo el servidor ataca y elige él la munición.
function assertNormalAttack({game, actorId}) {
  const state = structuredClone(game);
  const hero = state.party.find(item => item.id === actorId);
  const [foe] = state.enemies.filter(enemy => enemy.hp > 0);
  Object.assign(hero, {x: 0, y: 5});
  const click = x => {
    Object.assign(foe, {x, y: 5});
    const session = createCampaignCommandSession({
      random: () => 0.5, maps: scenarioMaps(), restored: {state, revision: 1}
    });
    const result = session.dispatch({type: 'game.campaign', actorId,
      intent: {kind: 'act', action: 'move', target: {x, y: 5}, choices: {}}});
    return {result, after: session.snapshot()};
  };
  assert.equal(click(9).result.code, 'ILLEGAL_ACTION', 'fuera de alcance no ocurre nada');
  const thrown = click(2);
  assert.equal(thrown.result.ok, true, thrown.result.code);
  const after = thrown.after.party.find(item => item.id === actorId);
  assert.deepEqual([after.x, after.y], [0, 5]);
  assert.ok(after.actions < hero.actions);
  assert.equal(after.inventory.stone, hero.inventory.stone);
  // Desvanecimiento le quita todo el movimiento, pero el cuchillo aún alcanza al enemigo pegado.
  Object.assign(hero, {cls: 'arcanista', acFadeLoads: 1, inventory: {...hero.inventory, knife: 1}});
  const adjacent = click(1);
  assert.equal(adjacent.result.ok, true, adjacent.result.code);
  assert.equal(adjacent.after.party.find(item => item.id === actorId).inventory.knife, 0);
  assert.equal(click(9).result.code, 'ILLEGAL_ACTION');
}

test('el acecho de la calle empieza un único combate con turnos exclusivos y se recupera', () => {
  const service = createRecoverableRoomService(options);
  const room = table(service);
  const office = scenarioMaps()['alveric-office'];
  const door = office.transitions.find(item => item.target === 'cazal-streets');
  room.interact(1, 'hablar-alveric');
  for (let guard = 0; !room.game().exploration.participants[0].scenario && guard < 8; guard++) {
    const pending = room.game().exploration.talks.p1;
    if (pending) room.act(1, {kind: 'choose', option: pending.page.options.length ? 0 : -1});
    else room.interact(1, door.id);
  }
  room.interact(2, door.id);
  const street = scenarioMaps()['cazal-streets'];
  const ambush = street.interactions.find(item => item.kind === 'encounter' && item.encounter);
  assert.equal(room.interact(1, ambush.id).accepted, true);
  let game = room.game();
  assert.equal(game.phase, 'battle');
  assert.equal(game.exploration.combat.scenario, 'cazal-streets');
  assert.equal(room.interact(2, ambush.id).error, 'INVALID_PHASE');

  const actor = service.snapshot('s1', room.roomId()).snapshot.actorId;
  const owner = actor === 'p0' ? 1 : 2;
  assertNormalAttack(service.snapshot('s1', room.roomId()).snapshot);
  assert.equal(room.act(3 - owner, {kind: 'endTurn'}).error, 'NOT_YOUR_TURN');
  assert.equal(room.act(owner, {kind: 'act', action: 'move', target: {x: 0, y: 0}, choices: {state: 1}}).error,
    'INVALID_COMMAND');
  // Cada jugador guarda sus preferencias aunque no sea su turno.
  assert.equal(room.act(3 - owner, {kind: 'prefs', op: 'confirm', value: false}).accepted, true);
  assert.equal(room.act(3 - owner, {kind: 'prefs', op: 'confirm', value: 'no'}).error, 'INVALID_COMMAND');
  assert.deepEqual(room.game().party[2 - owner].combatPrefs, {confirm: false});
  assert.equal(room.game().party[owner - 1].combatPrefs, undefined);
  assert.equal(room.act(owner, {kind: 'endTurn'}).accepted, true);

  const restored = restoreRecoverableRoomService(JSON.parse(JSON.stringify(service.checkpoint())), options);
  // La presentación de la última acción no se guarda: tras recuperar la sala no hay nada que repetir.
  const {presentation, ...live} = service.snapshot('s1', room.roomId()).snapshot;
  assert.ok(presentation.events.length);
  assert.deepEqual(restored.snapshot('s1', room.roomId()).snapshot, live);
});

test('una campaña admite más órdenes que las que recuerda, sin ejecutar dos veces las antiguas', () => {
  const service = createRecoverableRoomService({...options, maxReceipts: 100});
  const room = table(service);
  const [first] = room.game().exploration.participants;
  const move = {kind: 'move', x: first.x, z: first.z, rotation: 0};
  const original = room.act(1, move);
  for (let index = 0; index < 150; index++) assert.equal(room.act(1, move).accepted, true);
  assert.equal(service.dispatch('s1', original.command).error, 'STALE_SEQ');
});
