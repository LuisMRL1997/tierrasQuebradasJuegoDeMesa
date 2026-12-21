import {describe} from '../combat/playback.mjs';
import {showDialog} from './dialog.mjs';

export class BattleView{
  constructor(shell,recorder){this.shell=shell;this.recorder=recorder;this.reset();}
  reset(){this.tab='Tablero';this.zone=0;this.lastSkill=null;this.layout=null;this.recorder.clear();}
  run(state,p,action,fn,done){
    this.recorder.begin(state,p,action);
    let batch;try{fn()}finally{batch=this.recorder.finish(state)}
    this.play(batch,done);
  }
  play(batch,done){
    if(!batch.length)return;
    let index=0,timer,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stop=()=>{clearTimeout(timer);document.querySelector('#duel').close();done();};
    const next=()=>{clearTimeout(timer);if(++index>=batch.length)stop();else draw();};
    const draw=()=>{clearTimeout(timer);const e=batch[index];
      const detail=describe(e),resolution=detail===e.action?detail:`${e.action} · ${detail}`;
      showDialog(`R${e.round} · ${e.side} · ${e.source}`,`${index+1}/${batch.length} · ${resolution}${e.detail&&e.target?' · '+e.detail:''}`,
        [[paused?'Reanudar':'Pausar',()=>{paused=!paused;draw()}],['Siguiente',next],['Omitir',stop]],stop);
      if(!paused)timer=setTimeout(next,1500);
    };draw();
  }
  show({state,p,stats,skill,currentSkill,refresh,at,valid,exportSave}){
    const root=this.shell.root, $=s=>root.querySelector(s), board=$('.board'), center=$('.center'), right=$('.right'), left=$('.left');
    if(!board||!center||!right||!left)return;
    const grid=$('.battlegrid');
    if(this.lastSkill!==currentSkill){
      if(this.lastSkill!==null)this.tab=board.querySelector('.move,.target')?'Tablero':'Cartas';
      this.lastSkill=currentSkill;
    }
    const draw=()=>{
      const tab=this.tab;
      grid.dataset.view=tab;
      for(const child of root.children)child.hidden=child!==$('.battlegrid');
      left.hidden=tab!=='Grupo';center.hidden=!['Tablero','Grupo'].includes(tab);right.hidden=!['Cartas','Historial','Grupo'].includes(tab);
      for(const node of right.children)node.hidden=tab==='Historial'?!node.querySelector('.log'):tab==='Grupo'?true:!!node.querySelector('.log');
      for(const node of center.children)node.hidden=tab==='Tablero'?node!==board:node===board;
      const small=Math.min(this.shell.frame.clientWidth,this.shell.frame.clientHeight-64)<245;
      const size=small?5:10,z=small?this.zone:0;
      board.style.setProperty('--rows',size);board.style.setProperty('--cols',size);
      for(const tile of board.children){const x=+tile.dataset.x,y=+tile.dataset.y;tile.hidden=small&&(Math.floor(x/5)+2*Math.floor(y/5)!==z);}
      const live=[...state.party,...state.enemies].filter(u=>u.hp>0),order=(state.timeline51||state.order.map(id=>({id}))).map(t=>live.find(u=>u.id===t.id)).filter(Boolean);
      const next=order[(order.indexOf(p)+1)%order.length];
      this.shell.show('battle:'+tab,`Combate ${state.stage+1} · R${state.round} · Tu turno: ${p.name} · ${p.hp}/${stats.hp} PS · ${p.fv} FV · ${p.actions} acciones · ${p.physical59||0} físicas · Sigue: ${next?.name||'—'}`,
        [...['Tablero','Cartas','Grupo','Historial'].map(t=>[t,()=>{this.tab=t;draw()},t===tab]),
        ...(small&&tab==='Tablero'?[[`Sector ${z+1}/4`,()=>{this.zone=(z+1)%4;draw()}]]:[]),
        ...(tab==='Grupo'?[['Exportar',exportSave]]:[]),
        ['Fin de turno',()=>{const b=$('#end');if(b&&!b.disabled)b.click()}]]);
      this.shell.tools.lastElementChild.disabled=!!end?.disabled;
      info.hidden=tab!=='Tablero';
      if(small&&tab==='Tablero'){
        const map=document.createElement('div');map.className='sector-map';map.setAttribute('aria-label','Minimapa de sectores');
        for(let n=0;n<4;n++){const cell=document.createElement('i');cell.classList.toggle('lit',z===n);map.append(cell)}
        this.shell.tools.append(map);
      }
    };
    const end=$('#end');
    const run=(action,fn)=>this.run(state,p,action,fn,()=>{if(state.phase==='battle')refresh()});
    if(end){const fn=end.onclick;end.onclick=()=>run('Fin de turno',()=>fn.call(end));}
    for(const b of right.querySelectorAll('button')){
      const fn=b.onclick;if(!fn)continue;
      const action=b.querySelector('strong')?.textContent||b.textContent.trim();
      if(['rest','repair','collectStones'].includes(b.dataset.skill)||b.matches('#tach,[data-item]:not([data-item=gel])')){
        b.onclick=ev=>{const d=document.querySelector('#duel'),cancel=()=>{d.close();refresh()};
          showDialog(action,`${p.name} · ${p.hp}/${stats.hp} PS · ${p.fv} FV. ¿Aplicar esta acción?`,
            [['Cancelar',cancel],['Confirmar',()=>{d.close();run(action,()=>fn.call(b,ev))}]],cancel);};
      }else{
        b.onclick=ev=>{
          if(b.dataset.skill===currentSkill&&board.querySelector('.move,.target'))this.tab='Tablero';
          run(action,()=>fn.call(b,ev));
        };
      }
    }
    for(const b of board.children){
      const original=b.onclick;
      b.onclick=ev=>{const x=+b.dataset.x,y=+b.dataset.y;
        if(!valid(p,currentSkill,x,y)&&!b.matches('.target,.move'))return original?.call(b,ev);
        const target=at(x,y),d=document.querySelector('#duel');
        const cancel=()=>{d.close();refresh()};
        showDialog(skill[0],`${p.name} → ${target?target.name+' · '+target.hp+' PS':`Casilla ${x+1}, ${y+1}`} · ${skill[3]||0} FV base. ${skill[4]||''}`,
          [['Cancelar',cancel],['Confirmar',()=>{d.close();run(skill[0],()=>original?.call(b,ev))}]],cancel);
      };
    }
    const info=document.createElement('div');info.className='duel-status';
    const last=this.recorder.last;info.textContent=`${skill[0]} · Elige una casilla resaltada.${last?` Última: ${last.source} · ${describe(last)}`:''}`;
    center.before(info);
    draw();
    this.layout=draw;
  }
}
