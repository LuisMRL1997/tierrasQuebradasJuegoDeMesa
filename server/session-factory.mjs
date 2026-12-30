// Sesión autoritativa que corresponde a cada tipo de sala.
import {createCommandSession} from '../js/engine/command-session.mjs';
import {createCampaignGame,restoreCampaignGame} from './campaign-game.mjs';
import {createRecoverableGame,restoreRecoverableGame} from './game-checkpoint.mjs';

export const createMemorySession=({rulesVersion='memory'}={})=>({randomSeed,kind})=>
  kind==='campaign' ? createCampaignGame({rulesVersion,randomSeed}) : createCommandSession({randomSeed});

export const recoverableSessions=options=>Object.freeze({
  createSession:({randomSeed,kind})=>kind==='campaign'
    ? createCampaignGame({rulesVersion:options.rulesVersion,randomSeed})
    : createRecoverableGame({...options,randomSeed}),
  restoreSession:saved=>saved?.kind==='campaign'
    ? restoreCampaignGame(saved,options) : restoreRecoverableGame(saved,options)
});
