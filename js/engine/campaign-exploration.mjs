// Exploración compartida de una sala, resuelta en el servidor con las mismas reglas que la partida local.
import { collectSpoils } from '../campaign/spoils.mjs';
import { beginEncounterCombat } from '../exploration/begin-combat.mjs';
import { battleOutcome, checkEncounter } from '../exploration/campaign.mjs';
import { prepareEncounter, settle } from '../exploration/encounter.mjs';
import { freeSpot, reachable } from '../exploration/path.mjs';
import { beginCombat, createState, endCombat, move, travel } from '../exploration/state.mjs';
import { choose, discover, open, pass, visible } from '../exploration/story.mjs';
import { createWalker, terrainAt } from '../scenarios3d/collision.mjs';

export const START_SCENARIO = 'alveric-office';
// Margen para la distancia recorrida mientras la orden llega al servidor.
const REACH = 0.6;

export function createCampaignExploration({ maps, domain }) {
  const mapOf = id => {
    if (!Object.hasOwn(maps, id)) throw new Error('Escenario desconocido.');
    return maps[id];
  };

  function gather(map, spawnId, participants) {
    const spawn = map.spawns.find(item => item.id === spawnId) ?? map.spawns[0];
    const walker = createWalker(map);
    const rotation = spawn.rotation ?? 0;
    const taken = [];
    return participants.map(({ id }) => {
      const spot = freeSpot(map, walker, spawn, taken);
      taken.push({ x: spot.x, z: spot.z });
      return { id, x: spot.x, z: spot.z, rotation };
    });
  }

  // Los participantes van en el mismo orden que el grupo de la campaña: p1 controla a p0.
  function create(game) {
    const participants = game.party.map((hero, index) => ({ id: `p${index + 1}`, name: hero.name }));
    const state = createState(START_SCENARIO, participants);
    const positions = gather(mapOf(START_SCENARIO), undefined, participants);
    game.exploration = { ...travel(state, START_SCENARIO, positions), talks: {} };
  }

  function place(game, participantId, { x, z, rotation }) {
    const map = mapOf(game.exploration.scenario);
    if (![x, z, rotation].every(Number.isFinite)) return 'INVALID_TARGET';
    const walker = createWalker(map);
    const from = game.exploration.participants.find(entry => entry.id === participantId);
    if (!walker.free(x, z, terrainAt(map, x, z).elevation)
      || !reachable(map, walker, from, { x, z })) return 'INVALID_TARGET';
    game.exploration = move(game.exploration, participantId, { x, z, rotation });
    game.exploration = discover(game.exploration, map, { x, z }).state;
    return null;
  }

  const inReach = (game, participantId, item) => {
    const { x, z } = game.exploration.participants.find(entry => entry.id === participantId);
    return Math.hypot(item.x - x, item.z - z) <= item.radius + REACH;
  };

  function startEncounter(game, id) {
    const state = game.exploration;
    const map = mapOf(state.scenario);
    const definition = map.encounters.find(item => item.id === id);
    if (!definition) return 'ILLEGAL_ACTION';
    const block = checkEncounter(game, definition.stage);
    if (block?.done && !state.encounters.includes(id)) {
      game.exploration = { ...state, encounters: [...state.encounters, id] };
      return null;
    }
    let request;
    try {
      request = prepareEncounter(map, state, id);
    } catch {
      return 'ILLEGAL_ACTION';
    }
    if (block) return 'ILLEGAL_ACTION';
    const { plan, area } = request;
    const exploration = { ...beginCombat(state, id, plan.participants), talks: {} };
    beginEncounterCombat({
      stage: definition.stage, map: area, participants: request.participants,
      exploration, key: definition.id, foe: definition.foe
    }, game, domain);
    return null;
  }

  // Al cerrarse el combate, el grupo sigue en el mismo escenario con lo que haya quedado.
  function resolve(game) {
    const combat = game.exploration.combat;
    if (!combat) return;
    const outcome = battleOutcome(game, combat);
    if (!outcome || outcome.pending) return;
    if (outcome.won) collectSpoils(game, combat);
    const map = mapOf(game.exploration.scenario);
    const definition = map.encounters.find(item => item.id === combat.encounter);
    game.exploration = definition
      ? settle(map, definition, game.exploration, outcome)
      : endCombat(game.exploration, outcome.won);
  }

  function talk(game, participantId, item, page) {
    const talks = { ...game.exploration.talks };
    if (page) talks[participantId] = { item: item.id, page };
    else delete talks[participantId];
    game.exploration = { ...game.exploration, talks };
  }

  function interact(game, participantId, targetId) {
    const map = mapOf(game.exploration.scenario);
    const state = { ...game.exploration, controlled: participantId };
    const item = map.interactions.find(entry => entry.id === targetId && visible(state, map, entry));
    if (item) {
      if (!inReach(game, participantId, item)) return 'OUT_OF_RANGE';
      if (item.encounter) return startEncounter(game, item.encounter);
      const result = open(state, map, item);
      game.exploration = { ...result.state, controlled: game.exploration.controlled };
      talk(game, participantId, item, result.page);
      return null;
    }
    return cross(game, participantId, map, targetId);
  }

  // Las puertas mueven a todo el grupo: nadie queda en un escenario distinto.
  function cross(game, participantId, map, targetId) {
    const door = map.transitions.find(entry => entry.id === targetId);
    if (!door?.target) return 'ILLEGAL_ACTION';
    if (!inReach(game, participantId, door)) return 'OUT_OF_RANGE';
    const access = pass(game.exploration, map, door);
    if (!access.allowed) return 'LOCKED';
    const next = mapOf(door.target);
    const positions = gather(next, door.spawn, access.state.participants);
    game.exploration = { ...travel(access.state, next.id, positions), talks: {} };
    return null;
  }

  function answer(game, participantId, index) {
    const talkState = game.exploration.talks[participantId];
    const map = mapOf(game.exploration.scenario);
    const item = map.interactions.find(entry => entry.id === talkState?.item);
    if (!item || !Number.isInteger(index)) return 'ILLEGAL_ACTION';
    if (index === -1) {
      talk(game, participantId, item, null);
      return null;
    }
    const option = talkState.page.options[index];
    if (!option) return 'ILLEGAL_ACTION';
    const result = choose({ ...game.exploration, controlled: participantId }, item, option);
    game.exploration = { ...result.state, controlled: game.exploration.controlled };
    talk(game, participantId, item, result.page);
    return result.encounter ? startEncounter(game, result.encounter) : null;
  }

  // Un acecho oculto salta cuando alguien se acerca.
  function ambush(game, participantId) {
    const map = mapOf(game.exploration.scenario);
    const item = map.interactions.find(entry => entry.kind === 'encounter' && entry.hidden && entry.encounter
      && visible(game.exploration, map, entry) && inReach(game, participantId, entry));
    return item ? startEncounter(game, item.encounter) : null;
  }

  // Comerciar y descansar exigen estar junto al lugar que lo ofrece.
  function near(game, hero, kind) {
    const map = mapOf(game.exploration.scenario);
    const participant = `p${game.party.indexOf(hero) + 1}`;
    return map.interactions.some(item => item.kind === kind && visible(game.exploration, map, item)
      && inReach(game, participant, item));
  }

  return Object.freeze({ create, place, interact, answer, ambush, resolve, near });
}
