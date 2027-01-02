import { cazalPresentation } from './cazal-pilot/presentation.mjs';
import { sewerPresentation } from './sewer-pilot/presentation.mjs';
import { interiorPresentation } from './interior-pilot/presentation.mjs';
import { cavePresentation } from './cave-pilot/presentation.mjs';

export function explorationPresentation(map) {
  return cavePresentation(map) ?? cazalPresentation(map) ?? sewerPresentation(map) ?? interiorPresentation(map);
}
