// Reglas de Barión: Tierra y protección.
export function createBaryonEarth(context) {
  function earthRank(p,k){
    return p?.cls==='conjurador'&&(0,context.hasTalent)(p,'earth')?((0,context.hasTalent)(p,k+'2')?2:(0,context.hasTalent)(p,k)?1:0):0
  }
  function earthBear(p){
    const f=(0,context.familiarOf)(p);
    return f?.element==='earth'?f:null
  }
  function earthBearReduction(f){
    return f?.element==='earth'?(f.earthGuard||0)+(earthRank(context.state?.party?.find(p=>p.id===f.owner),'earthGuardian')===2?1:0):0
  }
  function earthGuard(p){
    return (p.earthGuard||0)+earthRank(p,'earthSkin')
  }
  function resetEarth(p){
    Object.assign(p,{earthGuard:0,earthFort:0,earthQuakeUsed:false,earthCrushUsed:false,earthRetRound:0,earthRetReady:false,earthControlUsed:0,earthLastUsed:false,stun:0,airDaze:0,earthDazedActive:0})
  }
  function earthRetaliate(t,v){
    if(v<=0)return;
    let p=t.element==='earth'?context.state.party.find(a=>a.id===t.owner):t;
    let r=earthRank(p,'earthRetaliation');
    if(!(0,context.alive)(p)||!r||t!==p&&r<2||p.earthRetRound===context.state.round)return;
    p.earthRetRound=context.state.round;
    p.earthRetReady=true;
    (0,context.log)(p.name+' · Represalia preparada.');
  }
  function earthLastStand(t){
    if(t.element!=='earth'||t.hp>0)return;
    const p=context.state.party.find(a=>a.id===t.owner);
    if((0,context.alive)(p)&&earthRank(p,'earthLast')&&!p.earthLastUsed){
      p.earthLastUsed=true;
      t.hp=1;
      (0,context.log)(t.name+' · Última resistencia: sobrevive con 1 PS.');
    }
  }
  function beginEarthTurn(p){
    if(!(0,context.alive)(p))return;
    p.earthGuard=0;
    p.earthDazedActive=0;
    let f=(0,context.earthBear)(p);
    if(f)f.earthGuard=0;
    (0,context.beginWaterTurn)(p);
    if(p.stun){
      if(earthRank(p,'earthUnbroken')>(p.earthControlUsed||0)){
        p.earthControlUsed=(p.earthControlUsed||0)+1;
        (0,context.log)(p.name+' · Inquebrantable: ignora Aturdimiento.')
      }else p.actions=Math.max(0,p.actions-1);
      p.stun=0;
    }
    if(p.airDaze&&earthRank(p,'earthUnbroken')>(p.earthControlUsed||0)){
      p.earthControlUsed=(p.earthControlUsed||0)+1;
      p.airDaze=0;
      (0,context.log)(p.name+' · Inquebrantable: ignora Atontamiento.')
    }else if(p.airDaze){
      p.earthDazedActive=p.airDaze;
      p.airDaze=0;
    }
  }
  const earthOptionsLayer = delegate => function(p){
    let a=delegate(p);
    return p.cls==='conjurador'&&(0,context.hasTalent)(p,'earth')&&!(p.level===1&&!p.id)&&!(0,context.needsTempest)(p)?a.concat(Object.keys(context.EARTH_TAL).flatMap(k=>context.EARTH_TAL[k][2]?[k,k+'2']:[k])):a
  };
  const earthTalentCheckLayer = delegate => function(p,k){
    let base=k.replace(/2$/,'');
    if(Object.hasOwn(context.EARTH_TAL,base))return p.cls==='conjurador'&&(0,context.hasTalent)(p,'earth')&&!(0,context.needsTempest)(p)&&(0,context.talentOptions)(p).includes(k)&&!(0,context.hasTalent)(p,k)&&(!k.endsWith('2')||(0,context.hasTalent)(p,base));
    return delegate(p,k)
  };
  const earthDescLayer = delegate => function(p,k,n=(0,context.rank)(p,k)||1){
    if(p.cls==='conjurador')switch(k){
      case'stonehit':
        return `${n+1} daño base (+Astucia), provoca hasta el final del próximo turno enemigo. Prioriza al oso. Represalia puede añadir daño.`;
      case'eartharmor':
        return `${n+1} daño base (+Astucia) y reduce ${n+1+(earthRank(p,'earthShell')?1:0)} daño hasta tu siguiente turno. Una vez por turno.`;
      case'quake':
        return `${n+2} daño base (+Astucia) en radio ${(0,context.getStats)(p).move+n}. Provoca. Una vez por combate.`;
      case'crush':
        return `${5+2*(n-1)} daño base (+Astucia) y aturde al enemigo durante su próximo turno. Una vez por combate.`;
      case'stomp':
        return `${n+1} daño base (+Astucia) y Atontamiento (−1 movimiento y alcance). Una vez por turno.`;
      case'fortify':
        return `${n+2} armadura temporal para ti o tu oso a ${(0,context.abilityRange)(p,k,n)} casillas; absorbe daño y no se acumula. Una vez por turno.`
    }
    return delegate(p,k,n)
  };
  const earthRangeLayer = delegate => function(p,k,n=(0,context.rank)(p,k)||1){
    if(!p.earthDazedActive)return delegate(p,k,n);
    let base=delegate({...p,earthDazedActive:0},k,n);
    return base?Math.max(1,base-p.earthDazedActive):0
  };
  const earthDefLayer = delegate => function(p,k){
    let s=delegate(p,k);
    return s&&p.cls==='conjurador'&&['stonehit',...context.EARTH_SKILLS].includes(k)?[s[0],s[1],s[2],s[3],(0,context.skillDescription)(p,k)]:s
  };
  const earthUseLayer = delegate => function(p,k){
    if(k==='quake'&&p.earthQuakeUsed||k==='crush'&&p.earthCrushUsed||['eartharmor','stomp','fortify'].includes(k)&&p.used?.[k])return false;
    return delegate(p,k)
  };
  const earthValidLayer = delegate => function(p,k,x,y){
    if(k==='fortify'){
      if(!p||!(0,context.alive)(p)||p.actions<1||context.state.phase!=='battle'||!(0,context.canUseSkill)(p,k))return false;
      const t=(0,context.at)(x,y);
      return !!t&&(0,context.alive)(t)&&(t===p||t===(0,context.earthBear)(p))&&(0,context.distance)(p,t)<=(0,context.abilityRange)(p,k)
    }
    return delegate(p,k,x,y)
  };
  const earthAdvancedLayer = delegate => function(p,k,t,x,y,st){
    if(p.cls==='conjurador'&&(0,context.hasTalent)(p,'earth')){
      const n=(0,context.rank)(p,k)||1;
      p.used??={};
      switch(k){
        case'stonehit':
          {
            let b=p.earthRetReady?p.level:0;
            p.earthRetReady=false;
            (0,context.hurt)(p,t,2+b);
            if((0,context.alive)(t))t.earthTaunt=p.id;
            return
          }
        case'eartharmor':
          {
            p.used[k]=true;
            (0,context.hurt)(p,t,2);
            p.earthGuard=n+1+(earthRank(p,'earthShell')?1:0);
            let f=(0,context.earthBear)(p);
            if(f&&earthRank(p,'earthShell')===2)f.earthGuard=p.earthGuard;
            (0,context.log)(p.name+' · Armadura terrestre: −'+p.earthGuard+' daño recibido.');
            return
          }
        case'quake':
          {
            p.earthQuakeUsed=true;
            let r=earthRank(p,'earthEpicenter');
            for(const e of context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(e,p)<=st.move+n)){
              (0,context.airDamage)(p,e,n+2+(0,context.weaponPower)(p)+(0,context.area58)(p)+(p.castBonus||0)+(r&&(0,context.distance)(e,p)===1?p.level:0),'Terremoto');
              if((0,context.alive)(e)){
                e.earthTaunt=p.id;
                if(r===2)(0,context.earthControl)(e,'airDaze',1)
              }
            }
            return
          }
        case'crush':
          {
            p.earthCrushUsed=true;
            let r=earthRank(p,'earthFracture');
            if(r)t.armor=Math.max(0,(t.armor||0)-(r===2?t.armor||0:3));
            (0,context.hurt)(p,t,5+n-1);
            if((0,context.alive)(t))(0,context.earthControl)(t,'stun',1);
            return
          }
        case'stomp':
          {
            p.used[k]=true;
            let r=earthRank(p,'earthTremor'),near=(0,context.airTargets)(t,99);
            (0,context.hurt)(p,t,2);
            if((0,context.alive)(t))(0,context.earthControl)(t,'airDaze',1);
            if(r)for(const e of near){
              (0,context.airDamage)(p,e,1,'Temblor');
              if(r===2&&(0,context.alive)(e))(0,context.earthControl)(e,'airDaze',1)
            }
            return
          }
        case'fortify':
          p.used[k]=true;
          t.earthFort=Math.max(t.earthFort||0,n+2);
          (0,context.log)(t.name+' · Fortificación: '+t.earthFort+' armadura temporal.');
          return;
        case'familiar_earth':
          {
            delegate(p,k,t,x,y,st);
            const f=(0,context.earthBear)(p);
            if(f&&earthRank(p,'earthGuardian')){
              f.hp+=p.level;
              f.max+=p.level;
            }
            return
          }
      }
    }
    return delegate(p,k,t,x,y,st)
  };
  return {
    earthRank,
    earthOptionsLayer,
    earthTalentCheckLayer,
    earthBear,
    earthBearReduction,
    earthGuard,
    resetEarth,
    earthRetaliate,
    earthLastStand,
    earthDescLayer,
    earthRangeLayer,
    earthDefLayer,
    earthUseLayer,
    earthValidLayer,
    earthAdvancedLayer,
    beginEarthTurn
  };
}
