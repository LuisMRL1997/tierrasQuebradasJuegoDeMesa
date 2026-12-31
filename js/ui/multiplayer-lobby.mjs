// Las cuatro plazas de la sala y el motivo por el que aún no puede empezar.
import {MAX_MEMBERS} from '../multiplayer/room-protocol.mjs';
import {C} from '../data/class-catalog.mjs';

const canStart=snapshot=>snapshot.members.length>=2&&snapshot.members.every(member=>member.ready&&member.hero);

function hint(snapshot,memberId){
  if(snapshot.members.length<2)return 'No se puede iniciar: falta al menos otro jugador.';
  const missing=snapshot.members.filter(member=>!member.hero).map(member=>member.name);
  if(missing.length)return 'No se puede iniciar: falta crear personaje a '+missing.join(', ')+'.';
  const pending=snapshot.members.filter(member=>!member.ready).map(member=>member.name);
  if(pending.length)return 'No se puede iniciar: falta que marquen «listo» '+pending.join(', ')+'.';
  return memberId===snapshot.ownerMemberId?'Todos listos. Puedes iniciar.':'Todos listos. Esperando al anfitrión.';
}

export function createRoomLobby(document,list){
  const text=(tag,value)=>{const node=document.createElement(tag);node.textContent=value;return node;};
  function slot(snapshot,memberId,member){
    const item=document.createElement('li');
    if(!member){item.className='is-free';item.append(text('strong','Plaza libre'));return item;}
    const {hero}=member;
    if(hero&&Object.hasOwn(C,hero.cls)){
      const image=document.createElement('img');
      image.dataset.hero3d=JSON.stringify({cls:hero.cls,weapon:hero.weapon,offhand:hero.offhand,gear:{armor:hero.armor??1},appearance3d:hero.appearance3d});
      image.className='hero-portrait';image.alt='';
      item.append(image);
    }
    item.className=member.ready?'is-ready':'';
    item.append(
      text('strong',member.name+(member.id===memberId?' (tú)':'')+(member.id===snapshot.ownerMemberId?' · Anfitrión':'')),
      text('span',hero?hero.name+' · '+(C[hero.cls]?.name??hero.cls):'Sin personaje'),
      text('small',member.ready?'Listo':'Preparándose')
    );
    return item;
  }
  return Object.freeze({
    canStart,hint,
    show(snapshot,memberId){
      list.replaceChildren(...Array.from({length:MAX_MEMBERS},(_,index)=>slot(snapshot,memberId,snapshot.members[index])));
    }
  });
}
