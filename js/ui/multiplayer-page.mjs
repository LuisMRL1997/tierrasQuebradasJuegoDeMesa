import {createRoomClient, normalizeServerUrl} from '../multiplayer/room-client.mjs';
import {SESSION_KEY,REMEMBERED_KEY,readRoomSession} from '../multiplayer/room-session.mjs';
import {createRoomLobby} from './multiplayer-lobby.mjs';
import {createInOverlay,onlineInOverlay} from '../exploration/combat-overlay.mjs';
import {createOnlineLink} from '../exploration/online-link.mjs';
import {hostSession,settleHost,forgetSession,leaveClosedRoom} from '../multiplayer/host-session.mjs';
import {defaultServerUrl} from '../multiplayer/server-config.mjs';
import {createOnlineBoard,actionLabels,availableTargets,isMyTurn} from './multiplayer-board.mjs';

const $=id=>document.getElementById(id);
const show=(id,visible)=>{$(id).hidden=!visible;};
const disabled=(id,value)=>{$(id).disabled=!!value;};
const statusLabels={
  idle:'Sin conexión',connecting:'Conectando…',live:'Sincronizado',reconnecting:'Reconectando…',
  offline:'Sin conexión',unavailable:'Sesión no disponible',closed:'Sala cerrada'
};
const errors={
  ACCESS_DENIED:'La clave privada del servidor no es válida o falta. Introdúcela para acceder.',
  HTTPS_REQUIRED:'La clave privada y el servidor de Internet requieren HTTPS.',
  INVALID_PROXY:'El servidor no pudo comprobar su proxy HTTPS.',
  ORIGIN_FORBIDDEN:'Este servidor no permite conectarse desde esta página.',
  REQUEST_TIMEOUT:'La petición tardó demasiado. Comprueba la conexión e inténtalo de nuevo.',
  SESSION_STORAGE_FAILED:'No se pudo guardar la sesión en esta pestaña. Reintenta el mismo comando después de habilitar el almacenamiento.',
  TOKEN_EXPIRED:'La credencial ha caducado. Se necesita una sesión nueva.',
  PERSISTENCE_UNAVAILABLE:'El almacenamiento del servidor no está disponible. Conserva tu sesión y vuelve a intentar más tarde.',
  SERVER_DRAINING:'El servidor se está apagando. Conserva tu sesión y vuelve a intentar cuando se reinicie.',
  ACK_UNKNOWN:'No se recibió confirmación. Reintenta el mismo comando; no se enviará una acción nueva.',
  CONNECTION_LOST:'Se perdió la conexión con el servidor. Comprueba la dirección y reconecta.',
  STALE_SEQ:'La sala cambió. Revisa el estado actualizado antes de repetir tu acción.',
  NOT_YOUR_HERO:'Solo puedes controlar tu propio héroe.',
  NOT_YOUR_TURN:'Es el turno de otro jugador.',
  ROOM_UNAVAILABLE:'La sala no existe, está cerrada o el código ha caducado.',
  INVITE_EXPIRED:'El código de sala ha caducado. Pide uno nuevo al anfitrión.',
  ROOM_CLOSED:'La sala está cerrada.',
  ROOM_SCOPE:'Esta identidad solo permite acceder a su sala. Olvida la sesión para entrar en otra.',
  HERO_REQUIRED:'Crea tu personaje antes de marcarte como listo.',
  MEMBERS_NOT_READY:'Todos los jugadores deben elegir su personaje y estar listos.',
  INVALID_CHARACTER:'El servidor no aceptó esta ficha.',
  ROOM_FULL:'La sala ya está llena.',
  GUEST_CAPACITY:'El servidor alcanzó su límite de invitados.',
  SERVICE_CAPACITY:'El servidor alcanzó su límite de comandos.',
  RATE_LIMIT:'Demasiadas solicitudes. Espera un momento antes de continuar.',
  UNAUTHORIZED:'La credencial ha caducado. Se necesita una sesión nueva.',
  NOT_MEMBER:'Ya no perteneces a esta sala.',
  ROOM_FAILED:'La sala no puede continuar. El anfitrión puede cerrarla.',
  PENDING_TALENTS:'La progresión requiere una elección aún no disponible en este prototipo.',
  ILLEGAL_ACTION:'La acción ya no es válida. Consulta los destinos de nuevo.'
};

