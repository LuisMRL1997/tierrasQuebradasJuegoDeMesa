// Radiancia: reglas históricas, con dependencias de la campaña vigente.
import {consumeTemptation} from './radiance-expansion.mjs';
export function createRadianceMastery(context, random = () => Math.random()) {
  function masteryHeal(p){
    return (p.cls==='aruspice'||(0,context.adapted)(p)==='aruspice')?Math.floor((0,context.effectiveAttr)(p,8)/3):0
  }
  function masteryRange(p){
    return (0,context.getStats)({...p,tiger:false,bear:false,wolf:false}).move+1
  }
  function masteryStart(p){
    const n=(0,context.masteryHeal)(p);
    if(!n||!(0,context.alive)(p))return 0;
    const range=(0,context.masteryRange)(p);
    let total=0;
    for(let i=0;i<n;i++){
      const wounded=context.state.party.filter(a=>(0,context.alive)(a)&&
        (0,context.distance)(p,a)<=range&&a.hp<(0,context.getStats)(a).hp);
      if(!wounded.length)break;
      const lowest=Math.min(...wounded.map(a=>a.hp));
      const tied=wounded.filter(a=>a.hp===lowest).sort((a,b)=>a.id.localeCompare(b.id));
      const t=tied.length===1?tied[0]:tied[Math.floor(random()*tied.length)];
      const h=(0,context.restore)(t,1);
      total+=h;
      if(h)(0,context.log)(p.name+' · Maestría de Radiancia: restaura '+h+' PS a '+t.name+'.');
    }
    return total
  }
  function talRank(p,k){
    if(p.cls!=='aruspice')return 0;
    for(let n=5;n>=2;n--)if((0,context.hasTalent)(p,k+n))return n;
    return Number(!!(0,context.hasTalent)(p,k));
  }
  function painCount(t){
    return context.state.party.reduce((n,p)=>n+(p.pain?.[t.id]||0),0)
  }
  function painfulBonus(p,t){
    if(!(0,context.talRank)(p,'painful')||!(0,context.alive)(t))return 0;
    p.talTurn??={};
    let n=(0,context.talRank)(p,'painful');
    if((p.talTurn.painful||0)>=n)return 0;
    p.talTurn.painful=(p.talTurn.painful||0)+1;
    (0,context.addPain)(p,t,1);
    return n>=2?1:0
  }
  function addPain(p,t,n){
    if(!(0,context.alive)(t))return;
    p.pain??={};
    p.pain[t.id]=(p.pain[t.id]||0)+n;
    (0,context.log)(p.name+' añade '+n+' sufrimiento a '+t.name+'.')
  }
  function holyJudgment(p,t){
    const r=(0,context.talRank)(p,'holyjudgment');
    const uses=p.radJudgments??Number(!!p.judgmentUsed);
    if(!r||uses>=(r>=3?2:1)||(r>=3&&p.talTurn?.radJudgment)||!(0,context.rank)(p,'spiral')||!(0,context.rank)(p,'expiation')||!(0,context.alive)(t)||t.expiated||p.used?.expiation)return false;
    p.used??={};
    p.used.expiation=true;
    p.judgmentUsed=true;
    if(r>=3){
      p.radJudgments=uses+1;
      (p.talTurn??={}).radJudgment=true;
    }
    t.expiated=true;
    const b=p.castBonus,k=p.casting;
    p.castBonus=0;
    p.casting='expiation';
    try{
      (0,context.hurt)(p,t,(0,context.rank)(p,'expiation')+4+consumeTemptation(t),0,true,true);
      (0,context.log)(p.name+' · Purificación: Expiación gratuita.');
      if(r>=2&&(0,context.rank)(p,'calm')&&!p.used.calm&&(0,context.alive)(t)){
        (0,context.radiantAct)(p,'calm',t,t.x,t.y);
        (0,context.log)(p.name+' · Purificación: Calma gratuita.')
      }
    }finally{
      p.castBonus=b;
      p.casting=k
    }
    return true
  }
  function nearbyEnemies(p,exclude){
    return context.state.enemies.filter(e=>e!==exclude&&(0,context.alive)(e)&&(0,context.distance)(p,e)<=(0,context.masteryRange)(p)).sort((a,b)=>(0,context.distance)(p,a)-(0,context.distance)(p,b)||a.id.localeCompare(b.id))
  }
  function nearestEnemy(p,exclude){return nearbyEnemies(p,exclude)[0]}
  function criticalPain(p,t){
    let n=(0,context.talRank)(p,'critical');
    if(!n)return;
    (0,context.addPain)(p,t,3);
    if(n===2){
      let e=(0,context.nearestEnemy)(p,t);
      if(e)(0,context.addPain)(p,e,3)
    }else if(n>=3){
      for(const e of nearbyEnemies(p,t).slice(0,2))(0,context.addPain)(p,e,3)
    }
  }
  function contrition(p,t,healing,n){
    const r=(0,context.talRank)(p,'contrition');
    if(!r)return;
    if(healing){
      const e=(0,context.nearestEnemy)(p);
      if(e){
        let v=(0,context.presenceHit)(p,e,r+1+(0,context.rawFlesh)(p));
        (0,context.log)(p.name+' · Contrición: '+v+' daño sagrado a '+e.name+'.')
      }
    }else{
      const a=context.state.party.filter(a=>(0,context.alive)(a)&&(0,context.distance)(p,a)<=(0,context.masteryRange)(p)&&a.hp<(0,context.getStats)(a).hp).sort((a,b)=>((0,context.getStats)(b).hp-b.hp)-((0,context.getStats)(a).hp-a.hp)||a.id.localeCompare(b.id))[0];
      if(a){
        let h=(0,context.restore)(a,r+1);
        (0,context.log)(p.name+' · Contrición: +'+h+' PS a '+a.name+'.')
      }
    }
  }
  function boilingBlood(p){
    let n=(0,context.talRank)(p,'boil');
    if(!n||!p.castMagic||(n===1&&!p.castOver))return;
    let radius=Math.max(1,(0,context.getStats)(p).move-1);
    for(const e of context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(p,e)<=radius)){
      let v=(0,context.presenceHit)(p,e,(n===2?p.level:1)+(0,context.rawFlesh)(p));
      (0,context.log)(p.name+' · Hervir sangre: '+v+' daño a '+e.name+'.')
    }
  }
  function rawFlesh(p){
    const r=p&&(0,context.alive)(p)?(0,context.talRank)(p,'rawFlesh'):0;
    return r&&100*p.hp<=(45+5*r)*(0,context.getStats)(p).hp?p.level:0
  }
  function sacrificeBonus(p){
    return p&&!p.tiger&&!p.bear&&!p.wolf?p.bloodPower||0:0
  }
  function devotionRest(p){
    let r=(0,context.talRank)(p,'devotion');
    return Number(r>=1)+Number(r>=3)
  }
  // El sobreesfuerzo acumula sufrimiento propio durante todo el combate.
  function burnPenalty(p){
    return (p.level||1)*(1+(p.burnPain||0))
  }
  function applyRadiantBurnUnit(p){
    if(!p.burnDue)return 0;
    let n=p.burnDue;
    p.burnDue=0;
    p.burnCasts=(p.burnCasts||0)+1;
    let m=(0,context.talRank)(p,'masochism');
    if(m&&p.burnCasts<=m){
      let h=(0,context.restore)(p,n);
      p.burnPain=(p.burnPain||0)+3;
      (0,context.log)(p.name+' · Masoquismo: recupera '+h+' PS y gana 3 cargas de sufrimiento propio.');
      return 0
    }
    if(m===2){
      p.hp=0;
      p.burnPain=(p.burnPain||0)+1;
      (0,context.log)(p.name+' muere por el tercer sobreesfuerzo de Masoquismo II.');
      return n
    }
    p.hp=Math.max(0,p.hp-n);
    (0,context.evPreserve)(p);
    p.burnPain=(p.burnPain||0)+1;
    (0,context.log)(p.name+' sufre '+n+' PS de quemadura por sobreesfuerzo · '+p.burnPain+' carga(s) de sufrimiento propio.');
    return n
  }
  function applyRadiantBurn(p){
    if((0,context.immune31)(p)){
      p.burnDue=0;
      p.burnUnits=0;
      return 0
    }
    if(!p.burnDue)return 0;
    const units=Math.max(1,p.burnUnits||1);
    p.burnUnits=0;
    let total=0;
    for(let i=0;i<units&&(0,context.alive)(p);i++){
      p.burnDue=(0,context.burnPenalty)(p);
      total+=(0,context.applyRadiantBurnUnit)(p);
    }
    p.burnDue=0;
    return total;
  }
  function burnText(p,units=1){
    let m=(0,context.talRank)(p,'masochism'),pain=p.burnPain||0,casts=p.burnCasts||0,dmg=0,heal=0;
    for(let i=0;i<units;i++){
      let n=(p.level||1)*(1+pain);
      casts++;
      if(m&&casts<=m){
        heal+=n;
        pain+=3;
      }else if(m===2){
        return (heal?'Masoquismo: cura '+heal+' PS; después, ':'Masoquismo II: ')+'muerte instantánea';
      }else{
        dmg+=n;
        pain++;
      }
    }
    return [heal?'Masoquismo: cura '+heal+' PS (hasta el máximo)':'',dmg?dmg+' PS de quemadura'+(p.hp<=dmg?' · Puede ser mortal':''):'','+'+(pain-(p.burnPain||0))+' sufrimiento'].filter(Boolean).join(' · ')
  }
  return {
    masteryHeal,
    masteryRange,
    masteryStart,
    talRank,
    painCount,
    painfulBonus,
    addPain,
    holyJudgment,
    nearestEnemy,
    criticalPain,
    contrition,
    boilingBlood,
    rawFlesh,
    sacrificeBonus,
    devotionRest,
    burnPenalty,
    applyRadiantBurnUnit,
    applyRadiantBurn,
    burnText
  };
}
