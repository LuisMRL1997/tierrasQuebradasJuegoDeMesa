import { createWalker } from '../scenarios3d/collision.mjs';
import { MAPS } from '../data/maps.mjs';
import { findEncounter, sideEncounter, triggerOf } from '../exploration/region-encounters.mjs';

const models = {
  rat: 'rata_parda', serpent: 'serpiente_verde', knifer: 'cuchillera',
  thug: 'vagabundo_cazal', burglar: 'alveric', bruiser: 'vagabundo_cazal',
  mobster: 'alveric', sewerCrocodile: 'cocodrilo_alcantarillas', ratPrince: 'principe_rata'
};

export function cazalCombatants(map, level = 1, playerCount = 1) {
  const walker = createWalker(map);
  return map.interactions.flatMap(item => {
    const id = triggerOf(map, item);
    if (!id) return [];
    const definition = findEncounter(map, id);
    const stage = MAPS[definition.stage];
    const party = definition.side === 'ratPrince' ? Array.from({ length: playerCount }, () => ({ level })) : [{ level }];
    const { roster, reward } = definition.side ? sideEncounter(definition, party) : {
      roster: Array.from({ length: stage.count }, () => ({
        foeKind: definition.stage === 0 ? 'thug' : 'knifer', name: definition.foe, hp: stage.hp, dmg: stage.dmg
      })),
      reward: { coins: stage.reward, xp: stage.xp }
    };
    return roster.flatMap((foe, index) => {
      const angle = index * Math.PI * 2 / roster.length;
      const radius = index ? 1.25 : 0;
      const point = walker.nearestFree(item.x + Math.cos(angle) * radius, item.z + Math.sin(angle) * radius);
      const kind = foe.foeKind;
      return point ? [{
        ...point, id: `${map.id}/${id}/${index}`, kind, model: models[kind],
        foe, encounter: id, encounterReward: reward
      }] : [];
    });
  });
}
