import { cazalPresentation } from './cazal-pilot/presentation.mjs';
import { sewerPresentation } from './sewer-pilot/presentation.mjs';

export function explorationPresentation(map) {
  return cazalPresentation(map) ?? sewerPresentation(map);
}
