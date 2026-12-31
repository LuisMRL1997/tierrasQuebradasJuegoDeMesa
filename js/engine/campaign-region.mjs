// Órdenes propias de una región compartida: registrar contenedores, señalar y abandonar la región.
import { searchPage } from '../exploration/containers-page.mjs';
import { containerKey, EXIT_FLAG, EXIT_TEXT, searchedFlag } from '../exploration/region-encounters.mjs';
import { scenarioOf } from '../exploration/state.mjs';

// Distancia a la salida a la que cuenta como reunido quien se acerca a ella.
const GATHERED = 2.5;

const flagged = (state, flag) => (state.flags.includes(flag) ? state : { ...state, flags: [...state.flags, flag] });

// El servidor atiende una orden cada vez: la segunda ya encuentra el contenedor registrado.
export function searchRegionContainer(game, participantId, { map, item, type, random }) {
  const searcher = game.party[Number(participantId.slice(1)) - 1].id;
  const page = searchPage(game, { key: containerKey(map.id, item.id), type, item, searcher }, random);
  game.exploration = flagged(game.exploration, searchedFlag(item.id));
  return page;
}

export function signal(game, participantId) {
  const state = game.exploration;
  const { x, z } = state.participants.find(entry => entry.id === participantId);
  const count = (state.pingCount ?? 0) + 1;
  const ping = { scenario: scenarioOf(state, participantId), x, z, count };
  game.exploration = { ...state, pingCount: count, pings: { ...state.pings, [participantId]: ping } };
  return null;
}

// Devuelve las páginas por jugador: quien llega solo sabe a quién espera; reunidos, avanzan todos.
export function leaveRegion(game, participantId, map, door) {
  const state = game.exploration;
  const away = state.participants.filter(entry => entry.connected && (scenarioOf(state, entry.id) !== map.id
    || Math.hypot(entry.x - door.x, entry.z - door.z) > door.radius + GATHERED));
  const page = text => ({ id: door.id, node: null, title: door.prompt, text, options: [] });
  if (away.length) {
    return { [participantId]: page(`Falta por llegar: ${away.map(entry => entry.name).join(', ')}. Usa «Señalar» para avisar.`) };
  }
  game.exploration = flagged(state, EXIT_FLAG);
  return Object.fromEntries(state.participants.map(entry => [entry.id, page(EXIT_TEXT)]));
}
