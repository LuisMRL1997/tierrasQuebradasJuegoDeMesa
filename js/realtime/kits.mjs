import { abilities as theurge } from '../data/classes/aruspice/abilities.mjs';
import { abilities as dowser } from '../data/classes/conjurador/abilities.mjs';
import { abilities as sorcerer } from '../data/classes/evocador/abilities.mjs';
import { abilities as barbarian } from '../data/classes/barbaro/abilities.mjs';
import { abilities as enchanter } from '../data/classes/encantador/abilities.mjs';
import { abilities as mystic } from '../data/classes/mistico/abilities.mjs';
import { abilities as arcanist } from '../data/classes/arcanista/abilities.mjs';
import { DEFAULT_BARS, SKILLS } from './balance.mjs';
import { catalogCooldown, turns } from './timing.mjs';

const named = (catalog, skills) => Object.fromEntries(Object.entries(skills)
  .map(([id, skill]) => [id, { name: catalog[id][0], ...skill, cooldown: catalogCooldown(catalog[id][4], skill.cooldown) }]));

const kits = {
  arcanista: { name: 'Arcanista', bars: DEFAULT_BARS, weapon: 'sword', skills: {
    ...SKILLS, ...named(arcanist, {
      acDrain: { type: 'beam', range: 4, damage: 3, leech: 2, fv: 2, cooldown: 3 },
      acSing: { type: 'area', range: 2.5, damage: 4, force: -0.8, resource: 2, fv: 2, cooldown: 6 },
      acHaste: { type: 'boost', speed: 0.25, duration: 4, resource: 1, fv: 2, cooldown: 8 },
      acTransfusion: { type: 'restore', heal: 3, restoreFv: 2, resource: 1, fv: 0, cooldown: 5 }
    })
  } },
  aruspice: { name: 'Teúrgo', weapon: 'sword', skills: {
    spiral: { name: theurge.spiral[0], type: 'projectile', range: 8, speed: 18, damage: 3, heal: 3, fv: 2, cooldown: 2 },
    heal: { name: theurge.heal[0], type: 'heal', range: 4, heal: 6, fv: 3, cooldown: 4 },
    vine: { name: theurge.vine[0], type: 'projectile', range: 6, speed: 17, damage: 2, root: 2, fv: 2, cooldown: 3 },
    ...named(theurge, {
      rejuvenate: { type: 'heal', range: 4, heal: 2, renewal: 2, fv: 2, cooldown: 4 },
      boost: { type: 'boost', empower: 2, duration: 5, fv: 2, cooldown: 6 },
      thorns: { type: 'boost', reflect: 2, duration: 4, fv: 2, cooldown: 7 },
      corona: { type: 'area', range: 2.4, damage: 3, fv: 3, cooldown: 5 }
    })
  } },
  conjurador: { name: 'Zahorí', weapon: 'sword', skills: {
    fireball: { name: dowser.fireball[0], type: 'projectile', range: 8, speed: 13, damage: 5, fv: 3, cooldown: 2.5 },
    surf: { name: dowser.surf[0], type: 'dash', range: 4, damage: 2, drag: true, fv: 2, cooldown: turns(1) },
    electricpulse: { name: dowser.electricpulse[0], type: 'projectile', range: 7, speed: 25, damage: 3, piercing: true, fv: 2, cooldown: 2 },
    fireFamiliar: { name: dowser.familiar_fire[0], type: 'summon', range: 1.5, duration: 12, summon: 'León de fuego', model: 'leon_fuego', fv: 4, cooldown: 14 },
    immolate: { name: dowser.immolate[0], type: 'beam', range: 6, damage: 2, burn: 1, burnPower: 2, fv: 2, cooldown: 4 },
    ...named(dowser, {
      waterlash: { type: 'arc', range: 1.5, angle: 0.85, damage: 3, fv: 2, cooldown: 2 },
      windcut: { type: 'projectile', range: 7, speed: 22, damage: 2, piercing: true, fv: 2, cooldown: 2 },
      stonehit: { type: 'arc', range: 1.4, angle: 0.65, damage: 2, taunt: 3, fv: 2, cooldown: 3 },
      familiar_earth: { type: 'summon', range: 1.5, duration: 12, summon: 'Oso de tierra', model: 'oso_tierra', armor: 1, fv: 4, cooldown: 14 }
    })
  } },
  evocador: { name: 'Hechicero', weapon: 'sword', skills: {
    viridian: { name: sorcerer.viridian[0], type: 'projectile', range: 8, speed: 22, damage: 4, piercing: true, fv: 2, cooldown: 1.8 },
    barrier: { name: sorcerer.barrier[0], type: 'barrier', range: 2, duration: 6, fv: 3, cooldown: 8 },
    ...named(sorcerer, {
      evshield: { type: 'boost', guard: 2, duration: 4, fv: 2, cooldown: 6 },
      evcrystal: { type: 'projectile', range: 7, speed: 20, damage: 3, root: 1, fv: 2, cooldown: 3 },
      evchill: { type: 'arc', range: 1.4, angle: 0.7, damage: 2, slow: 1.5, daze: 1, fv: 2, cooldown: 3 },
      evShockWave: { type: 'area', range: 2.7, damage: 4, force: 0.8, fv: 3, cooldown: 5 }
    })
  } },
  barbaro: { name: 'Bárbaro', weapon: 'axe', skills: {
    strike: { name: barbarian.strike[0], type: 'arc', weapon: true, range: 1.7, angle: 1.15, damage: 6, fv: 2, cooldown: 2 },
    charge: { name: barbarian.charge[0], type: 'dash', weapon: true, range: 3.2, damage: 4, fv: 2, cooldown: 3 },
    baFury: { name: barbarian.baFury[0], type: 'area', range: 2.8, damage: 3, fv: 2, cooldown: 4 },
    ...named(barbarian, {
      rage: { type: 'arc', weapon: true, range: 1.7, angle: 0.8, damage: 7, fv: 2, cooldown: 4 },
      cry: { type: 'boost', empower: 3, duration: 5, fv: 2, cooldown: 5 },
      guardAura: { type: 'boost', guard: 2, duration: 5, fv: 2, cooldown: 7 },
      adrenaline: { type: 'boost', speed: 0.35, duration: 4, fv: 2, cooldown: 7 },
      baFrenzyCombat: { type: 'boost', empower: 2, speed: 0.2, duration: 5, resource: 2, fv: 0, cooldown: 8 },
      baFrenzyWar: { type: 'boost', empower: 4, duration: 5, resource: 2, fv: 0, cooldown: 8 },
      baFrenzyChallenge: { type: 'boost', guard: 3, duration: 5, taunt: 5, range: 4, resource: 2, fv: 0, cooldown: 8 }
    })
  } },
  encantador: { name: 'Encantador', weapon: 'ranged', skills: {
    pulse: { name: enchanter.pulse[0], type: 'projectile', range: 8, speed: 25, damage: 4, fv: 2, cooldown: 1.6 },
    overload: { name: enchanter.overload[0], type: 'area', range: 2.6, damage: 4, fv: 3, cooldown: 3.4 },
    ...named(enchanter, {
      turret: { type: 'summon', range: 1.5, duration: 12, summon: enchanter.turret[0], model: 'torreta',
        turret: true, fv: 4, cooldown: 14 },
      jet: { type: 'dash', range: 4, fv: 2, cooldown: 3 },
      enGrenade: { type: 'grenade', range: 4, radius: 1.5, delay: turns(1), damage: 5, fv: 3, cooldown: 5 },
      enRepair: { type: 'repair', fv: 2, heal: 1, duration: 3, cooldown: 7 },
      enHarpoon: { type: 'arc', range: 2, angle: 0.5, damage: 3, force: -0.7, fv: 2, cooldown: 3 }
    })
  } },
  mistico: { name: 'Místico', weapon: 'sword', skills: named(mystic, {
    imitate: { type: 'beam', range: 4.5, damage: 4, imprint: true, fv: 1, cooldown: 4 },
    echo: { type: 'beam', copy: true, damage: 2, fv: 1, cooldown: 2 },
    echoGuard: { type: 'boost', guard: 2, duration: 4, requiresImprint: true, fv: 1, cooldown: 5 },
    echoWave: { type: 'beam', copy: true, damage: 4, fv: 2, cooldown: 4 },
    echoBlow: { type: 'arc', copy: true, enemyCopy: true, damage: 2, fv: 1, cooldown: 1.5 },
    echoCast: { type: 'projectile', copy: true, enemyCopy: true, damage: 3, fv: 1, cooldown: 2.5 },
    link: { type: 'boost', allyEcho: true, range: 3, duration: 5, fv: 1, cooldown: 5 },
    mirror: { type: 'boost', allyEcho: true, range: 4, empower: 2, duration: 5, fv: 1, cooldown: 5 }
  }) }
};

export const KITS = Object.fromEntries(Object.entries(kits).map(([id, kit]) => {
  const skills = Object.keys(kit.skills);
  return [id, { ...kit, bars: kit.bars ?? Array.from({ length: 3 }, (_, row) =>
    Array.from({ length: 4 }, (_, slot) => skills[(row + slot) % skills.length])) }];
}));
