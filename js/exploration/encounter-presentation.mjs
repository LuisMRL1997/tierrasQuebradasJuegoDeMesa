import { mapUnit } from '../combat3d/unit-mapper.mjs';
import { findEncounter, sideEncounter, triggerOf } from './region-encounters.mjs';
import { visible } from './story.mjs';

const presentation = {
  dumpRats: { line: '¡Chik, chik, chik!', sound: 'amb.scrabble' },
  caveRatsTunnel: { line: '¡Chik! ¡Chik! ¡Chik!', sound: 'amb.scrabble' },
  caveRatsFork: { line: '¡Chik! El chillido rebota en las dos galerías.', sound: 'amb.scrabble' },
  caveRatsRoots: { line: '¡Chik! Algo se revuelve bajo las raíces.', sound: 'amb.scrabble' },
  ratPrince: { line: 'La criatura se alza sobre los huesos y golpea la roca con las garras.', sound: 'amb.scrabble' },
  collectorRats: { line: '¡Chik! Las ratas cruzan la pasarela.', sound: 'amb.scrabble' },
  sluiceSnakes: { line: 'Sssss… Algo ondula bajo la rejilla.', sound: 'amb.hiss' },
  mafiaWatch: { line: '¿Quién demonios os ha dejado entrar?' },
  mafiaCollectors: { line: '¡Tenemos intrusos! Proteged las cajas.' },
  sewerSnakes: { line: 'Sssssss…', sound: 'amb.hiss' },
  alleyThugs: { line: 'Mal sitio para pasear. Soltad lo que lleváis.' },
  alleyBurglars: { line: 'Mirad lo que tenemos aquí. Hoy estamos de suerte.' },
  alleyBruisers: { line: 'Este callejón tiene dueño.' },
  sewerCrocodile: { line: 'El agua se agita. Un gruñido sube del canal.', sound: 'amb.crocodile', sink: 0.09 },
  mobsterBoss: { line: 'Pasad a mi despacho. Cerrad la puerta.' },
  'banda-almacen': { line: 'Dejad las cajas. Tenemos visita.', silhouette: 'hostigador' },
  'acecho-cazal': { silhouette: 'hostigador' }
};

const presentationOf = definition => definition && presentation[definition.side ?? definition.id];

export function encounterFigures(map, party) {
  return map.interactions.flatMap(item => {
    if (item.kind !== 'encounter') return [];
    const id = triggerOf(map, item);
    const definition = findEncounter(map, id);
    const art = presentationOf(definition);
    if (!art) return [];
    const roster = definition.side
      ? sideEncounter(definition, party.length ? party : [{}]).roster
      : [{ name: definition.foe, archetype: art.silhouette }];
    const models = roster.slice(0, 3).map(unit => mapUnit(unit, 'enemy'))
      .filter(model => model.kind === 'creature' || model.kind === 'monster');
    return [{ id, item, models, sink: art.sink ?? 0 }];
  });
}

export function showsEncounter(map, state, item) {
  return visible(state, map, item);
}

export function nearbyEncounter(item, point, radius) {
  return Math.hypot(item.x - point.x, item.z - point.z) <= radius + item.radius;
}

export function encounterOpening(map, previous, next) {
  const { combat } = next;
  if (!previous || previous.combat || combat?.scenario !== map.id) return null;
  const art = presentationOf(findEncounter(map, combat.encounter));
  return art?.line ? { line: art.line, sound: art.sound ?? null } : null;
}
