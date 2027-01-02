import { abilities } from '../data/classes/arcanista/abilities.mjs';

export const BALANCE = {
  sprint: 1.7, sprintCost: 14, recoverySpeed: 0.45, saveCooldown: 9, hitHeight: 0.8, masteryInterval: 3,
  inputBuffer: 0.12, sprintRamp: 0.12,
  recovery: {
    potion: { duration: 0, hp: 9 }, bread: { duration: 2, hp: 6 }, water: { duration: 2, fv: 6 },
    rest: { duration: 4, hp: 8, fv: 8 }, repair: { duration: 3 }
  }
};

export const WEAPONS = {
  dagger: { type: 'arc', range: 0.95, angle: 0.55, damage: 2, cooldown: 0.30 },
  sword: { type: 'arc', range: 1.35, angle: 0.9, damage: 3, cooldown: 0.55 },
  axe: { type: 'arc', range: 1.5, angle: 1.2, damage: 4, cooldown: 0.85 },
  blunt: { type: 'arc', range: 1.3, angle: 0.7, damage: 5, cooldown: 0.95 },
  spear: { type: 'arc', range: 2.05, angle: 0.32, damage: 3, cooldown: 0.65 },
  ranged: { type: 'projectile', range: 9, speed: 22, damage: 2, cooldown: 0.64 },
  thrown: { type: 'projectile', range: 7, speed: 14, damage: 4, cooldown: 0.7, ammo: 'thrown' }
};

const arcanista = {
  acDis: { type: 'beam', range: 10, damage: 5, fv: 3, cooldown: 2.4 },
  acTeleport: { type: 'dash', range: 4.2, fv: 3, cooldown: 3.3 },
  acPull: { type: 'arc', range: 5, angle: 0.68, force: -2.2, fv: 2, cooldown: 3 },
  acPush: { type: 'arc', range: 4.3, angle: 0.8, force: 2.4, damage: 2, fv: 2, cooldown: 2.8 },
  acVoid: { type: 'arc', range: 2.7, angle: 0.85, damage: 4, fv: 2, cooldown: 1.35 },
  acVolley: { type: 'projectile', range: 9, speed: 21, damage: 2, count: 3, fv: 3, cooldown: 2.1 }
};

export const SKILLS = Object.fromEntries(Object.entries(arcanista)
  .map(([id, skill]) => [id, { name: id === 'acPush' ? 'Repulsión' : abilities[id][0], ...skill }]));

export const DEFAULT_BARS = [
  ['acDis', 'acTeleport', 'acVoid', 'acVolley'],
  ['acPull', 'acPush', 'acTeleport', 'acDis'],
  ['acVoid', 'acVolley', 'acPull', 'acPush']
];

export function scaleEnemy(base, playerCount) {
  const extra = Number.isSafeInteger(playerCount) && playerCount > 1 ? playerCount - 1 : 0;
  return {
    hp: Math.ceil(base.hp * (1 + 0.5 * extra)),
    damage: Math.ceil(base.dmg * (1 + 0.3 * extra))
  };
}

export function unitStats({ aguante = 0, espiritu = 0, pericia = 0, agilidad = 0, suerte = 0,
  fuerza = 0, intelecto = 0, astucia = 0, versatilidad = 0, maestria = 0 } = {}) {
  const general = Math.floor(versatilidad / 3);
  return {
    maxHp: 22 + aguante * 2 + 2 * general,
    maxFv: 9 + espiritu * 2 + Math.floor(intelecto / 5) + Math.floor(versatilidad / 4),
    maxStamina: 20 + aguante + pericia * 0.25,
    hpRegen: 0.12 + aguante * 0.035, fvRegen: 0.8 + espiritu * 0.1, staminaRegen: 8 + agilidad * 0.5,
    speed: 2.5 + agilidad * 0.09, saves: Math.floor(pericia / 10), crit: Math.min(0.75, 0.14 + suerte * 0.025),
    equipmentBudget: fuerza, relicSlots: 2 + Math.floor(fuerza / 4), learningBudget: 1 + intelecto,
    general, single: Math.floor(astucia / 2), area: Math.floor(astucia / 3), penetration: Math.floor(astucia / 4),
    mastery: Math.floor(maestria / 3)
  };
}
