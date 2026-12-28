import {getArenaForStage, miniatureImagePath, resolveMiniature} from '../data/miniatures.mjs';

export const actionLabels = Object.freeze({
  move:'Mover',hit:'Golpe',charge:'Carga',rest:'Descansar',repair:'Reparar',
  collectStones:'Recoger piedras',throwStone:'Arrojar piedra',heal:'Curar',
  fireball:'Bola de fuego',evshock:'Choque espectral'
});

const cellKey = ({x,y})=>x+','+y;
export function isMyTurn(view) {
  const {snapshot,memberId}=view;
  return !!(snapshot?.status==='active' && snapshot.game?.phase==='battle' && snapshot.actorId &&
    snapshot.assignments[snapshot.actorId]===memberId);
}
export function availableTargets(view, selection) {
  if (!selection || !isMyTurn(view) || view.connection!=='live' || view.busy || view.pending ||
      selection.seq!==view.snapshot.seq || selection.actorId!==view.snapshot.actorId) return [];
  return selection.targets;
}
export function createOnlineBoard(document,element,onCell) {
  const cells=[];
  for(let y=0;y<10;y++)for(let x=0;x<10;x++){
    const button=document.createElement('button');
    button.type='button';
    button.className='online-cell';
    button.dataset.x=x;button.dataset.y=y;
    button.onclick=()=>onCell({x,y});
    element.append(button);
    cells.push({x,y,button});
  }
  function show(snapshot,targets,action,chosen) {
    const game=snapshot.game;
    const units=new Map();
    for(const [kind,group] of [['hero',game.party],['enemy',game.enemies],['familiar',game.fam]]) {
      for(const unit of group??[]) if(unit.hp>0) units.set(cellKey(unit),{kind,unit});
    }
    const walls=new Set((game.walls??[]).map(cellKey));
    const valid=new Set(targets.map(cellKey));
    element.style.backgroundImage='url("./'+getArenaForStage(game.stage).backdrop+'")';
    for(const cell of cells) {
      const {x,y,button}=cell,key=cellKey(cell);
      const entry=units.get(key);
      const legal=valid.has(key);
      button.className=['online-cell',walls.has(key)?'wall':'',entry?.kind,
        entry?.unit.id===snapshot.actorId?'current':'',legal?(action==='move'?'legal-move':'legal-target'):'',
        chosen && key===cellKey(chosen)?'chosen':''].filter(Boolean).join(' ');
      button.disabled=!legal;
      button.dataset.legal=String(legal);
      const label=entry?entry.unit.name+' · '+entry.unit.hp+' PS':walls.has(key)?'Obstáculo':'Casilla';
      button.setAttribute('aria-label',label+' '+(x+1)+','+(y+1)+(legal?' · disponible':''));
      button.title=label+' ('+(x+1)+','+(y+1)+')';
      button.replaceChildren();
      if(entry){
        const {unit,kind}=entry;
        const path=miniatureImagePath(resolveMiniature(unit,{isEnemy:kind==='enemy',isFamiliar:kind==='familiar'}));
        if(path){
          const image=document.createElement('img');image.src='./'+path;image.alt='';button.append(image);
        } else button.append(unit.name.slice(0,2));
        const hp=document.createElement('span');hp.className='cell-hp';hp.textContent=unit.hp;button.append(hp);
      }
    }
  }
  return {show};
}
