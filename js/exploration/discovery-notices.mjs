// Presentación del conocimiento ya confirmado, no de lo que contiene el mapa.
const DUNGEONS = new Set(['cazal-sewers', 'cazal-mafia-house', 'cazal-rat-caves']);
const SECRET_KINDS = new Set(['chest', 'pickup', 'examine', undefined]);

export function discoveryNotices(before, after, map) {
  if (!before || !map || after.scenario !== map.id || after.combat) return [];
  const notices = [];
  if (after.visited.includes(map.id) && !before.visited.includes(map.id)) {
    const dungeon = DUNGEONS.has(map.id);
    notices.push({
      kind: dungeon ? 'dungeon' : 'place',
      title: dungeon ? 'Mazmorra descubierta' : 'Lugar descubierto',
      name: map.name
    });
  }
  // La niebla y las posiciones cambian mucho más a menudo que los secretos.
  if (after.discovered.length === before.discovered.length) return notices;
  const known = new Set(before.discovered);
  const newlyKnown = new Set(after.discovered.filter(key => !known.has(key)));
  for (const item of map.interactions) {
    if (!item.hidden || !newlyKnown.has(`${map.id}/${item.id}`)) continue;
    const clue = item.kind === 'clue';
    if (!clue && !SECRET_KINDS.has(item.kind)) continue;
    // No anticipar enemigos ocultos, contenido de cofres ni texto de las pistas.
    notices.push({
      kind: clue ? 'clue' : 'secret',
      title: clue ? 'Pista descubierta' : 'Secreto descubierto',
      name: item.title
    });
  }
  return notices;
}
