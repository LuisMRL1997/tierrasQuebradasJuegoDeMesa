import { architecture } from './architecture.mjs';
import { industrial } from './industrial.mjs';
import { interior } from './interior.mjs';
import { nature } from './nature.mjs';
import { setting } from './setting.mjs';
import { caves } from './caves.mjs';
import { construction } from './construction.mjs';
import { dwellings } from './dwellings.mjs';
import { furniture } from './furniture.mjs';
import { vehicles } from './vehicles.mjs';

export const catalog = Object.freeze({ ...architecture, ...interior, ...industrial, ...nature, ...setting,
  ...vehicles, ...dwellings, ...furniture,
  ...construction, ...caves });

export const categories = () => [...new Set(Object.values(catalog).map(entry => entry.category))];

// Rectángulos [x, z, ancho, fondo] en coordenadas locales del recurso.
export function footprintOf(entry, size, options) {
  return entry.footprint ? entry.footprint(size, options) : [[0, 0, size[0], size[2]]];
}

export function lightOf(entry, options) {
  return typeof entry.light === 'function' ? entry.light(options) : entry.light;
}
