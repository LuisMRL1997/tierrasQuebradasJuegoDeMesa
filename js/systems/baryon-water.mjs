// Reglas de Barión: Agua y cabezas de Hidra.
export function createBaryonWater(context) {
  function waterRank(p,k){
    return p?.cls==='conjurador'&&(0,context.hasTalent)(p,'water')?((0,context.hasTalent)(p,k+'3')?3:(0,context.hasTalent)(p,k+'2')?2:(0,context.hasTalent)(p,k)?1:0):0
  }
  const waterMelee = (p,k)=>p.cls==='conjurador'&&(0,context.hasTalent)(p,'water')&&(['waterlash','hydraulic','stonehit','eartharmor','crush','stomp'].includes(k)||k==='hit'&&context.WEAP[p.weapon][2]===1);
  const waterReach = p=>1+waterRank(p,'waterTentacle');
  function headsOf(p,game=context.state){
    return (game?.fam||[]).filter(f=>f.hydraHead&&f.owner===p.id&&(0,context.alive)(f))
  }
  function chosenHead(p){
    return headsOf(p).find(f=>f.id===p.headChosen)||headsOf(p)[0]
  }
  function headRange(p){
    return waterRank(p,'waterExtremity')?waterReach(p):1
  }
  function headLimit(p,n=(0,context.rank)(p,'hydrahead')||1){
    return (0,context.getStats)(p).move+2
  }
  function waterFree(p){
    return (p.waterLashes||0)<waterRank(p,'waterFluency')
  }
  function waterBonus(p,t,crit){
    if(!waterMelee(p,p.casting))return {bonus:0,ignore:0};
    p.talTurn??={};
    let hits=p.talTurn.waterHits??={};
    let count=hits[t.id]=(hits[t.id]||0)+1;
    let r=waterRank(p,'waterFlow'),bonus=r&&count>=2&&count<=r+1?p.level:0;
    let mark=t.waterWake?.[p.id];
    if(mark){
      bonus+=mark;
      delete t.waterWake[p.id];
    }
    let c=waterRank(p,'waterCritical');
    if(crit&&c===2)bonus+=p.level;
    return {bonus,ignore:crit&&c?Infinity:0}
  }
  function waterGeysers(p){
    let due=(context.state.geysers||[]).filter(z=>z.owner===p.id);
    context.state.geysers=(context.state.geysers||[]).filter(z=>z.owner!==p.id);
    for(const z of due){
      let t=(0,context.at)(z.x,z.y);
      if(t?.id.startsWith('e')&&(0,context.alive)(t)){
        (0,context.airDamage)(p,t,5+2*(z.rank-1)+(z.bonus||0)+(0,context.weaponPower)(p),'Géiser');
        if((0,context.alive)(t)){
          (0,context.earthControl)(t,'stun',1);
          (0,context.log)(t.name+' queda aturdido por Géiser.')
        }
      }
      let r=waterRank(p,'waterEruption');
      if(r)for(const e of context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(e,z)===1))(0,context.airDamage)(p,e,r===2?p.level+2:2,'Erupción')
    }
  }
  function beginWaterTurn(p){
    (0,context.beginAirTurn)(p);
    if(!(0,context.alive)(p))return;
    p.waterArmUsed=false;
    p.headActed=false;
    waterGeysers(p);
    let n=waterRank(p,'waterRegen');
    if(n)for(const f of headsOf(p)){
      let h=Math.min(n,f.max-f.hp);
      f.hp+=h;
      if(h)(0,context.log)(f.name+' regenera '+h+' PS.')
    }
  }
  const waterOptionsLayer = delegate => function(p){
    let a=delegate(p);
    return p.cls==='conjurador'&&(0,context.hasTalent)(p,'water')&&!(p.level===1&&!p.id)&&!(0,context.needsTempest)(p)?a.concat(Object.keys(context.WATER_TAL).flatMap(k=>context.WATER_TAL[k][3]?[k,k+'2',k+'3']:context.WATER_TAL[k][2]?[k,k+'2']:[k])):a
  };
  const waterTalentCheckLayer = delegate => function(p,k){
    let base=k.replace(/[23]$/,'');
    if(Object.hasOwn(context.WATER_TAL,base))return p.cls==='conjurador'&&(0,context.hasTalent)(p,'water')&&!(0,context.needsTempest)(p)&&(0,context.talentOptions)(p).includes(k)&&!(0,context.hasTalent)(p,k)&&(!k.endsWith('2')||(0,context.hasTalent)(p,base))&&(!k.endsWith('3')||(0,context.hasTalent)(p,base+'2'));
    return delegate(p,k)
  };
  const waterRangeLayer = delegate => function(p,k,n=(0,context.rank)(p,k)||1){
    return waterMelee(p,k)?waterReach(p):delegate(p,k,n)
  };
  const waterDescLayer = delegate => function(p,k,n=(0,context.rank)(p,k)||1){
    if(p.cls==='conjurador')switch(k){
      case'waterlash':
        return `${n+2} daño base (+Astucia). Cuerpo a cuerpo; alcance ${waterReach(p)}. ${waterRank(p,'waterFluency')?'Fluidez: '+waterRank(p,'waterFluency')+' primeros latigazos sin FV.':''}`;
      case'geyser':
        return `${5+2*(n-1)} daño y aturde al enemigo en la casilla al inicio de tu próximo turno. Una vez por turno.`;
      case'tidal':
        return `${n+2} daño base (+Astucia) en radio 1. Una vez por turno.`;
      case'hydraulic':
        return `${n+1} daño base (+Astucia), ignora ${n+1} armadura. Cuerpo a cuerpo.`;
      case'hydrahead':
        return `Cabeza inmóvil: ${n+2+(0,context.conjMastery)(p)} PS, ${n+(0,context.conjMastery)(p)} daño, vínculo ${headLimit(p,n)}. Máximo ${1+waterRank(p,'waterProlif')} activas; todas comparten un ataque por turno. Cada cabeza necesita 1 FV disponible al inicio del turno para mantenerse. Latigazo requiere FV suficiente.`
    }
    return delegate(p,k,n)
  };
  const waterDefLayer = delegate => function(p,k){
    if(k==='waterArmHit'||k==='waterArmLash'){
      const base=k==='waterArmHit'?'hit':'waterlash',s=delegate(p,base);
      return [context.S[k][0],'enemy',s[2],base==='waterlash'&&!waterFree(p)?1:0,context.S[k][4]]
    }
    if(k==='headHit'||k==='headLash')return [context.S[k][0],'enemy',headRange(p),context.S[k][3],context.S[k][4]];
    let s=delegate(p,k);
    if(s&&p.cls==='conjurador'&&['waterlash',...context.WATER_SKILLS].includes(k))return [s[0],s[1],s[2],k==='waterlash'&&waterFree(p)?0:s[3],(0,context.skillDescription)(p,k)];
    return s
  };
  const waterUseLayer = delegate => function(p,k){
    if(['waterArmHit','waterArmLash','headHit','headLash'].includes(k)){
      if(!(0,context.alive)(p)||p.cls!=='conjurador'||!(0,context.hasTalent)(p,'water')||p.windPending||p.tiger||p.bear)return false;
      if(k.startsWith('waterArm'))return !!waterRank(p,'waterArm')&&!p.waterArmUsed&&(k!=='waterArmHit'||waterMelee(p,'hit'))&&(k!=='waterArmLash'||(0,context.rank)(p,'waterlash')>0);
      return !!chosenHead(p)&&!p.headActed&&(k!=='headLash'||p.fv>=(0,context.rankedFVCost)(p,'waterlash')&&(0,context.rank)(p,'waterlash')>0)
    }
    if(['geyser','tidal'].includes(k)&&p.used?.[k])return false;
    if(k==='hydrahead'&&headsOf(p).length>=1+waterRank(p,'waterProlif'))return false;
    return delegate(p,k)
  };
  const waterValidLayer = delegate => function(p,k,x,y){
    if(['waterArmHit','waterArmLash','headHit','headLash'].includes(k)){
      if(context.state.phase!=='battle'||!(0,context.canUseSkill)(p,k))return false;
      let t=(0,context.at)(x,y),src=k.startsWith('head')?chosenHead(p):p;
      return !!t&&t.id.startsWith('e')&&(0,context.distance)(src,t)<=(0,context.skillDef)(p,k)[2]
    }
    return delegate(p,k,x,y)
  };
  const waterSpendLayer = delegate => function(p,k){
    const free=k==='waterlash'&&waterFree(p);
    let emp=p.empower;
    if(free)p.empower=0;
    delegate(p,k);
    if(free){
      p.empower=emp;
      (0,context.log)(p.name+' · Fluidez: Latigazo gratuito.')
    }
    if(k==='waterlash'&&p.cls==='conjurador')p.waterLashes=(p.waterLashes||0)+1
  };
  const waterAdvancedLayer = delegate => function(p,k,t,x,y,st){
    if(p.cls==='conjurador'){
      const n=(0,context.rank)(p,k)||1;
      if(k==='waterlash'){
        (0,context.hurt)(p,t,3);
        return
      }
      if(k==='hydraulic'){
        (0,context.hurt)(p,t,2,n+1);
        return
      }
      if(k==='geyser'){
        (context.state.geysers??=[]).push({owner:p.id,x,y,rank:n,bonus:(0,context.skill58)(p,k)+(p.castBonus||0)});
        p.used.geyser=true;
        (0,context.log)(p.name+' prepara un Géiser.');
        return
      }
      if(k==='tidal'){
        p.used.tidal=true;
        for(const e of context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(p,e)<=1)){
          (0,context.airDamage)(p,e,n+2+(0,context.weaponPower)(p)+(0,context.area58)(p)+(p.castBonus||0),'Maremoto');
          let r=waterRank(p,'waterWake');
          if(r&&(0,context.alive)(e))(e.waterWake??={})[p.id]=r===2?p.level+1:1;
        }
        return
      }
      if(k==='hydrahead'){
        context.state.headSerial=(context.state.headSerial||0)+1;
        let id='fh'+p.id+'_'+context.state.headSerial;
        context.state.fam.push({id,owner:p.id,name:'Cabeza de hidra',icon:'🐍',hydraHead:true,manual:true,stationary:true,x,y,hp:n+2+(0,context.conjMastery)(p),max:n+2+(0,context.conjMastery)(p),dmg:n+(0,context.conjMastery)(p),armor:0,move:0,range:1});
        p.headChosen=id;
        (0,context.log)(p.name+' invoca una cabeza de hidra.');
        return
      }
    }
    return delegate(p,k,t,x,y,st)
  };
  const waterLinksLayer = delegate => function(game=context.state){
    delegate(game);
    if(game?.phase!=='battle')return;
    for(const f of game.fam||[]){
      if(!f.hydraHead||!(0,context.alive)(f))continue;
      const p=game.party.find(a=>a.id===f.owner);
      if(!(0,context.alive)(p)||(0,context.distance)(p,f)>headLimit(p)){
        f.hp=0;
        game.log.unshift('La cabeza de hidra de '+(p?.name||'su Zahorí')+' desaparece al romperse el vínculo.')
      }
    }
  };
  const waterFamOnHitLayer = delegate => function(f,t){
    if(f.element!=='water')return delegate(f,t);
    const p=context.state.party.find(a=>a.id===f.owner),r=waterRank(p,'waterMulti'),others=context.state.enemies.filter(e=>e!==t&&(0,context.alive)(e)&&(0,context.distance)(e,f)<=1).sort((a,b)=>a.hp-b.hp||a.id.localeCompare(b.id)).slice(0,r?2:1);
    for(const e of others)(0,context.airDamage)(p,e,1,'Hidra · cabeza adicional');
    if(r===2&&!others.length&&(0,context.alive)(t)){
      (0,context.airDamage)(p,t,1,'Hidra · cabeza adicional');
      if((0,context.alive)(t))(0,context.airDamage)(p,t,1,'Hidra · cabeza adicional')
    }
  };
  const waterActLayer = delegate => function(x,y){
    let p=(0,context.current)(),k=context.selected;
    if(!['waterArmHit','waterArmLash','headHit','headLash'].includes(k))return delegate(x,y);
    if(!(0,context.valid)(p,k,x,y))return;
    let t=(0,context.at)(x,y);
    if(k.startsWith('waterArm')){
      p.waterArmUsed=true;
      p.actions++;
      context.selected=k==='waterArmHit'?'hit':'waterlash';
      return delegate(x,y)
    }
    let f=chosenHead(p);
    p.headActed=true;
    if(k==='headLash'){
      p.fv-=(0,context.rankedFVCost)(p,'waterlash');
      (0,context.airDamage)(p,t,2+(0,context.rank)(p,'waterlash')+(0,context.effectiveAttr)(p,3)+(0,context.conjMastery)(p),f.name+' · Latigazo acuático')
    }else (0,context.airDamage)(p,t,f.dmg,f.name);
    context.selected='move';
    (0,context.check)();
    (0,context.save)();
    (0,context.render)()
  };
  return {
    waterRank,
    waterOptionsLayer,
    waterTalentCheckLayer,
    waterMelee,
    waterReach,
    waterRangeLayer,
    headsOf,
    chosenHead,
    headRange,
    headLimit,
    waterFree,
    waterDescLayer,
    waterDefLayer,
    waterUseLayer,
    waterValidLayer,
    waterBonus,
    waterSpendLayer,
    waterGeysers,
    waterAdvancedLayer,
    waterLinksLayer,
    beginWaterTurn,
    waterFamOnHitLayer,
    waterActLayer
  };
}
