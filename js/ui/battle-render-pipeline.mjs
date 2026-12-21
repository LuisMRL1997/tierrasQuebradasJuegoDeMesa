// Orden de las capas de presentación; cada capa conserva su punto de ejecución.
import { backpack } from './battle-inventory-controls.mjs';
import { familiar, fire, air, water, earth, automaticTurn, wild, normality, distortion, storm, ether, arcane, arcaneMastery, echo } from './battle-school-controls.mjs';
import { burrow, barbarianAmmo, bounce, shot, bladeStorm, bone, turret, pulse, shoulderTurrets, harpoon, enemyStatus } from './battle-tactical-controls.mjs';
import { actionMenu, enemyHazards } from './battle-menu-controls.mjs';

export function composeBattleRenderer(base, context) {
  return [
    backpack, familiar, fire, air, water, earth, automaticTurn,
    wild, normality, distortion, storm, ether, arcane, arcaneMastery, echo,
    burrow, barbarianAmmo, bounce, shot, bladeStorm, bone, turret,
    pulse, shoulderTurrets, harpoon, enemyStatus, actionMenu, enemyHazards
  ].reduce((previous, decorate) => decorate(previous, context), base);
}