let client=null, unsubscribe=null, current=null, note='', mode=null, creating=false;
let playing=false, dismissed=false;
let selection=null, chosen=null, querySerial=0, querying=false;
let clientBase=null,remember=false,rememberFailure=false,replaceRemembered=false;
const storage=kind=>{try{return window[kind];}catch{return null;}};
const readTab=()=>readRoomSession(storage('sessionStorage'),SESSION_KEY,location.protocol);
const readRemembered=()=>readRoomSession(storage('localStorage'),REMEMBERED_KEY,location.protocol);
const sessionStore={save(record){
  const serialized=JSON.stringify({...record,remember});
  const tab=storage('sessionStorage');
  if (!tab) throw new Error('SESSION_STORAGE_FAILED');
  tab.setItem(SESSION_KEY,serialized);
  rememberFailure=false;
  if (remember) {
    try {
      const device=storage('localStorage');
      if (!device) throw new Error('SESSION_STORAGE_FAILED');
      const old=readRemembered();
      if (old && old.token!==record.token && !replaceRemembered) throw new Error('OTHER_REMEMBERED_SESSION');
      device.setItem(REMEMBERED_KEY,serialized);
      replaceRemembered=false;
    } catch {rememberFailure=true;}
  }
}};
const isRemembered=record=>Boolean(record) && readRemembered()?.token===record.token;
function clearSession(){
  const remembered=isRemembered(readTab());
  forgetSession(storage('sessionStorage'),storage('localStorage'),{remembered});
}

function list(id,rows) {
  $(id).replaceChildren(...rows.map(({title,detail,kind})=>{
    const li=document.createElement('li');
    if(kind)li.className=kind;
    const strong=document.createElement('strong');strong.textContent=title;li.append(strong);
    if(detail){const small=document.createElement('small');small.textContent=detail;li.append(small);}
    return li;
  }));
}
function clearSelection() {
  selection=null;chosen=null;querySerial++;querying=false;
}
const board=createOnlineBoard(document,$('online-board'),target=>{
  if(!availableTargets(current,selection).some(cell=>cell.x===target.x&&cell.y===target.y))return;
  chosen=target;render();
});
const lobby=createRoomLobby(document,$('lobby-members'));
for(const [action,label] of Object.entries(actionLabels)){
  const button=document.createElement('button');button.type='button';button.dataset.action=action;
  button.textContent=label;button.onclick=()=>void selectAction(action);
  $('online-actions').append(button);
}

