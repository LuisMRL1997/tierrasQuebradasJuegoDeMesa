// Exploración compartida de una sala, resuelta en el servidor con las mismas reglas que la partida local.
import { collectSpoils } from '../campaign/spoils.mjs';
import { beginEncounterCombat } from '../exploration/begin-combat.mjs';
import { battleOutcome, checkEncounter, sideBlock } from '../exploration/campaign.mjs';
import { grantQuestRewards } from '../campaign/rewards.mjs';
import { claimPage } from '../exploration/containers-page.mjs';
import {
  containerKey, containerType, findEncounter, isRegionExit, merchantStock, springs, stocks, triggerOf
} from '../exploration/region-encounters.mjs';
import { leaveRegion, searchRegionContainer } from './campaign-region.mjs';
import { prepareEncounter, settle } from '../exploration/encounter.mjs';
import { freeSpot, reachable } from '../exploration/path.mjs';
import { beginCombat, createState, endCombat, move, relocate, scenarioOf, travel } from '../exploration/state.mjs';
import { revealNearby } from '../exploration/spatial-discovery.mjs';
import { choose, discover, open, pass, visible } from '../exploration/story.mjs';
import { createWalker, terrainAt } from '../scenarios3d/collision.mjs';

export const START_SCENARIO = 'alveric-office';
// Margen para la distancia recorrida mientras la orden llega al servidor.
const REACH = 0.6;
// Quien ya está así de cerca del que inicia un combate no se mueve.
const RALLY = 6;

