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
