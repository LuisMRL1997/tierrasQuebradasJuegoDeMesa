// Lo que se cuenta al registrar un contenedor, igual en solitario y online.
import { claimContainerItem, searchContainer } from '../campaign/containers.mjs';
import { CONTAINER_TYPES } from '../data/loot-tables.mjs';
import { ITEMS } from '../data/items.mjs';
import { BOOKS } from '../data/books.mjs';

export function containerPage(game, key, item, { fresh }) {
  const record = game.containers[key];
  const name = id => game.party.find(unit => unit.id === id)?.name;
  const found = record.loot.category === 'coins' ? `${record.loot.amount} monedas`
    : (record.loot.category === 'book' ? BOOKS : ITEMS)[record.loot.key].name;
  const holder = name(record.owner ?? record.searcher);
  const pending = record.loot.category !== 'coins' && !record.owner;
  const text = [
    fresh && item.hidden ? item.text : '',
    fresh ? `Encontráis: ${found}.` : `Ya registrado. Contenía: ${found}.`,
    holder ? `Se lo queda ${holder}.` : '',
    !holder && record.loot.category === 'coins' ? 'Va al fondo común.' : '',
    pending ? '¿Quién lo recibe?' : ''
  ].filter(Boolean).join(' ');
  return {
    id: item.id, node: null, title: CONTAINER_TYPES[record.type].name, text,
    options: pending ? game.party.map(unit => ({ text: `Dar a ${unit.name}`, hero: unit.id })) : []
  };
}

// Modifica la partida recibida y devuelve la página que se muestra.
export function searchPage(game, { key, type, item, searcher = null }, random) {
  const { ok } = searchContainer(game, { id: key, type, searcher }, random);
  return containerPage(game, key, item, { fresh: ok });
}

export function claimPage(game, key, item, heroId) {
  claimContainerItem(game, key, heroId);
  return containerPage(game, key, item, { fresh: false });
}
