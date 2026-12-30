import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {createCommandSession} from '../js/engine/command-session.mjs';
import {hasFields} from '../js/engine/command-character.mjs';
import {createSeededRandom} from '../js/systems/random-source.mjs';

const SCHEMA_VERSION = 1;
const MAX_COMMANDS = 2000;
const fields = [
  'schemaVersion','rulesVersion','randomSeed','commands','revision','randomCalls','stateHash'
];

// PostgreSQL JSONB puede cambiar el orden de las propiedades. El orden de
// los arrays (comandos, iniciativa, etc.) sí forma parte de la identidad.
export function canonicalJson(value) {
  return JSON.stringify(value,(_key,item)=>{
    if (!item || typeof item!=='object' || Array.isArray(item)) return item;
    return Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]]));
  });
}

function stateHash(game) {
  return createHash('sha256')
    .update(canonicalJson({status:game.status(),snapshot:game.snapshot()}))
    .digest('hex');
}

function checkOptions({rulesVersion,randomSeed,maxCommands}) {
  if (typeof rulesVersion!=='string' || !rulesVersion.trim() || rulesVersion.length>128) {
    throw new TypeError('Se requiere una versión de reglas inmutable');
  }
  if (!Number.isFinite(randomSeed) && !(typeof randomSeed==='string' && randomSeed.length && randomSeed.length<=128)) {
    throw new TypeError('Se requiere una semilla de servidor válida');
  }
  if (!Number.isSafeInteger(maxCommands) || maxCommands<1 || maxCommands>MAX_COMMANDS) {
    throw new RangeError('Límite de historial inválido');
  }
}

// Adaptador privado del servidor. Recibe comandos de dominio JSON ya
// autorizados por la sala; nunca se entrega el historial o semilla al cliente.
// La recuperación reproduce también la memoria transitoria del motor: no
// ejecuta migraciones de guardado local sobre una instantánea en combate.
export function createRecoverableGame({rulesVersion,randomSeed,maxCommands=MAX_COMMANDS}={}) {
  checkOptions({rulesVersion,randomSeed,maxCommands});
  const next = createSeededRandom(randomSeed);
  let randomCalls = 0;
  let failed = false;
  const game = createCommandSession({random:()=>{
    randomCalls++;
    return next();
  }});
  const commands = [];
  const status = ()=>{
    const current = game.status();
    return failed ? {...current,failed:true,actorId:null} : current;
  };
  const reject = code=>({ok:false,code,revision:status().revision});

  function dispatch(input) {
    if (status().failed) return reject('SESSION_FAILED');
    if (commands.length>=maxCommands) return reject('CHECKPOINT_CAPACITY');
    let command;
    try {
      command = JSON.parse(canonicalJson(input));
      // No convertir silenciosamente valores ajenos al contrato JSON.
      if (!isDeepStrictEqual(input,command)) return reject('INVALID_COMMAND');
    } catch {
      return reject('INVALID_COMMAND');
    }
    const beforeCalls = randomCalls;
    const beforeHash = stateHash(game);
    const result = game.dispatch(command);
    if (result.ok) {
      commands.push(command);
      return result;
    }
    // Un rechazo que muta el estado o consume azar no es reproducible si
    // se omite del historial. Bloquear en lugar de guardar un falso éxito.
    if (game.status().failed || beforeCalls!==randomCalls || beforeHash!==stateHash(game)) {
      failed = true;
      return reject('SESSION_FAILED');
    }
    return result;
  }

  function checkpoint() {
    const current = status();
    if (current.failed || current.revision!==commands.length) {
      throw new Error('No se puede guardar una sesión fallida');
    }
    return structuredClone({
      schemaVersion:SCHEMA_VERSION,rulesVersion,randomSeed,commands,
      revision:current.revision,randomCalls,stateHash:stateHash(game)
    });
  }

  return Object.freeze({
    dispatch,checkpoint,status,snapshot:game.snapshot,
    legalTargets:(...args)=>failed ? [] : game.legalTargets(...args),
    validateCharacter:input=>!failed && game.validateCharacter(input),
    supportedActions:game.supportedActions
  });
}

export function restoreRecoverableGame(checkpoint,{rulesVersion,maxCommands=MAX_COMMANDS}={}) {
  if (!hasFields(checkpoint,fields)) throw new TypeError('Checkpoint inválido');
  checkOptions({rulesVersion,randomSeed:checkpoint.randomSeed,maxCommands});
  if (checkpoint.schemaVersion!==SCHEMA_VERSION || checkpoint.rulesVersion!==rulesVersion) {
    throw new Error('Checkpoint de una versión incompatible');
  }
  if (!Array.isArray(checkpoint.commands) || checkpoint.commands.length>maxCommands) {
    throw new Error('Historial fuera del límite permitido');
  }
  if (checkpoint.commands.length!==checkpoint.revision ||
    !Number.isSafeInteger(checkpoint.randomCalls) || checkpoint.randomCalls<0 ||
    typeof checkpoint.stateHash!=='string' || !/^[a-f0-9]{64}$/.test(checkpoint.stateHash)) {
    throw new Error('Metadatos del checkpoint inválidos');
  }
  const game = createRecoverableGame({rulesVersion,randomSeed:checkpoint.randomSeed,maxCommands});
  for (const command of checkpoint.commands) {
    if (!game.dispatch(command).ok) throw new Error('Historial de comandos no reproducible');
  }
  const restored = game.checkpoint();
  if (restored.randomCalls!==checkpoint.randomCalls || restored.stateHash!==checkpoint.stateHash) {
    throw new Error('El estado recuperado no coincide con el checkpoint');
  }
  return game;
}
