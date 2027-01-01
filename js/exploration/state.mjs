import { validSurvey } from './spatial-discovery.mjs';

// Estado lógico de la exploración: serializable, sin objetos gráficos. Cada operación devuelve otro estado.
export const EXPLORATION_VERSION = 1;
export const MAX_PARTICIPANTS = 4;
export const STORAGE_KEY = 'tq:exploration:v1';

export function createState(scenario, participants = []) {
  const empty = {
    version: EXPLORATION_VERSION, scenario, participants: [], controlled: null, flags: [], items: [],
    unlocked: [], used: [], quests: {}, encounters: [], discovered: [], visited: [], surveyed: {}, combat: null
  };
  return participants.reduce(join, empty);
}

export function join(state, { id, name, x = 0, z = 0, rotation = 0 }) {
  if (state.participants.some(item => item.id === id)) throw new Error(`«${id}» ya está en la exploración.`);
  if (state.participants.length >= MAX_PARTICIPANTS) throw new Error('El grupo admite cuatro participantes.');
  const participant = { id, name, x, z, rotation, connected: true };
  return { ...state, participants: [...state.participants, participant], controlled: state.controlled ?? id };
}

const present = state => state.participants.filter(item => item.connected);
const reassign = state => (present(state).some(item => item.id === state.controlled)
  ? state : { ...state, controlled: present(state)[0]?.id ?? null });

export const leave = (state, id) =>
  reassign({ ...state, participants: state.participants.filter(item => item.id !== id) });

const patch = (state, id, change) =>
  ({ ...state, participants: state.participants.map(item => (item.id === id ? { ...item, ...change } : item)) });

// Quien se desconecta conserva su sitio y vuelve a él.
export const setConnected = (state, id, connected) => reassign(patch(state, id, { connected }));

export function control(state, id) {
  return present(state).some(item => item.id === id) ? { ...state, controlled: id } : state;
}

export const move = (state, id, { x, z, rotation }) =>
  patch(state, id, { x, z, ...(rotation !== undefined && { rotation }) });

// Online cada jugador puede estar en una subzona distinta; sin dato propio está donde el grupo.
export const scenarioOf = (state, id) => state.participants.find(item => item.id === id)?.scenario ?? state.scenario;

export function relocate(state, id, scenario, position) {
  const visited = state.visited.includes(scenario) ? state.visited : [...state.visited, scenario];
  return { ...patch(state, id, { ...position, scenario }), visited };
}

// El grupo cambia de escenario a la vez.
export function travel(state, scenario, positions) {
  const visited = state.visited.includes(scenario) ? state.visited : [...state.visited, scenario];
  const moved = positions.reduce((next, { id, ...place }) => move(next, id, place), state);
  const participants = moved.participants.map(({ scenario: own, ...item }) => item);
  return { ...moved, participants, scenario, visited };
}

export function beginCombat(state, encounter, participants) {
  if (state.combat) throw new Error('Ya hay un combate en curso.');
  const returnTo = participants.map(({ ref, returnTo: place }) => ({ id: ref, ...place }));
  return { ...state, combat: { encounter, scenario: state.scenario, returnTo } };
}

// Al terminar se vuelve al mismo lugar; solo la victoria da el encuentro por superado.
export function endCombat(state, won) {
  if (!state.combat) return state;
  const { encounter, returnTo } = state.combat;
  const next = returnTo.reduce((current, { id, ...place }) => move(current, id, place), state);
  const encounters = won && !next.encounters.includes(encounter) ? [...next.encounters, encounter] : next.encounters;
  return { ...next, encounters, combat: null };
}

const isList = value => Array.isArray(value) && value.every(item => typeof item === 'string');
const isPlace = item => item && typeof item.id === 'string' && Number.isFinite(item.x) && Number.isFinite(item.z);

// La oficina cambió de nombre: los guardados anteriores conservan el progreso.
const RENAMED = { 'albrecht-office': 'alveric-office', 'hablar-albrecht': 'hablar-alveric' };

export function parseState(text) {
  const state = JSON.parse(text, (_, value) => (Object.hasOwn(RENAMED, value) ? RENAMED[value] : value));
  const valid = state?.version === EXPLORATION_VERSION && typeof state.scenario === 'string'
    && ['flags', 'items', 'unlocked', 'used', 'encounters', 'discovered'].every(key => isList(state[key]))
    && state.quests !== null && typeof state.quests === 'object'
    && Array.isArray(state.participants) && state.participants.length <= MAX_PARTICIPANTS
    && state.participants.every(isPlace)
    && (state.combat === null || (typeof state.combat?.encounter === 'string'
      && Array.isArray(state.combat.returnTo) && state.combat.returnTo.every(isPlace)));
  if (!valid || !isList(state.visited ?? []) || !validSurvey(state.surveyed ?? {})) {
    throw new Error('El estado de exploración guardado no es válido.');
  }
  // Los guardados anteriores no anotaban los escenarios visitados.
  return { ...state, visited: state.visited ?? [state.scenario], surveyed: state.surveyed ?? {} };
}
