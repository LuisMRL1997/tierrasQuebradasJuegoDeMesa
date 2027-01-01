// Mesa de prueba de la campaña compartida: órdenes por asiento contra un servicio de salas real.
import assert from 'node:assert/strict';
import {scenarioMaps} from '../../server/scenario-maps.mjs';
import {freeSpot} from '../../js/exploration/path.mjs';
import {createWalker} from '../../js/scenarios3d/collision.mjs';

export const hero = name => ({name, cls: 'barbaro', portrait: 1, weapon: 0, attrs: [0, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  learned: {charge: 1}, talents: ['baIra']});

export function table(service, players = 2, buildHero = hero) {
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
    assert.equal(send(`s${index}`, 'party.setHero', {hero: buildHero(`H${index}`, index - 1)}).accepted, true);
    send(`s${index}`, 'room.ready', {ready: true});
  }
  const started = send('s1', 'room.start');
  assert.equal(started.accepted, true, started.error);
  const snapshot = () => service.snapshot('s1', roomId).snapshot;
  const game = () => snapshot().game;
  const act = (player, intent, actorId = `p${player - 1}`) => send(`s${player}`, 'game.campaign', {actorId, intent});
  const manage = (player, op, ...args) => act(player, {kind: 'manage', op, args});
  const at = id => game().exploration.participants.find(item => item.id === id);
  const where = player => at(`p${player}`).scenario ?? game().exploration.scenario;
  const interact = (player, target) => {
    const map = scenarioMaps()[where(player)];
    const item = [...map.interactions, ...map.transitions].find(entry => entry.id === target);
    const current = at(`p${player}`);
    const near = Math.hypot(item.x - current.x, item.z - current.z) <= item.radius;
    const spot = near ? current : freeSpot(map, createWalker(map), item, []);
    return act(player, {kind: 'interact', x: spot.x, z: spot.z, rotation: 0, target});
  };

  // De la oficina a la calle, respondiendo a lo que pregunte Alveric.
  function toStreet() {
    const door = scenarioMaps()['alveric-office'].transitions.find(item => item.target === 'cazal-streets');
    interact(1, 'hablar-alveric');
    for (let guard = 0; where(1) === 'alveric-office' && guard < 8; guard++) {
      const pending = game().exploration.talks.p1;
      if (pending) act(1, {kind: 'choose', option: pending.page.options.length ? 0 : -1});
      else interact(1, door.id);
    }
    // Cada jugador cruza la puerta por su cuenta.
    for (let player = 2; player <= players; player++) interact(player, door.id);
    for (let player = 1; player <= players; player++) assert.equal(where(player), 'cazal-streets');
  }

  // Atacar lo que esté a tiro, acercarse o pasar, hasta que el combate se cierre.
  function fight() {
    for (let guard = 0; game().phase === 'battle' && guard < 600; guard++) {
      const {actorId, game: state} = snapshot();
      const player = Number(actorId.slice(1)) + 1;
      const foes = state.enemies.filter(enemy => enemy.hp > 0);
      const accepted = intent => act(player, intent).accepted;
      foes.sort((a, b) => a.hp - b.hp);
      const me0 = state.party.find(unit => unit.id === actorId);
      const skills = [...Object.keys(me0.learned ?? {}), 'hit'];
      if (skills.some(action => foes.some(({x, y}) => accepted({kind: 'act', action, target: {x, y}, choices: {}})))) continue;
      const me = state.party.find(unit => unit.id === actorId);
      const gap = (x, y) => Math.min(...foes.map(foe => Math.abs(foe.x - x) + Math.abs(foe.y - y)));
      const cells = Array.from({length: 100}, (unused, index) => ({x: index % 10, y: Math.floor(index / 10)}))
        .filter(cell => gap(cell.x, cell.y) < gap(me.x, me.y))
        .sort((a, b) => gap(a.x, a.y) - gap(b.x, b.y));
      if (cells.slice(0, 40).some(target => accepted({kind: 'act', action: 'move', target, choices: {}}))) continue;
      assert.equal(accepted({kind: 'endTurn'}), true);
    }
  }

  return {send, act, manage, game, snapshot, interact, toStreet, fight, roomId: () => roomId};
}