function render() {
  const v=current??{connection:'idle'}, s=v.snapshot;
  const locked=!!(v.busy || v.pending || querying || v.connection!=='live');
  const owner=!!s && s.ownerMemberId===v.memberId;
  $('connection').textContent=statusLabels[v.connection]??statusLabels.idle;
  $('connection').dataset.state=v.connection;
  $('online-message').textContent=v.error?(errors[v.error]??'El servidor respondió: '+v.error):note;
  show('retry',!!v.pending && v.connection!=='unavailable');
  disabled('retry',v.busy);
  show('reconnect',!!v.hasRoom && !v.pending && ['offline','reconnecting'].includes(v.connection));
  disabled('reconnect',v.busy);
  show('new-session',!!(v.hasRoom||v.pending||v.connection==='unavailable'||v.saved));
  disabled('new-session',v.busy);
  show('another-room',s?.status==='closed');
  disabled('another-room',v.busy);
  show('entry',!s);
  show('room',!!s);
  show('entry-choice',!mode);
  show('entry-form',!!mode);
  show('join-fields',mode==='room.join');show('join-room',mode==='room.join');
  show('create-fields',mode==='room.create');show('create-room',mode==='room.create');
  $('entry-title').textContent=mode==='room.join'?'Unirse a sala':'Crear sala';
  const entryLocked=v.busy||v.pending||v.hasRoom||v.connection==='unavailable';
  show('recover-session',!entryLocked&&!s&&!!readRemembered());
  disabled('remember-session',entryLocked);
  $('session-notice').textContent=rememberFailure?'No se actualizó la sesión recordada de este dispositivo; se conserva en esta pestaña.':
    v.saved?'La sesión se conserva al recargar esta pestaña.':'Puedes recuperar esta sesión al recargar la pestaña si el almacenamiento está disponible.';
  $('remember-session').checked=remember;
  for(const id of ['choose-create','choose-join','create-room','join-room','server-url','player-name','invite-input','server-access-key']) disabled(id,entryLocked);
  if(!s)return;
  $('room-heading').textContent={lobby:'Sala de espera',active:'Partida compartida',failed:'Sala interrumpida',closed:'Sala cerrada'}[s.status];
  $('room-revision').textContent='Revisión '+s.seq+' · '+s.members.length+'/4 jugadores';
  show('invite-box',s.status==='lobby' && owner);
  disabled('renew-invite',locked);disabled('copy-invite',!v.inviteCode);
  $('invite-code').value=v.inviteCode??'';
  show('lobby',s.status==='lobby');
  const campaign=s.kind==='campaign'&&s.status==='active';
  show('campaign',campaign);
  if(campaign&&!playing&&!dismissed&&v.connection==='live')void play();
  show('leave-room',s.status==='lobby'&&!owner);
  show('close-room',owner&&s.status!=='closed');
  disabled('leave-room',locked);disabled('close-room',locked);
  if(s.status==='lobby'){
    const member=s.members.find(item=>item.id===v.memberId);
    lobby.show(s,v.memberId);
    $('create-hero').textContent=member?.hero?'Editar mi personaje':'Crear mi personaje';
    disabled('create-hero',locked||creating);
    $('ready').textContent=member?.ready?'Dejar de estar listo':'Estoy listo';
    disabled('ready',locked||!member?.hero);
    show('start-room',owner);disabled('start-room',locked||!lobby.canStart(s));
    $('lobby-hint').textContent=lobby.hint(s,v.memberId);
  }
  const game=s.kind==='campaign'?null:s.game,active=s.status==='active'&&s.kind!=='campaign',battle=active&&game?.phase==='battle';
  show('battle',!!battle);show('game-info',!!game);
  show('encounter',active&&!battle);
  if(game && active && !battle){
    const labels={camp:['Preparación','El anfitrión puede comenzar el encuentro.'],victory:['Victoria','Encuentro superado.'],lost:['Derrota','El grupo ha caído.'],won:['Campaña completada','La expedición ha llegado a su fin.']};
    const [heading,detail]=labels[game.phase]??[game.phase,''];
    $('encounter-title').textContent=heading;$('encounter-text').textContent=detail;
    show('start-encounter',owner&&['camp','victory','lost'].includes(game.phase));
    $('start-encounter').textContent=game.phase==='lost'?'Reintentar encuentro':game.phase==='victory'?'Siguiente encuentro':'Comenzar encuentro';
    disabled('start-encounter',locked);
  }
  if(game){
    list('unit-list',[...game.party.map(p=>({title:p.name+(s.assignments[p.id]===v.memberId?' (tú)':''),
      detail:'PS '+p.hp+' · FV '+p.fv+' · Acciones '+p.actions,kind:p.id===s.actorId?'is-current':''})),
      ...game.enemies.map(p=>({title:p.name,detail:'PS '+p.hp,kind:'is-enemy'}))]);
    list('combat-log',(game.log??[]).slice(0,30).map(title=>({title})));
  }
  if(battle){
    const own=isMyTurn(v),actor=game.party.find(p=>p.id===s.actorId);
    $('battle-title').textContent='Encuentro '+(game.stage+1)+' · Ronda '+game.round;
    $('turn-label').textContent=own?'Tu turno · '+actor.name:'Turno de '+(actor?.name??'otro jugador');
    const legal=availableTargets(v,selection);
    board.show(s,legal,selection?.action,chosen);
    for(const button of $('online-actions').children){
      button.disabled=locked||!own;
      button.setAttribute('aria-pressed',String(button.dataset.action===selection?.action));
    }
    $('target-hint').textContent=!own?'Espera a tu compañero.':querying?'Consultando destinos al servidor…':
      selection?(legal.length?(chosen?'Casilla '+(chosen.x+1)+','+(chosen.y+1)+' seleccionada.':'Elige una casilla resaltada.'):'No hay destinos disponibles para esta acción.'):'Elige una acción.';
    disabled('end-turn',locked||!own);
    disabled('confirm-action',locked||!own||!chosen||!legal.some(t=>t.x===chosen.x&&t.y===chosen.y));
  }
}
async function play(){
  if(playing)return;
  playing=true;dismissed=false;
  const link=createOnlineLink(client);
  try{await onlineInOverlay(document.body,link);}
  catch{note='No se pudo abrir la campaña compartida.';}
  finally{link.dispose();playing=false;dismissed=true;render();}
}
function update(view){
  if(current?.snapshot?.id!==view.snapshot?.id || current?.snapshot?.seq!==view.snapshot?.seq ||
     view.connection!=='live')clearSelection();
  if(current?.snapshot?.seq!==view.snapshot?.seq)note='';
  current=view;render();
}
function resetClient(base){
  unsubscribe?.();client?.dispose();clearSelection();
  clientBase=base;
  client=createRoomClient({baseUrl:base,sessionStore,getAccessKey:()=>{
    const field=$('server-access-key');
    const key=field.value.trim();
    field.value='';
    return key;
  }});
  unsubscribe=client.subscribe(update);
}
function fieldError(id,message){
  $(id+'-error').textContent=message;
  $(id).setAttribute('aria-invalid',String(!!message));
  return !message;
}
async function entry(type){
  try{
    if(current?.busy||current?.pending||current?.hasRoom||current?.connection==='unavailable')return;
    const name=$('player-name').value.trim(), inviteCode=$('invite-input').value.trim();
    const named=fieldError('player-name',name?'':'Escribe tu nombre de jugador.');
    const coded=fieldError('invite-input',type!=='room.join'||inviteCode?'':'Escribe el código de sala que te dio el anfitrión.');
    if(!named||!coded){$(named?'invite-input':'player-name').focus();return;}
    let base;
    try{base=normalizeServerUrl($('server-url').value,location.protocol);}
    catch(error){$('advanced').open=true;note=error.message;render();return;}
    // Unirse parte de una identidad nueva; el anfitrión reutiliza la suya mientras siga vigente.
    try {storage('sessionStorage')?.removeItem(SESSION_KEY);}catch{}
    resetClient(base);
    dismissed=false;
    const creatingRoom=type==='room.create';
    const host=creatingRoom?hostSession(storage('sessionStorage'),base):null;
    if(host)await client.resume(host);
    try{await client.send(creatingRoom?'room.createCampaign':type,creatingRoom?{name}:{name,inviteCode});}
    // El rechazo de la credencial llega como excepción.
    finally{if(creatingRoom)settleHost(storage('sessionStorage'),current,readTab());}
  }catch(error){note=current?.error?'':error.message;render();}
  finally{$('server-access-key').value='';}
}
async function dispatch(type,payload={},seq=current?.snapshot?.seq){
  try{note='';await client.send(type,payload,seq);}
  catch{note='No se pudo enviar el comando. Comprueba la conexión.';}
  finally{render();}
}
async function selectAction(action){
  if(!current||!isMyTurn(current)||current.busy||current.pending||querying)return;
  clearSelection();
  const serial=querySerial, {seq,actorId}=current.snapshot;
  querying=true;note='';render();
  try{
    const result=await client.targets(actorId,action);
    if(serial!==querySerial)return;
    if(result.accepted && result.seq===seq && current.snapshot.seq===seq) selection={seq,actorId,action,targets:result.targets};
    else note=errors[result.error]??'La sala cambió. Elige la acción de nuevo.';
  }catch{if(serial===querySerial)note='No se pudieron consultar los destinos.';}
  finally{if(serial===querySerial){querying=false;render();}}
}
function choose(type){
  mode=type;note='';
  if(!type&&!current?.hasRoom){unsubscribe?.();client?.dispose();client=null;current=null;clientBase=null;}
  fieldError('player-name','');fieldError('invite-input','');
  render();
  $(type?'player-name':'choose-create').focus();
}
$('choose-create').onclick=()=>choose('room.create');
$('choose-join').onclick=()=>choose('room.join');
$('entry-back').onclick=()=>choose(null);
$('entry-form').onsubmit=event=>{event.preventDefault();if(mode)void entry(mode);};
$('retry').onclick=async()=>{try{await client.retry();}catch{}render();};
$('reconnect').onclick=()=>client.reconnect();
$('copy-invite').onclick=async()=>{
  try{await navigator.clipboard.writeText($('invite-code').value);note='Código copiado.';}
  catch{$('invite-code').select();note='Copia el código seleccionado.';}
  render();
};
$('create-hero').onclick=async()=>{
  const member=current?.snapshot?.members.find(item=>item.id===current.memberId);
  if(!member||creating)return;
  creating=true;note='';render();
  try{
    const hero=await createInOverlay(document.body,{hero:member.hero??null,playerName:member.name});
    if(hero){
      if(!hero.name)note='Falta el nombre del personaje: complétalo en el paso Identidad.';
      else await dispatch('party.setHero',{hero});
    }
  }catch{note='No se pudo abrir el creador de personajes.';}
  finally{creating=false;render();}
};
$('renew-invite').onclick=()=>void dispatch('room.invite',{open:true});
$('ready').onclick=()=>void dispatch('room.ready',{ready:!current.snapshot.members.find(m=>m.id===current.memberId)?.ready});
$('start-room').onclick=()=>void dispatch('room.start');
$('start-encounter').onclick=()=>void dispatch('game.startEncounter');
$('end-turn').onclick=()=>void dispatch('game.endTurn',{actorId:current.snapshot.actorId});
$('confirm-action').onclick=()=>{
  if(!chosen||!availableTargets(current,selection).some(t=>t.x===chosen.x&&t.y===chosen.y))return;
  const {actorId,action,seq}=selection,target=chosen;
  clearSelection();void dispatch('game.action',{actorId,action,target},seq);
};
$('leave-room').onclick=()=>void dispatch('room.leave');
$('close-room').onclick=()=>{if(confirm('¿Cerrar la sala para todos los jugadores?'))void dispatch('room.close');};
function abandon(){
  if ((current?.hasRoom||current?.pending) && current?.snapshot?.status!=='closed'&&
      !confirm('¿Olvidar la credencial de esta partida? No podrás recuperar este asiento con una sesión nueva.'))return;
  try {clearSession();}catch {note=errors.SESSION_STORAGE_FAILED;render();return;}
  restart();
}
function anotherRoom(){
  const record=readTab(), snapshot=current?.snapshot;
  try {
    leaveClosedRoom(storage('sessionStorage'),storage('localStorage'),
      {remembered:isRemembered(record),owner:snapshot?.ownerMemberId===current?.memberId,record});
  }catch {note=errors.SESSION_STORAGE_FAILED;render();return;}
  restart();
}
function restart(){
  unsubscribe?.();client?.dispose();client=null;current=null;clientBase=null;mode=null;
  remember=false;rememberFailure=false;replaceRemembered=false;note='';clearSelection();render();
}
$('new-session').onclick=abandon;
$('another-room').onclick=anotherRoom;
$('remember-session').onchange=()=>{
  const desired=$('remember-session').checked;
  const old=readRemembered(), tab=readTab();
  if (desired && old && old.token!==tab?.token &&
      !confirm('¿Reemplazar la sesión recordada de este dispositivo?')) {render();return;}
  remember=desired;replaceRemembered=desired;
  if (tab) {
    if (!remember && old?.token===tab.token) {
      try {storage('localStorage')?.removeItem(REMEMBERED_KEY);}catch{rememberFailure=true;}
    }
    try {sessionStore.save(tab);}catch{note=errors.SESSION_STORAGE_FAILED;}
  }
  render();
};
async function restore(record) {
  if (!record) return;
  remember=record.remember===true;
  $('server-url').value=record.baseUrl;
  resetClient(record.baseUrl);
  try {sessionStore.save(record);await client.resume(record);}
  catch{note=errors.SESSION_STORAGE_FAILED;render();}
}
$('enter-campaign').onclick=()=>void play();
$('recover-session').onclick=()=>void restore(readRemembered());
window.addEventListener('online',()=>client?.reconnect());
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&current?.connection==='offline')client?.reconnect();
});
$('server-url').value=defaultServerUrl(location.hostname);
window.addEventListener('beforeunload',event=>{
  if(!current?.saved && (current?.pending || current?.snapshot && current.snapshot.status!=='closed'&&current.connection!=='unavailable')){
    event.preventDefault();event.returnValue='';
  }
});
window.addEventListener('pagehide',()=>client?.dispose());
window.addEventListener('pageshow',event=>{
  if(event.persisted){unsubscribe?.();client=null;current=null;clearSelection();render();void restore(readTab());}
});
render();
void restore(readTab());
