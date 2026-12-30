import {createHash} from 'node:crypto';
import {hasFields,isRecord} from '../js/engine/command-character.mjs';
import {createRoomService} from '../js/multiplayer/room-service.mjs';
import {canonicalJson,createRecoverableGame,restoreRecoverableGame} from './game-checkpoint.mjs';

const SCHEMA_VERSION=1;
const digest=value=>createHash('sha256').update(canonicalJson(value)).digest('hex');

function configure(options,record) {
  const {rulesVersion,maxCommands=2000,maxRooms=32,maxReceipts=2000,
    makeId,makeSeed,now,invitationTtlMs=Infinity}=options;
  if (typeof rulesVersion!=='string' || !rulesVersion.trim() || rulesVersion.length>128)
    throw new TypeError('Se requiere una versión de reglas inmutable');
  if (!Number.isSafeInteger(maxCommands) || maxCommands<1 || maxCommands>2000)
    throw new RangeError('Límite de historial inválido');
  if (![maxRooms,maxReceipts].every(n=>Number.isSafeInteger(n) && n>=0))
    throw new RangeError('Capacidad de servicio inválida');
  if (invitationTtlMs!==Infinity && (!Number.isSafeInteger(invitationTtlMs) || invitationTtlMs<0))
    throw new RangeError('Caducidad de invitación inválida');

  const gameOptions={rulesVersion,maxCommands};
  const service=createRoomService({
    makeId,makeSeed,now,invitationTtlMs,maxRooms,maxReceipts,
    createSession:({randomSeed})=>createRecoverableGame({...gameOptions,randomSeed}),
    restoreSession:saved=>restoreRecoverableGame(saved,gameOptions),
    record
  });
  return Object.freeze({...service,checkpoint(){
    // Formato JSON, no serialización de la instancia ni de sus funciones.
    const state=JSON.parse(JSON.stringify(service.checkpoint()));
    const envelope={schemaVersion:SCHEMA_VERSION,rulesVersion,state};
    return {...envelope,stateHash:digest(envelope)};
  }});
}

// Exclusivamente para consumidores de confianza del servidor. No conectar
// checkpoint() ni restore a una ruta HTTP, SSE o lógica del navegador.
export function createRecoverableRoomService(options={}) {
  return configure(options);
}

export function restoreRecoverableRoomService(checkpoint,options={}) {
  if (!hasFields(checkpoint,['schemaVersion','rulesVersion','state','stateHash']))
    throw new TypeError('Registro privado de servicio inválido');
  const {schemaVersion,rulesVersion,state,stateHash}=checkpoint;
  if (schemaVersion!==SCHEMA_VERSION || rulesVersion!==options.rulesVersion)
    throw new Error('Checkpoint de una versión incompatible');
  if (!isRecord(state)) throw new TypeError('Registro privado de servicio inválido');
  if (stateHash!==digest({schemaVersion,rulesVersion,state}))
    throw new Error('Error de integridad del checkpoint de salas');
  return configure(options,state);
}
