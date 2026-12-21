// API de los sistemas de geometría, validación, gasto y resolución de acciones.
export {createBoardQueries, findReachable, findZoneReach, findAttachedRoutes} from './combat-geometry.mjs';
export {validateBase, validateEnemyRestrictions, validateRelicAction} from './combat-targeting.mjs';
export {spendBase, spendRelicAction} from './combat-action-cost.mjs';
export {resolveBase, resolveRelicAction} from './combat-action-resolution.mjs';
