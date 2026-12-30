// Adaptador de la campaña compartida. Guarda el estado confirmado en vez del historial
// de órdenes: una partida larga no agota ningún límite de repetición.
import {createHash} from 'node:crypto';
import {createCampaignCommandSession} from '../js/engine/campaign-command-session.mjs';
import {hasFields,isRecord} from '../js/engine/command-character.mjs';
import {createSeededRandom} from '../js/systems/random-source.mjs';
import {canonicalJson} from './game-checkpoint.mjs';
import {scenarioMaps} from './scenario-maps.mjs';

const SCHEMA_VERSION=1;
const MAX_RANDOM_CALLS=5_000_000;
const fields=['kind','schemaVersion','rulesVersion','randomSeed','randomCalls','revision','state','stateHash'];
const hashOf=state=>createHash('sha256').update(canonicalJson(state)).digest('hex');

export function createCampaignGame({rulesVersion,randomSeed,restored=null}) {
  const next=createSeededRandom(randomSeed);
  let randomCalls=0;
  for (;restored&&randomCalls<restored.randomCalls;randomCalls++) next();
  const session=createCampaignCommandSession({
    maps:scenarioMaps(),restored,
    random:()=>{randomCalls++;return next();}
  });

  function checkpoint() {
    const {failed,revision}=session.status();
    if (failed) throw new Error('No se puede guardar una sesión fallida');
    // El mismo formato que se leerá de vuelta, sin propiedades que JSON descarta.
    const state=JSON.parse(JSON.stringify(session.snapshot()));
    return {kind:'campaign',schemaVersion:SCHEMA_VERSION,rulesVersion,randomSeed,randomCalls,
      revision,state,stateHash:hashOf(state)};
  }

  return Object.freeze({...session,checkpoint});
}

export function restoreCampaignGame(checkpoint,{rulesVersion}) {
  if (!hasFields(checkpoint,fields)||checkpoint.kind!=='campaign') throw new TypeError('Checkpoint inválido');
  if (checkpoint.schemaVersion!==SCHEMA_VERSION||checkpoint.rulesVersion!==rulesVersion)
    throw new Error('Checkpoint de una versión incompatible');
  const {randomCalls,revision,state,stateHash,randomSeed}=checkpoint;
  if (![randomCalls,revision].every(n=>Number.isSafeInteger(n)&&n>=0)||randomCalls>MAX_RANDOM_CALLS||
    (revision===0)!==(state===null)||(state!==null&&(!isRecord(state)||!Array.isArray(state.party)))||
    stateHash!==hashOf(state)) throw new Error('Metadatos del checkpoint inválidos');
  return createCampaignGame({rulesVersion,randomSeed,restored:{state,revision,randomCalls}});
}
