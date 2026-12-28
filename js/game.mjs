// Fachada pública: una sesión jugable con la presentación del navegador inyectada.
import {createGameSession} from './engine/create-game-session.mjs';
import {createGamePresentation} from './ui/game-presentation.mjs';
import {createGameApi} from './systems/game-session-api.mjs';

export function createGame(platform) {
  const {context,getInternal}=createGameSession(platform,createGamePresentation);
  return createGameApi(context,platform,getInternal);
}

export function startApp(services,platform) {
  const game=createGame(platform);
  game.mount(services);
  return game;
}
