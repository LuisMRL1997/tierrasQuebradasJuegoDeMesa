// Sacrificio, consagraciones y campos: estado exclusivo de cada sesión.
const TURN_SKILLS = ['tiger','bear','calm','agony','penance','expiation','vine','bloodPrice','radTransfusion','radConsecration','radTempt'];
export const fieldRadius = n => 1+Math.floor((n-1)/2);
const within = (a,b,r) => Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))<=r;
const activeField = (p,state) => p.radGrass && state.round<p.radGrass.expiresRound;
function prayerTarget(p,rank){
  return Object.keys(p.used||{}).reverse().find(k=>p.used[k]&&TURN_SKILLS.includes(k)&&rank(p,k));
}
export function radiationUsable(p,k,state,rank){
  if(p.cls!=='aruspice'||!rank(p,k))return false;
  switch(k){
    case 'radTransfusion': return p.hp>3&&p.fv>0&&!p.used?.[k];
    case 'radPrayer': return p.hp>4&&!p.radPrayerUsed&&!!prayerTarget(p,rank);
    case 'radConsecration': return p.hp>3&&!p.used?.[k];
    case 'radGrass': return !p.radGrassUsed&&!activeField(p,state);
    case 'radDrainingSeeds': return !!rank(p,'radGrass');
    case 'radTempt': return !!rank(p,'expiation')&&!p.used?.[k];
    default: return true;
  }
}
export function consumeTemptation(t){
  const n=t.radTemptation||0;
  delete t.radTemptation;
  return n;
}
export function createRadianceExpansion(context){
  let autoDepth=0;
  const rank=(p,k)=>context.rank(p,k);
  const known=(p,k)=>rank(p,k)>0;
  const alive=p=>context.alive(p);
  const talent=(p,k)=>context.talRank(p,k);
  const log=s=>context.log(s);
  function createField(p,center,power=null){
    if(!known(p,'radGrass')||activeField(p,context.state))return false;
    const n=rank(p,'radGrass');
    const healing=1+Math.floor(n/2)+(power??context.skill58(p,'radGrass'));
    p.radGrass={x:center.x,y:center.y,radius:fieldRadius(n),heal:healing,expiresRound:context.state.round+2,healed:{}};
    log(p.name+' · Campo de hierba.');
    return true;
  }
  function consecrate(p,center,power=null,manual=false){
    if(!known(p,'radConsecration'))return false;
    const n=rank(p,'radConsecration'), radius=fieldRadius(n);
    const amount=n+1+(power??context.skill58(p,'radConsecration'))+(manual?p.castBonus||0:0);
    if(!manual)autoDepth++;
    try{
      for(const e of context.state.enemies.filter(e=>alive(e)&&within(e,center,radius))){
        const d=context.presenceHit(p,e,amount);
        log(p.name+' · Consagración: '+d+' daño a '+e.name+'.');
      }
      for(const a of context.state.party.filter(a=>a!==p&&alive(a)&&within(a,center,radius))){
        const h=context.restore(a,amount);
        if(h)log(p.name+' · Consagración: +'+h+' PS a '+a.name+'.');
      }
    }finally{if(!manual)autoDepth--}
    return true;
  }
  function posthumousHerbal(p){
    if(!known(p,'herbal')||context.state.fam.some(f=>f.herbal&&f.owner===p.id&&alive(f)))return false;
    if(!context.free(p.x,p.y))return false;
    const n=rank(p,'herbal'),game=context.state;
    game.fam=game.fam.filter(f=>!(f.herbal&&f.owner===p.id));
    game.fam.push({id:'fherb'+p.id,owner:p.id,name:'Herbal',x:p.x,y:p.y,hp:n+2,max:n+2,dmg:0,armor:0,herbal:true,stationary:true,heal:n,radPosthumous:true,radExpiresRound:game.round+2});
    log(p.name+' · Última voluntad: nace una Herbal.');
    return true;
  }
  function onDeath(target,beforeHP=1,source=null){
    const game=context.state;
    if(game?.phase!=='battle'||alive(target))return;
    if(game.party.includes(target)&&target.cls==='aruspice'){
      const r=talent(target,'radLastWill');
      if(!r||target.radLastWillUsed)return;
      target.radLastWillUsed=true;
      const snapshot={...target,hp:Math.max(1,beforeHP)};
      const power=context.skill58(snapshot,'radConsecration');
      if(r>=3)posthumousHerbal(target);
      if(r>=2)createField(target,target,context.skill58(snapshot,'radGrass'));
      consecrate(target,target,power);
    }else if(game.enemies.includes(target)){
      const owners=target.radSeedOwners||[];
      delete target.radSeedOwners;
      for(const id of owners){
        const p=game.party.find(a=>a.id===id);
        if(alive(p)&&p.cls==='aruspice')createField(p,target);
      }
      if(!autoDepth&&game.party.includes(source)&&alive(source)&&talent(source,'radFuneral')&&
        known(source,'radConsecration')&&!source.radFuneralUsed){
        source.radFuneralUsed=true;
        consecrate(source,target);
      }
    }
  }
  function scanDeaths(){
    const game=context.state;
    for(const p of game.party)if(!alive(p))onDeath(p);
    for(const e of game.enemies)if(!alive(e)&&e.radSeedOwners)onDeath(e);
  }
  function beginTurn(p){
    if(!alive(p))return;
    for(const owner of context.state.party){
      if(!activeField(owner,context.state))continue;
      const f=owner.radGrass;
      if(!within(p,f,f.radius)||f.healed[p.id]===context.state.round)continue;
      f.healed[p.id]=context.state.round;
      const h=context.restore(p,f.heal);
      if(h)log(owner.name+' · Campo de hierba: +'+h+' PS a '+p.name+'.');
    }
  }
  function finishRound(){
    const game=context.state;
    for(const p of game.party)if(p.radGrass?.expiresRound<=game.round+1)delete p.radGrass;
    for(const f of game.fam.filter(f=>f.radPosthumous&&alive(f))){
      context.healMost(f,f.heal);
      if(f.radExpiresRound<=game.round+1)f.hp=0;
    }
  }
  function act(p,k,t,x,y){
    if(!k.startsWith('rad'))return false;
    const n=rank(p,k)||1;
    p.used??={};
    switch(k){
      case 'radTransfusion':
        p.used[k]=true;
        p.hp-=3;
        p.burnPain=(p.burnPain||0)+1;
        p.radTransfusionPower=n+1;
        log(p.name+' · Transfusión de poder: −3 PS, +'+p.radTransfusionPower+' Poder de habilidad y 1 sufrimiento.');
        return true;
      case 'radPrayer': {
        const key=prayerTarget(p,rank);
        if(!key)return true;
        p.hp-=4;
        p.radPrayerUsed=true;
        delete p.used[key];
        log(p.name+' · Rezo desesperado: reactiva '+context.S[key][0]+'.');
        return true;
      }
      case 'radConsecration':
        p.used[k]=true;
        p.hp-=3;
        consecrate(p,p,null,true);
        if(talent(p,'radFlourish')&&!p.radFlourishUsed){
          p.radFlourishUsed=true;
          createField(p,p);
        }
        return true;
      case 'radGrass':
        p.radGrassUsed=true;
        createField(p,{x,y});
        return true;
      case 'radDrainingSeeds':
        (t.radSeedOwners??=[]).push(p.id);
        log(p.name+' planta Semillas drenadoras en '+t.name+'.');
        return true;
      case 'radTempt':
        p.used[k]=true;
        if(t.expiated)delete t.expiated;
        else t.radTemptation=n;
        log(p.name+' · Tentar: devuelve los pecados a '+t.name+'.');
        return true;
      default:return false;
    }
  }
  function describe(p,k,n){
    switch(k){
      case 'radTransfusion':return '−3 PS, +'+(n+1)+' Poder de habilidad este turno y +1 sufrimiento propio. Sin acción; una vez por turno.';
      case 'radPrayer':return '−4 PS. Reactiva la última habilidad aprendida y usada con límite por turno'+(prayerTarget(p,rank)?': '+context.S[prayerTarget(p,rank)][0]:'')+'. Sin acción; una vez por combate.';
      case 'radConsecration':return '−3 PS propios. '+(n+1)+' de daño/sanación base en radio '+fieldRadius(n)+'; no cura al lanzador. Una vez por turno.';
      case 'radGrass':return 'Radio '+fieldRadius(n)+'; sana '+(1+Math.floor(n/2))+' PS base al inicio del turno de aliados. Dos rondas. Un campo activo; un lanzamiento manual por combate.';
      case 'radDrainingSeeds':return context.S[k][4];
      case 'radTempt':return 'Habilita otra Expiación contra el objetivo o concede +'+n+' de daño base a su próxima Expiación. Una vez por turno.';
      default:return null;
    }
  }
  return {act,describe,beginTurn,finishRound,onDeath,scanDeaths};
}
