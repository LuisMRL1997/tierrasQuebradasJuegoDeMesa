import { CAZAL_REGION } from '../data/regions/cazal.mjs';

const maps = new Set(Object.values(CAZAL_REGION.subzones));
const TILE = 3;
const coordinate = value => Math.floor(value / TILE);
export const surveyTile = ({ x, z }) => `${coordinate(x)},${coordinate(z)}`;
const EMPTY = Object.freeze([]);

export const usesFog = map => maps.has(map.id);
export const surveyedTiles = (state, map) => usesFog(map) ? state.surveyed?.[map.id] ?? EMPTY : null;

export function revealNearby(state, map, position) {
  const previous = surveyedTiles(state, map);
  if (!previous) return state;
  const x = coordinate(position.x);
  const z = coordinate(position.z);
  const additions = [];
  for (let row = z - 1; row <= z + 1; row++) {
    if (row * TILE >= map.size.depth / 2 || (row + 1) * TILE <= -map.size.depth / 2) continue;
    for (let col = x - 1; col <= x + 1; col++) {
      const key = `${col},${row}`;
      if (col * TILE < map.size.width / 2 && (col + 1) * TILE > -map.size.width / 2 && !previous.includes(key)) {
        additions.push(key);
      }
    }
  }
  if (!additions.length) return state;
  return { ...state, surveyed: { ...state.surveyed, [map.id]: [...previous, ...additions] } };
}

export function knowsPosition(state, map, position) {
  const tiles = surveyedTiles(state, map);
  return !tiles || tiles.includes(surveyTile(position));
}

export function fogWindows(tiles) {
  return tiles?.map(key => {
    const [x, z] = key.split(',').map(Number);
    return { x: x * TILE, y: z * TILE, width: TILE, height: TILE };
  }) ?? null;
}

export function validSurvey(value) {
  return value && typeof value === 'object' && !Array.isArray(value) && Object.entries(value)
    .every(([map, tiles]) => maps.has(map) && Array.isArray(tiles)
      && tiles.length <= 4096 && new Set(tiles).size === tiles.length
      && tiles.every(tile => typeof tile === 'string' && /^-?\d{1,3},-?\d{1,3}$/.test(tile)));
}
