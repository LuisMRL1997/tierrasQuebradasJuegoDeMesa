export const PROTOCOL_VERSION = 1;
export const MAX_MEMBERS = 4;
const MAX_MESSAGE_LENGTH = 16_384;
const MAX_DEPTH = 10;
const MAX_NODES = 2048;

const entryTypes = Object.freeze(['room.create','room.createCampaign','room.join']);
const payloadFields = Object.freeze({
  'room.create':['name'],
  'room.createCampaign':['name'],
  'room.join':['name','inviteCode'],
  'room.leave':[],
  'room.close':[],
  'room.invite':['open'],
  'party.setHero':['hero'],
  'room.ready':['ready'],
  'room.start':[],
  'game.startEncounter':[],
  'game.action':['actorId','action','target'],
  'game.endTurn':['actorId'],
  'game.campaign':['actorId','intent']
});

export const validToken = value => typeof value === 'string' &&
  /^[A-Za-z0-9_-]{1,128}$/.test(value);
export const validSubject = value => typeof value === 'string' &&
  value.length <= 256 && value.trim().length > 0;
const validName = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 80;
export const isEntryCommand = type => entryTypes.includes(type);

const isRecord = value => value !== null && typeof value === 'object' &&
  [Object.prototype,null].includes(Object.getPrototypeOf(value));
const exactFields = (value,keys) => isRecord(value) &&
  Object.keys(value).length === keys.length && keys.every(key=>Object.hasOwn(value,key));

// JSON canónico acotado: no ejecuta accesores ni toJSON del objeto recibido.
// La huella compara intenciones, no el orden de las propiedades del mensaje.
function canonicalJson(input) {
  let nodes = 0, characters = 0;
  function account(text) {
    characters += text.length;
    if (characters > MAX_MESSAGE_LENGTH) throw new Error('Mensaje demasiado grande');
    return text;
  }
  function visit(value,depth) {
    if (++nodes > MAX_NODES || depth > MAX_DEPTH) throw new Error('Mensaje demasiado complejo');
    if (value === null || typeof value === 'boolean') return account(JSON.stringify(value));
    if (typeof value === 'string') {
      if (value.length > MAX_MESSAGE_LENGTH) throw new Error('Texto demasiado largo');
      return account(JSON.stringify(value));
    }
    if (typeof value === 'number' && Number.isFinite(value)) return account(JSON.stringify(value));
    if (Array.isArray(value)) {
      if (value.length > 256 || Reflect.ownKeys(value).length !== value.length+1) throw new Error('Array inválido');
      const items = [];
      for (let index=0;index<value.length;index++) {
        const descriptor = Object.getOwnPropertyDescriptor(value,String(index));
        if (!descriptor?.enumerable || !Object.hasOwn(descriptor,'value')) throw new Error('Array inválido');
        items.push(visit(descriptor.value,depth+1));
      }
      account('[]'+','.repeat(Math.max(0,items.length-1)));
      return '['+items.join(',')+']';
    }
    if (!isRecord(value)) throw new Error('No es JSON');
    const keys = Reflect.ownKeys(value);
    if (keys.length>256 || keys.some(key=>typeof key!=='string' ||
      ['__proto__','constructor','prototype'].includes(key) || key.length>128)) throw new Error('Clave inválida');
    const fields = keys.sort().map(key=>{
      const descriptor = Object.getOwnPropertyDescriptor(value,key);
      if (!descriptor?.enumerable || !Object.hasOwn(descriptor,'value')) throw new Error('Propiedad inválida');
      return account(JSON.stringify(key)+':')+visit(descriptor.value,depth+1);
    });
    account('{}'+','.repeat(Math.max(0,fields.length-1)));
    return '{'+fields.join(',')+'}';
  }
  return visit(input,0);
}

export function parseRoomCommand(input) {
  let fingerprint, command;
  try {
    fingerprint = canonicalJson(input);
    command = JSON.parse(fingerprint);
  } catch {
    return {ok:false,error:'INVALID_COMMAND',commandId:null};
  }
  const commandId = validToken(command?.commandId) ? command.commandId : null;
  const reject = error => ({ok:false,error,commandId});
  if (!isRecord(command) || !commandId || typeof command.type!=='string') return reject('INVALID_COMMAND');
  if (command.protocol!==PROTOCOL_VERSION) return reject('UNSUPPORTED_PROTOCOL');
  if (!Object.hasOwn(payloadFields,command.type)) return reject('UNKNOWN_COMMAND');
  const entry = isEntryCommand(command.type);
  const fields = ['protocol','commandId','type','payload'];
  if (!entry) fields.push('roomId','expectedSeq');
  if (!exactFields(command,fields) || !exactFields(command.payload,payloadFields[command.type])) return reject('INVALID_COMMAND');
  if (!entry && (!validToken(command.roomId) || !Number.isSafeInteger(command.expectedSeq) || command.expectedSeq<0)) return reject('INVALID_COMMAND');
  const {type,payload} = command;
  if (entry && !validName(payload.name)) return reject('INVALID_COMMAND');
  if (type==='room.join' && !validToken(payload.inviteCode)) return reject('INVALID_COMMAND');
  if (type==='room.invite' && typeof payload.open!=='boolean') return reject('INVALID_COMMAND');
  if (type==='room.ready' && typeof payload.ready!=='boolean') return reject('INVALID_COMMAND');
  if (type==='party.setHero' && !isRecord(payload.hero)) return reject('INVALID_COMMAND');
  if (['game.action','game.endTurn','game.campaign'].includes(type) && !validToken(payload.actorId)) return reject('INVALID_COMMAND');
  if (type==='game.action' && (!validToken(payload.action) || !exactFields(payload.target,['x','y']))) return reject('INVALID_COMMAND');
  if (type==='game.campaign' && !isRecord(payload.intent)) return reject('INVALID_COMMAND');
  return {ok:true,command,fingerprint};
}
