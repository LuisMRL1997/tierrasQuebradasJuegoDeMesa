import { FOE_SKILLS, REGION_FOES } from '../data/region-foes.mjs';
import { turns } from './timing.mjs';

const bruiser = { type: 'arc', range: 0.95, angle: 0.65, windup: 0.42, cooldown: 1.05 };
const shooter = { type: 'projectile', range: 7, reach: 5.5, speed: 12, retreat: 2.2, windup: 0.62, cooldown: 1.6 };
const skirmisher = { type: 'arc', range: 1.1, angle: 0.5, windup: 0.36, cooldown: 1.15, flank: true };
const heavy = { type: 'arc', range: 1.25, angle: 0.76, windup: 0.66, cooldown: 1.3 };

export function enemyPattern(kind, ranged) {
  if (ranged) return shooter;
  if (kind === 'knifer' || kind === 'serpent') return skirmisher;
  if (kind === 'bruiser' || kind === 'sewerCrocodile') return heavy;
  return bruiser;
}

export function regionTechnique(unit, time, range) {
  for (const id of unit.foe?.foeSkills ?? REGION_FOES[unit.kind].skills) {
    const technique = FOE_SKILLS[id];
    if (!technique || (unit.cooldowns[id] ?? 0) > time) continue;
    if (technique.effect === 'heal' && unit.hp * 2 >= unit.maxHp) continue;
    const base = id === 'caneStrike' ? heavy : unit.pattern;
    const pattern = id === 'pointBlank' ? { ...base, reach: 2, range: 2 } : base;
    if (range > (pattern.reach ?? pattern.range)) continue;
    return { ...pattern, technique: id, name: technique.name, recharge: turns(technique.cooldown),
      damage: unit.damage + technique.damage, root: technique.effect === 'root' ? turns(1) : 0,
      wear: technique.effect === 'wear', bleed: technique.effect === 'bleed', selfHeal: technique.effect === 'heal' };
  }
}
