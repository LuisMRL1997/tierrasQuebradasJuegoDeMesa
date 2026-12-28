// API de los sistemas de geometría, validación, gasto y resolución de acciones.
export {createBoardQueries, findReachable, findZoneReach, findAttachedRoutes} from './combat-geometry.mjs';
export {validateBase, validateEnemyRestrictions, validateRelicAction} from './combat-targeting.mjs';
export {spendBase, spendRelicAction, createPhysicalReserve} from './combat-action-cost.mjs';
export {executeAdvancedBase, resolveBase, resolveRelicAction} from './combat-action-resolution.mjs';

export {extraActionBonus,payExtraAction} from './combat-action-cost.mjs';
export {canUseBaseSkill} from './combat-targeting.mjs';
export {travelEnemy} from './combat-geometry.mjs';
