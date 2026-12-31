import { playsExplored } from '../exploration/campaign.mjs';

// Qué sustituye al refugio: 'over' (Game Over), 'explore' o null (se queda en el refugio).
export function campRedirect(adventure, game) {
  if (!playsExplored(game)) return null;
  if (game.phase === 'lost' && (adventure || game.exploration)) return 'over';
  return adventure ? 'explore' : null;
}

// «Campaña» se juega explorando. La expedición de refugio se conserva para el futuro modo infinito
// y solo se abre con ?modo=expedicion.
export function createCampaignEntry(location) {
  const params = new URLSearchParams(location.search);
  if (params.get('modo') === 'expedicion') return null;
  return {
    create: params.get('campana') === 'nueva',
    enter: slot => location.assign(`explore.html?group=${encodeURIComponent(slot)}`)
  };
}
