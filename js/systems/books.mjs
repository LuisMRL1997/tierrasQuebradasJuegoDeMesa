import { reconcileBookLoot } from '../campaign/spoils.mjs';
import { BOOKS } from '../data/books.mjs';

export function consumeBook(state, p, key, catalog = BOOKS) {
  // Primero se gasta el ejemplar propio; después, los de la bolsa común.
  const source = p?.books?.[key] > 0 ? p.books : state?.books;
  if (!Object.hasOwn(catalog, key) || !source?.[key]) return false;
  source[key]--;
  if (source === state.books) reconcileBookLoot(state, key, p.id);
  if (catalog[key].talent) p.tp = (p.tp || 0) + 1;
  else p.bookAttrs[catalog[key].attribute]++;
  return true;
}

export function bookResult(p, key, { catalog = BOOKS, attributeNames, effectiveAttr, wisdomFree }) {
  const b = catalog[key];
  if (b.talent) return 'Puntos de talento: ' + (p.tp || 0) + ' → ' + ((p.tp || 0) + 1);
  const i = b.attribute;
  return attributeNames[i] + ': ' + effectiveAttr(p, i) + ' → ' + (effectiveAttr(p, i) + 1) +
    (i === 2 ? ' · Puntos de habilidad: ' + wisdomFree(p) + ' → ' + (wisdomFree(p) + 1) : '');
}

export function bookAttributeBonus(p, i) {
  return p?.bookAttrs?.[i] || 0;
}

export function initializeBookInventory(x, catalog = BOOKS) {
  x.books = x.books && typeof x.books === 'object' ? x.books : {};
  for (const k of Object.keys(catalog)) x.books[k] = Number.isSafeInteger(x.books[k]) && x.books[k] >= 0 ? x.books[k] : 0;
}

export function initializePartyBookAttrs(p, attrCount) {
  p.bookAttrs = Array.isArray(p.bookAttrs) && p.bookAttrs.length === attrCount ? p.bookAttrs : Array(attrCount).fill(0);
  p.bookAttrs = p.bookAttrs.map(n => Number.isSafeInteger(n) && n >= 0 ? n : 0);
}

export function validatePartyBookAttrs(p, attrCount) {
  return Array.isArray(p?.bookAttrs) && p.bookAttrs.length === attrCount &&
    p.bookAttrs.every(n => Number.isSafeInteger(n) && n >= 0);
}

export function validateBookInventory(books, catalog = BOOKS) {
  if (!books || typeof books !== 'object' || Array.isArray(books)) return false;
  return Object.keys(catalog).every(k => !Object.hasOwn(books, k) ||
    (Number.isSafeInteger(books[k]) && books[k] >= 0));
}
