import { regionOf } from '../scenarios3d/battle-region.mjs';
import { cavePresentation } from '../scenarios3d/cave-pilot/presentation.mjs';
import { cazalPresentation } from '../scenarios3d/cazal-pilot/presentation.mjs';
import { interiorPresentation } from '../scenarios3d/interior-pilot/presentation.mjs';
import { sewerPresentation } from '../scenarios3d/sewer-pilot/presentation.mjs';

export function arenaPresentation(map) {
  const board = regionOf(map);
  return cavePresentation(map, { tactical: true }) ?? cazalPresentation(map, { board }) ?? sewerPresentation(map, { board })
    ?? interiorPresentation(map, { tactical: true });
}
