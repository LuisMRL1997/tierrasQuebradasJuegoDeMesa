// Qué puede hacer el grupo en un mapa según su estado: interacciones, diálogos, accesos y encuentros.
import { applyEffects, meets } from './conditions.mjs';
import { springs, triggerOf } from './region-encounters.mjs';

const ONE_SHOT = new Set(['pickup']);

// Lo recogido por uno solo se anota a su nombre; lo compartido, para todo el grupo.
export const usedKey = (state, map, item) =>
  `${item.scope === 'individual' ? `${state.controlled}/` : ''}${map.id}/${item.id}`;

export const discoveredKey = (map, item) => `${map.id}/${item.id}`;

export function available(state, map, item) {
  if (!meets(state, item.requires)) return false;
  if (ONE_SHOT.has(item.kind) && state.used.includes(usedKey(state, map, item))) return false;
  return !(item.kind === 'encounter' && state.encounters.includes(triggerOf(map, item)));
}

const inRange = (item, { x, z }) => Math.hypot(item.x - x, item.z - z) <= item.radius;

// El servidor descubre el acecho al recibir la posición; aún no tiene por qué ser visible.
export function nearbyAmbush(state, map, position) {
  return map.interactions.find(item => inRange(item, position) && springs(map, item)
    && available(state, map, item)) ?? null;
}

export function nearest(state, map, position) {
  return [
    ...map.interactions.filter(item => visible(state, map, item)).map(item => ({ kind: 'interaction', item })),
    ...map.transitions.map(item => ({ kind: 'transition', item }))
  ].filter(entry => inRange(entry.item, position))
    .sort((a, b) => Math.hypot(a.item.x - position.x, a.item.z - position.z)
      - Math.hypot(b.item.x - position.x, b.item.z - position.z))[0] ?? null;
}

// Lo oculto se descubre al pasar cerca.
export function discover(state, map, position) {
  const found = map.interactions.filter(item => item.hidden && available(state, map, item)
    && inRange(item, position) && !state.discovered.includes(discoveredKey(map, item)));
  if (!found.length) return { state, found };
  const discovered = [...state.discovered, ...found.map(item => discoveredKey(map, item))];
  return { state: { ...state, discovered }, found };
}

export const visible = (state, map, item) =>
  available(state, map, item) && (!item.hidden || state.discovered.includes(discoveredKey(map, item)));

function page(state, item, node) {
  return {
    id: item.id, node: node?.id ?? null, title: item.title, text: node?.text ?? item.text,
    options: (node?.options ?? []).filter(option => meets(state, option.requires))
  };
}

export function open(state, map, item) {
  const key = usedKey(state, map, item);
  const first = !state.used.includes(key);
  let next = first ? { ...applyEffects(state, item.effects), used: [...state.used, key] } : state;
  if (!first && item.kind === 'clue') {
    next = applyEffects(next, item.effects?.filter(effect => effect.startsWith('set:')));
  }
  if (first && item.kind === 'pickup') next = applyEffects(next, [`give:${item.id}`]);
  return { state: next, page: page(next, item, item.nodes?.[0]) };
}

export function choose(state, item, option) {
  if (!meets(state, option.requires)) return { state, page: null, encounter: null };
  const next = applyEffects(state, option.effects);
  const node = item.nodes.find(entry => entry.id === option.next);
  return { state: next, page: node ? page(next, item, node) : null, encounter: option.encounter ?? null };
}

// Un acceso desbloqueado sigue abierto aunque después dejen de cumplirse sus condiciones.
export function pass(state, map, transition) {
  const key = `${map.id}/${transition.id}`;
  const passable = state.unlocked.includes(key) || state.unlocked.includes(transition.id)
    || meets(state, transition.requires);
  if (!passable) return { state, allowed: false };
  const remember = (transition.hidden || transition.requires?.length) && !state.unlocked.includes(key);
  return { state: remember ? { ...state, unlocked: [...state.unlocked, key] } : state, allowed: true };
}
