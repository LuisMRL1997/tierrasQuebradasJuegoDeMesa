import { abilities as theurge } from '../data/classes/aruspice/abilities.mjs';
import { abilities as dowser } from '../data/classes/conjurador/abilities.mjs';
import { abilities as sorcerer } from '../data/classes/evocador/abilities.mjs';
import { abilities as barbarian } from '../data/classes/barbaro/abilities.mjs';
import { abilities as enchanter } from '../data/classes/encantador/abilities.mjs';
import { DEFAULT_BARS, SKILLS } from './balance.mjs';

const kits = {
  arcanista: { name: 'Arcanista', skills: SKILLS, bars: DEFAULT_BARS, weapon: 'sword' },
  aruspice: { name: 'Teurgo', weapon: 'sword', skills: {
    spiral: { name: theurge.spiral[0], type: 'projectile', range: 8, speed: 18, damage: 3, heal: 3, fv: 2, cooldown: 2 },
    heal: { name: 'Sanación', type: 'heal', range: 4, heal: 6, fv: 3, cooldown: 4 },
    vine: { name: theurge.vine[0], type: 'projectile', range: 6, speed: 17, damage: 2, root: 2, fv: 2, cooldown: 3 },
    immolate: { name: dowser.immolate[0], type: 'beam', range: 6, damage: 2, burn: 3, fv: 2, cooldown: 4 }
  } },
  conjurador: { name: 'Zahorí', weapon: 'sword', skills: {
    fireball: { name: dowser.fireball[0], type: 'projectile', range: 8, speed: 13, damage: 5, fv: 3, cooldown: 2.5 },
    surf: { name: dowser.surf[0], type: 'dash', range: 4, fv: 2, cooldown: 3 },
    electricpulse: { name: dowser.electricpulse[0], type: 'projectile', range: 7, speed: 25, damage: 3, piercing: true, fv: 2, cooldown: 2 },
    fireFamiliar: { name: 'Familiar de fuego', type: 'summon', range: 1.5, duration: 12, summon: 'León de fuego', model: 'leon_fuego', fv: 4, cooldown: 14 }
  } },
  evocador: { name: 'Hechicero', weapon: 'sword', skills: {
    viridian: { name: sorcerer.viridian[0], type: 'projectile', range: 8, speed: 22, damage: 4, piercing: true, fv: 2, cooldown: 1.8 },
    barrier: { name: sorcerer.barrier[0], type: 'barrier', range: 2, duration: 6, fv: 3, cooldown: 8 }
  } },
  barbaro: { name: 'Bárbaro', weapon: 'axe', skills: {
    strike: { name: barbarian.strike[0], type: 'arc', range: 1.7, angle: 1.15, damage: 6, fv: 2, cooldown: 2 },
    charge: { name: barbarian.charge[0], type: 'dash', range: 3.2, damage: 4, fv: 2, cooldown: 3 },
    baFury: { name: barbarian.baFury[0], type: 'area', range: 2.8, damage: 3, fv: 2, cooldown: 4 }
  } },
  encantador: { name: 'Encantador', weapon: 'ranged', skills: {
    pulse: { name: enchanter.pulse[0], type: 'projectile', range: 8, speed: 25, damage: 4, fv: 2, cooldown: 1.6 },
    overload: { name: enchanter.overload[0], type: 'area', range: 2.6, damage: 4, fv: 3, cooldown: 3.4 }
  } }
};

export const KITS = Object.fromEntries(Object.entries(kits).map(([id, kit]) => {
  const skills = Object.keys(kit.skills);
  return [id, { ...kit, bars: kit.bars ?? Array.from({ length: 3 }, (_, row) =>
    Array.from({ length: 4 }, (_, slot) => skills[(row + slot) % skills.length])) }];
}));