export function createCampaignExploration({ maps, domain, random }) {
  const mapOf = id => {
    if (!Object.hasOwn(maps, id)) throw new Error('Escenario desconocido.');
    return maps[id];
  };
  const mapFor = (game, participantId) => mapOf(scenarioOf(game.exploration, participantId));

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
    const map = mapOf(START_SCENARIO);
    const positions = gather(map, undefined, participants);
    const placed = positions.reduce((next, position) => revealNearby(next, map, position), travel(state, map.id, positions));
    game.exploration = { ...placed, talks: {} };
  }

  function place(game, participantId, { x, z, rotation }) {
    const map = mapFor(game, participantId);
    if (![x, z, rotation].every(Number.isFinite)) return 'INVALID_TARGET';
    const walker = createWalker(map);
    const from = game.exploration.participants.find(entry => entry.id === participantId);
    if (!walker.free(x, z, terrainAt(map, x, z).elevation)
      || !reachable(map, walker, from, { x, z })) return 'INVALID_TARGET';
    game.exploration = move(game.exploration, participantId, { x, z, rotation });
    game.exploration = discover(revealNearby(game.exploration, map, { x, z }), map, { x, z }).state;
    return null;
  }

  const inReach = (game, participantId, item) => {
    const { x, z } = game.exploration.participants.find(entry => entry.id === participantId);
    return Math.hypot(item.x - x, item.z - z) <= item.radius + REACH;
  };

  // Quien no esté junto al que inicia el combate acude a su lado: todos luchan y vuelven allí.
  function assemble(game, participantId) {
    const state = game.exploration;
    const map = mapFor(game, participantId);
    const walker = createWalker(map);
    const caller = state.participants.find(entry => entry.id === participantId);
    const near = entry => scenarioOf(state, entry.id) === map.id
      && Math.hypot(entry.x - caller.x, entry.z - caller.z) <= RALLY;
    const taken = state.participants.filter(near).map(({ x, z }) => ({ x, z }));
    const positions = state.participants.map(entry => {
      if (near(entry)) return { id: entry.id, x: entry.x, z: entry.z, rotation: entry.rotation };
      const spot = freeSpot(map, walker, caller, taken);
      taken.push({ x: spot.x, z: spot.z });
      return { id: entry.id, x: spot.x, z: spot.z, rotation: caller.rotation };
    });
    return { map, state: { ...travel(state, map.id, positions), pings: {} } };
  }

  function startEncounter(game, participantId, id) {
    const { map, state } = assemble(game, participantId);
    const definition = findEncounter(map, id);
    if (!definition) return 'ILLEGAL_ACTION';
    const block = definition.side ? sideBlock(game) : checkEncounter(game, definition.stage);
    if (block?.done && !state.encounters.includes(id)) {
      game.exploration = { ...game.exploration, encounters: [...state.encounters, id] };
      return null;
    }
    let request;
    try {
      request = prepareEncounter(map, state, id, game.party);
    } catch {
      return 'ILLEGAL_ACTION';
    }
    if (block) return 'ILLEGAL_ACTION';
    const { plan, area, encounter } = request;
    const exploration = { ...beginCombat(state, id, plan.participants), talks: {} };
    beginEncounterCombat({
      stage: definition.stage, side: !!definition.side, encounter, map: area, participants: request.participants,
      exploration, key: definition.id, foe: definition.foe
    }, game, domain);
    return null;
  }

  // Al cerrarse el combate, el grupo sigue en el mismo escenario con lo que haya quedado.
  function resolve(game) {
    grantQuestRewards(game);
    const combat = game.exploration.combat;
    if (!combat) return;
    const outcome = battleOutcome(game, combat);
    if (!outcome || outcome.pending) return;
    if (outcome.won) collectSpoils(game, combat);
    const map = mapOf(combat.scenario);
    const definition = findEncounter(map, combat.encounter);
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

  const containerOf = (map, item) => {
    const type = containerType(map.id, item.id);
    return type ? { map, item, type, random } : null;
  };

  function interact(game, participantId, targetId) {
    const map = mapFor(game, participantId);
    const state = { ...game.exploration, controlled: participantId };
    const item = map.interactions.find(entry => entry.id === targetId && visible(state, map, entry));
    if (item) {
      if (!inReach(game, participantId, item)) return 'OUT_OF_RANGE';
      const trigger = triggerOf(map, item);
      if (trigger) return startEncounter(game, participantId, trigger);
      const container = containerOf(map, item);
      if (container) {
        talk(game, participantId, item, searchRegionContainer(game, participantId, container));
        return null;
      }
      const result = open(state, map, item);
      game.exploration = { ...result.state, controlled: game.exploration.controlled };
      talk(game, participantId, item, result.page);
      return null;
    }
    return cross(game, participantId, map, targetId);
  }

  // «search» solo admite contenedores.
  function search(game, participantId, targetId) {
    const map = mapFor(game, participantId);
    return containerType(map.id, targetId) ? interact(game, participantId, targetId) : 'ILLEGAL_ACTION';
  }

  // Cada jugador cruza por su cuenta; solo la salida de la región mueve a todo el grupo.
  function cross(game, participantId, map, targetId) {
    const door = map.transitions.find(entry => entry.id === targetId);
    const exit = door && isRegionExit(map.id, door.id);
    if (!door?.target && !exit) return 'ILLEGAL_ACTION';
    if (!inReach(game, participantId, door)) return 'OUT_OF_RANGE';
    if (exit) {
      for (const [id, page] of Object.entries(leaveRegion(game, participantId, map, door))) talk(game, id, door, page);
      return null;
    }
    const access = pass(game.exploration, map, door);
    if (!access.allowed) return 'LOCKED';
    const next = mapOf(door.target);
    const spawn = next.spawns.find(item => item.id === door.spawn) ?? next.spawns[0];
    const taken = access.state.participants
      .filter(entry => entry.id !== participantId && scenarioOf(access.state, entry.id) === next.id);
    const spot = freeSpot(next, createWalker(next), spawn, taken);
    game.exploration = revealNearby(relocate(access.state, participantId, next.id,
      { x: spot.x, z: spot.z, rotation: spawn.rotation ?? 0 }), next, spot);
    talk(game, participantId, door, null);
    return null;
  }

  function answer(game, participantId, index) {
    const talkState = game.exploration.talks[participantId];
    const map = mapFor(game, participantId);
    const item = [...map.interactions, ...map.transitions].find(entry => entry.id === talkState?.item);
    if (!item || !Number.isInteger(index)) return 'ILLEGAL_ACTION';
    if (index === -1) {
      talk(game, participantId, item, null);
      return null;
    }
    const option = talkState.page.options[index];
    if (!option) return 'ILLEGAL_ACTION';
    if (option.hero) {
      talk(game, participantId, item, claimPage(game, containerKey(map.id, item.id), item, option.hero));
      return null;
    }
    const result = choose({ ...game.exploration, controlled: participantId }, item, option);
    game.exploration = { ...result.state, controlled: game.exploration.controlled };
    talk(game, participantId, item, result.page);
    return result.encounter ? startEncounter(game, participantId, result.encounter) : null;
  }

  // Las zonas de la región y los acechos saltan cuando alguien se acerca.
  function ambush(game, participantId) {
    const map = mapFor(game, participantId);
    const item = map.interactions.find(entry => springs(map, entry)
      && visible(game.exploration, map, entry) && inReach(game, participantId, entry));
    return item ? startEncounter(game, participantId, triggerOf(map, item)) : null;
  }

  // Comerciar y descansar exigen estar junto al lugar que lo ofrece; cada puesto vende lo suyo.
  function near(game, hero, kind, goods = null) {
    const participant = `p${game.party.indexOf(hero) + 1}`;
    const map = mapFor(game, participant);
    return map.interactions.some(item => item.kind === kind && visible(game.exploration, map, item)
      && inReach(game, participant, item) && (!goods || stocks(merchantStock(map.id, item.id), goods)));
  }

  return Object.freeze({ create, place, interact, search, answer, ambush, resolve, near });
}
