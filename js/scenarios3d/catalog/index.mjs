import { architecture } from './architecture.mjs';
import { industrial } from './industrial.mjs';
import { interior } from './interior.mjs';
import { nature } from './nature.mjs';

export const catalog = Object.freeze({ ...architecture, ...interior, ...industrial, ...nature });

export const categories = () => [...new Set(Object.values(catalog).map(entry => entry.category))];

// Rectángulos [x, z, ancho, fondo] en coordenadas locales del recurso.
export function footprintOf(entry, size) {
  return entry.footprint ? entry.footprint(size) : [[0, 0, size[0], size[2]]];
}
