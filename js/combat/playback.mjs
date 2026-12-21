function units(s){return [...s.party,...s.enemies,...s.fam];}
function snapshot(s){return new Map(units(s).map(u=>[u.id,{id:u.id,name:u.name,hp:u.hp,x:u.x,y:u.y}]));}

// Solo el registrador observa el motor. La reproducción nunca toca los objetos de la partida.
export class CombatPlayback {
  events=[]; last=null; recording=false;
  begin(s,unit,action){
    if(this.recording)return;
    this.events=[];this.before=snapshot(s);this.source=unit?.name||'Campo';this.action=action;this.side=this.sideOf(s,unit);
    this.recording=true;
  }
  actor(s,unit,action){
    if(!this.recording)return;
    this.label(s,unit,action);
    this.events.push({source:this.source,side:this.side,action,round:s.round});
  }
  sideOf(s,unit){return s.enemies.includes(unit)?'Enemigo':s.party.includes(unit)?'Aliado':s.fam.includes(unit)?'Familiar':'Resolución';}
  label(s,unit,action){
    if(!this.recording)return;
    this.checkpoint(s);this.source=unit?.name||'Campo';this.side=this.sideOf(s,unit);this.action=action;
  }
  impact(s,t,before,attacker){
    if(!this.recording)return;
    const source=this.source,side=this.side;this.source=attacker?.name||source;if(attacker)this.side=this.sideOf(s,attacker);
    if(before===t.hp)this.events.push({source:this.source,side:this.side,action:this.action,target:t.name,from:before,to:t.hp,round:s.round});
    this.checkpoint(s);this.source=source;this.side=side;
  }
  checkpoint(s,detail=''){
    if(!this.recording)return;
    const after=snapshot(s);let changed=false;
    for(const [id,u] of after){
      const old=this.before.get(id);if(!old)continue;
      if(u.hp!==old.hp||u.x!==old.x||u.y!==old.y){
        this.events.push({source:this.source,side:this.side,action:this.action,target:u.name,from:old.hp,to:u.hp,x:u.x,y:u.y,moved:u.x!==old.x||u.y!==old.y,detail,round:s.round});
        changed=true;
      }
    }
    if(!changed&&detail){
      const previous=this.events.at(-1);
      if(previous?.source===this.source&&!previous.detail&&previous.action===this.action)previous.detail=detail;
      else this.events.push({source:this.source,side:this.side,action:this.action,detail,round:s.round});
    }
    this.before=after;
  }
  finish(s){if(!this.recording)return [];this.checkpoint(s);this.recording=false;
    const batch=this.events;this.last=batch.findLast(e=>e.from!==undefined&&!e.moved)||batch.findLast(e=>e.target)||batch.at(-1)||this.last;
    this.events=[];this.before=null;return batch;}
  clear(){this.events=[];this.before=null;this.recording=false;this.last=null;}
}
export function describe(e){
  if(e.from===undefined)return e.detail||e.action;
  const delta=e.to-e.from;
  return `${e.target}: ${e.from} → ${e.to} PS (${delta>0?'+':''}${delta})${e.moved?` · Casilla ${e.x+1}, ${e.y+1}`:''}`;
}
