import { REGION_FOES } from '../data/region-foes.mjs';
import { hasRelic } from './relics.mjs';

export const isCrownRat = unit => unit.foeKind === 'rat' && unit.id === `fRat-${unit.owner}`;

function adjacentCell(unit, free) {
  for (let x = unit.x - 1; x <= unit.x + 1; x++) {
    for (let y = unit.y - 1; y <= unit.y + 1; y++) {
      if ((x !== unit.x || y !== unit.y) && free(x, y)) return { x, y };
    }
  }
  return null;
}

function rat(cell, id, name) {
  const { hp, dmg, mobility, agility } = REGION_FOES.rat;
  return { ...cell, id, name, foeKind: 'rat', hp, max: hp, dmg, mobility50: mobility, agility, armor: 0, range: 1 };
}

export function callBurrowRat(state, prince, free, log) {
  if (prince.foeKind !== 'ratPrince' || prince.burrowCallRound === state.round) return false;
  prince.burrowCallRound = state.round;
  prince.burrowCalls = (prince.burrowCalls ?? 0) + 1;
  if (prince.burrowCalls % 5 || state.enemies.length >= 80) return false;
  const cell = adjacentCell(prince, free);
  if (!cell) return false;
  state.enemies.push({
    ...rat(cell, `eRat-${prince.id}-${prince.burrowCalls}`, 'Rata de la madriguera'),
    owner57: prince.id, maxActions: 1, armorDur: 0, stun: 0, root: 0
  });
  log('Llamada de la madriguera: el Príncipe Rata atrae una rata.');
  return true;
}

export function summonCrownRats(state, free, log) {
  for (const unit of state.party) {
    if (unit.hp <= 0 || unit.ratCrownEncounter === state.encounterId
      || !hasRelic(unit, 'ratPrinceCrown', state.relicInventory)) continue;
    unit.ratCrownEncounter = state.encounterId;
    const cell = adjacentCell(unit, free);
    if (!cell) continue;
    state.fam.push({ ...rat(cell, `fRat-${unit.id}`, 'Rata aliada'), owner: unit.id });
    log(unit.name + ' · la corona atrae una rata aliada.');
  }
}
