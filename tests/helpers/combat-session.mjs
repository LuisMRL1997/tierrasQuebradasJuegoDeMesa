import {createGame} from '../../js/game.mjs';
import {openInternalGameSession} from '../../js/systems/game-session-api.mjs';
import {fixture} from './game-fixture.mjs';
import * as enemyGeneration from '../../js/systems/enemy-generation.mjs';
import * as enemyRepertoires from '../../js/systems/enemy-repertoires.mjs';
import {ENEMY_COLORS as colors50, ENEMY_ARCHETYPES as types50} from '../../js/data/enemies.mjs';
import {FAMILIARS as specs57, MELEE_ONLY as close62, SUMMONER_PROFILES as schools63,
  ENEMY_PROFILES as decks62, RADIANCE_POOLS as pools61} from '../../js/data/enemy-repertoires.mjs';
import {hp52} from '../../js/data/enemy-stats.mjs';

// Una sesión real por caso, sin evaluar el archivo fuente ni sustituir sus reglas.
export function createCombatSession({progressionMetadata} = {}) {
  const {platform} = fixture();
  platform.progressionMetadata = progressionMetadata;
  const localStorage = {getItem:()=>null,setItem(){}};
  platform.getStorage = () => localStorage;
  platform.window = globalThis;
  const {internal} = openInternalGameSession(createGame, platform);
  const {combatClassContext, viewContext} = internal;
  return Object.defineProperties({}, {
    ...Object.getOwnPropertyDescriptors(combatClassContext),
    ...Object.getOwnPropertyDescriptors(viewContext),
    ...Object.getOwnPropertyDescriptors(internal),
    ...Object.getOwnPropertyDescriptors({localStorage, enemyGeneration, enemyRepertoires,
      colors50,types50,specs57,close62,schools63,decks62,pools61,hp52})
  });
}
