// Contenedores de un solo uso: se registran una vez por campaña y su resultado queda guardado.
import { ITEMS } from '../data/items.mjs';
import { BOOKS } from '../data/books.mjs';
import { CONTAINER_TYPES } from '../data/loot-tables.mjs';
import { THROW_ITEMS } from '../data/throwables.mjs';
import { rollLoot } from './loot-roll.mjs';

const give = (hero, { category, key }) => {
  if (category === 'book') {
    hero.books ??= {};
    hero.books[key] = (hero.books[key] ?? 0) + 1;
    return;
  }
  hero.inventory ??= {};
  hero.inventory[key] = (hero.inventory[key] ?? 0) + 1;
  // La bolsa rellena los arrojadizos en cada combate: los encontrados se anotan aparte.
  if (Object.hasOwn(THROW_ITEMS, key)) hero.extraAmmo = { ...hero.extraAmmo, [key]: (hero.extraAmmo?.[key] ?? 0) + 1 };
};

// «searcher» (id del héroe) solo se indica online: cobra y se queda todo lo que encuentra.
// Sin él (partida individual), el dinero va al grupo y el objeto espera destinatario.
export function searchContainer(game, { id, type, searcher = null }, random) {
  const definition = CONTAINER_TYPES[type];
  if (!definition) throw new Error('Contenedor desconocido.');
  if (game.containers?.[id]) return { ok: false, message: definition.name + ' ya registrado.' };
  const hero = searcher ? game.party.find(unit => unit.id === searcher) : null;
  if (searcher && !hero) throw new Error('El personaje no pertenece al grupo.');
  const loot = rollLoot(definition.table, random);
  const owner = hero ?? (game.party.length === 1 ? game.party[0] : null);
  const record = { type, loot, searcher, owner: null };
  if (loot.category === 'coins') {
    if (searcher) game.wallets = { ...game.wallets, [searcher]: (game.wallets?.[searcher] ?? 0) + loot.amount };
    else game.gold = (game.gold ?? 0) + loot.amount;
  } else if (owner) {
    give(owner, loot);
    record.owner = owner.id;
  }
  game.containers = { ...game.containers, [id]: record };
  return { ok: true, record };
}

export function claimContainerItem(game, id, heroId) {
  const record = game.containers?.[id];
  const hero = game.party.find(unit => unit.id === heroId);
  if (!hero || !record || record.loot.category === 'coins' || record.owner) return false;
  give(hero, record.loot);
  record.owner = hero.id;
  return true;
}

export function validContainers(containers) {
  if (containers === undefined) return true;
  if (!containers || typeof containers !== 'object' || Array.isArray(containers)) return false;
  return Object.values(containers).every(record => Object.hasOwn(CONTAINER_TYPES, record?.type) &&
    (record.loot?.category === 'coins'
      ? Number.isSafeInteger(record.loot.amount) && record.loot.amount >= 0
      : record.loot?.category === 'item' && Object.hasOwn(ITEMS, record.loot.key)
        || record.loot?.category === 'book' && Object.hasOwn(BOOKS, record.loot.key)));
}
