import { cazalPresentation } from './cazal-pilot/presentation.mjs';
import { sewerPresentation } from './sewer-pilot/presentation.mjs';
import { interiorPresentation } from './interior-pilot/presentation.mjs';

export function explorationPresentation(map) {
  return cazalPresentation(map) ?? sewerPresentation(map) ?? interiorPresentation(map);
}
