// Reglas de Barión: Aire y vínculos de zona.
export function createBaryonAir(context) {
  function airRank(p,k){
    return p?.cls==='conjurador'&&(0,context.hasTalent)(p,'air')?((0,context.hasTalent)(p,k+'2')?2:(0,context.hasTalent)(p,k)?1:0):0
  }
  const airZone = p=>context.state?.airZones?.find(z=>z.owner===p.id);
  function airLimit(p,n=(0,context.rank)(p,'airzone')||1){
    return (0,context.getStats)(p).move+2+n-1+(airRank(p,'windpersist')?2:0)
  }
  function airZoneBase(n){
    return 1+Math.floor((n-1)/2)
  }
  function airDesc(p,k,n=(0,context.rank)(p,k)||1){
    switch(k){
      case'vortex':
        return `${n+1} daño base (+Astucia) en radio ${(0,context.getStats)(p).move+n+1}. Turbulencia y Remolino pueden potenciarlo.`;
      case'windcut':
        return `${n+1} daño base (+Astucia) al objetivo y hasta ${airRank(p,'windblade')?3:2} vecinos adyacentes. ${airRank(p,'repeatWind')?'Corriente repetida: primera vez del combate, copia gratuita.':''}`;
      case'airzone':
        return `Zona 3 × 3: ${airZoneBase(n)} daño al inicio y final del turno enemigo. Vínculo ${airLimit(p,n)} casillas desde el centro; desaparece definitivamente si lo rompes. Una activa.`;
      case'airblast':
        return `${n+1} daño base (+Astucia) en radio ${(0,context.getStats)(p).move+n+2}, Atontamiento: −${airRank(p,'disorient')?2:1} movimiento y alcance${airRank(p,'disorient')===2?', −1 daño':''}. Una vez por turno.`;
    }
  }
  function airTargets(t,count){
    return context.state.enemies.filter(e=>e!==t&&(0,context.alive)(e)&&(0,context.distance)(e,t)<=1).sort((a,b)=>a.hp-b.hp||a.id.localeCompare(b.id)).slice(0,count)
  }
  function airDamage(p,t,n,label){
    let d=(0,context.damage)(t,Math.max(0,n+(0,context.battlePresence)(p)+(0,context.takeCry)(p)-(0,context.distDamageCut)(p)));
    (0,context.log)(p.name+' · '+label+': '+d+' daño a '+t.name+'.');
    return d
  }
  function tailwindProc(p,targets){
    let r=airRank(p,'tailwind');
    if(r&&targets.length>=2&&!p.talTurn.tailwind){
      p.talTurn.tailwind=true;
      p.airMoveBonus=r;
      (0,context.log)(p.name+' · Corriente favorable: +'+r+' al próximo movimiento.')
    }
  }
  function windCut(p,t,copy=false){
    const r=airRank(p,'windblade'),n=(0,context.rank)(p,'windcut')||1,targets=[t,...airTargets(t,r?3:2)],base=n+1+(0,context.weaponPower)(p,'windcut')+(0,context.area58)(p)+(copy?0:p.castBonus||0);
    targets.forEach((e,i)=>(0,context.airDamage)(p,e,base+(i&&r===2?1:0),'Corte de viento'+(copy?' · copia':'')));
    tailwindProc(p,targets);
    if(!copy&&airRank(p,'repeatWind')&&!p.windRepeated){
      p.windRepeated=true;
      if(context.state.enemies.some(e=>(0,context.alive)(e)&&(0,context.distance)(e,p)<=(0,context.abilityRange)(p,'windcut')))p.windPending=true;
    }
  }
  function enforceAirZones(game=context.state){
    if(game?.phase!=='battle')return;
    game.airZones=(game.airZones||[]).filter(z=>{
      let p=game.party.find(a=>a.id===z.owner);
      if((0,context.alive)(p)&&(0,context.distance)(p,z)<=airLimit(p,z.rank))return true;
      game.log.unshift('El Vórtice de '+(p?.name||'su Zahorí')+' desaparece al romperse el vínculo.');
      return false
    });
  }
  function airZoneTick(z,e,when){
    const p=context.state.party.find(a=>a.id===z.owner);
    if(!(0,context.alive)(p)||!(0,context.alive)(e)||(0,context.distance)(e,z)>1)return;
    let r=airRank(p,'stormeye'),extra=(0,context.distance)(e,z)===0&&(when==='start'&&r||when==='end'&&r===2)?p.level:0;
    (0,context.airDamage)(p,e,airZoneBase(z.rank)+(0,context.weaponPower)(p,'airzone')+extra,'Vórtice'+(when==='start'?' · inicio':when==='end'?' · final':' · Remolino'))
  }
  function airEnemyTick(e,when){
    enforceAirZones();
    for(const z of context.state.airZones||[])airZoneTick(z,e,when)
  }
  function enemyAirWeak(e){
    return (e.airWeak||0)+(e.baWeak||0)
  }
  function beginAirTurn(next, p){
    next(p);
    if(p){
      p.windPending=false;
      let f=(0,context.familiarOf)(p);
      if(f)f.airTravel=0
    }
  }
  const airOptionsLayer = delegate => function(p){
    let a=delegate(p);
    return p.cls==='conjurador'&&(0,context.hasTalent)(p,'air')&&!(p.level===1&&!p.id)&&!(0,context.needsTempest)(p)?a.concat(Object.keys(context.AIR_TAL).flatMap(k=>context.AIR_TAL[k][2]?[k,k+'2']:[k])):a
  };
  const airTalentCheckLayer = delegate => function(p,k){
    let base=k.replace(/2$/,'');
    if(Object.hasOwn(context.AIR_TAL,base))return p.cls==='conjurador'&&(0,context.hasTalent)(p,'air')&&!(0,context.needsTempest)(p)&&(0,context.talentOptions)(p).includes(k)&&!(0,context.hasTalent)(p,k)&&(!k.endsWith('2')||(0,context.hasTalent)(p,base));
    return delegate(p,k)
  };
  const airOldDescLayer = delegate => function(p,k,n=(0,context.rank)(p,k)||1){
    return p.cls==='conjurador'&&['vortex',...context.AIR_SKILLS].includes(k)?airDesc(p,k,n):delegate(p,k,n)
  };
  const airOldDefLayer = delegate => function(p,k){
    if(k==='windcopy')return [context.S[k][0],'enemy',(0,context.abilityRange)(p,'windcut'),0,context.S[k][4]];
    let s=delegate(p,k);
    if(k==='move'&&p.airMoveBonus)return [s[0],s[1],s[2]+p.airMoveBonus,s[3],`Avanza hasta ${s[2]+p.airMoveBonus} casillas (Corriente favorable).`];
    if(p.cls==='conjurador'&&['vortex',...context.AIR_SKILLS].includes(k))return [s[0],s[1],s[2],k==='airzone'&&airRank(p,'windpersist')===2&&!p.airZoneFreeUsed?0:s[3],airDesc(p,k)];
    return s
  };
  const airOldUseLayer = delegate => function(p,k){
    if(k==='windcopy')return !!p.windPending;
    if(p.windPending)return false;
    if(k==='airblast'&&p.used?.airblast)return false;
    if(k==='airzone'&&airZone(p))return false;
    return delegate(p,k)
  };
  const airOldValidLayer = delegate => function(p,k,x,y){
    if(k==='windcopy')return context.state.phase==='battle'&&(0,context.alive)(p)&&p.windPending&&(0,context.at)(x,y)?.id.startsWith('e')&&(0,context.distance)(p,{x,y})<=(0,context.abilityRange)(p,'windcut');
    if(k==='move'&&p.airMoveBonus)return context.state.phase==='battle'&&(0,context.alive)(p)&&p.actions>0&&!p.root&&(0,context.canUseSkill)(p,k)&&(0,context.reachable)(p,(0,context.skillDef)(p,'move')[2]).some(a=>a.x===x&&a.y===y);
    return delegate(p,k,x,y)
  };
  const airHerbalLayer = delegate => function(game=context.state){
    delegate(game);
    enforceAirZones(game)
  };
  const airAdvancedLayer = delegate => function(p,k,t,x,y,st){
    if(p.cls!=='conjurador')return delegate(p,k,t,x,y,st);
    let n=(0,context.rank)(p,k)||1;
    if(k==='windcut'){
      windCut(p,t);
      return
    }
    if(k==='airzone'){
      context.state.airZones??=[];
      context.state.airZones.push({owner:p.id,x,y,rank:n});
      p.airZoneFreeUsed=true;
      (0,context.log)(p.name+' crea un Vórtice.');
      return
    }
    if(k==='vortex'||k==='airblast'){
      let targets=context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(p,e)<=st.move+n+(k==='vortex'?1:2));
      let r=airRank(p,'turbulence'),bonus=k==='vortex'&&r&&targets.length>=(r===2?2:3)?1:0;
      for(const e of targets){
        (0,context.airDamage)(p,e,n+1+(0,context.weaponPower)(p)+(0,context.area58)(p)+(p.castBonus||0)+bonus,k==='vortex'?'Ciclón':'Explosión de aire');
        if(!(0,context.alive)(e))continue;
        if(k==='airblast'){
          let r=airRank(p,'disorient');
          e.airDaze=Math.max(e.airDaze||0,r?2:1);
          e.airWeak=Math.max(e.airWeak||0,r===2?1:0)
        }else if(airRank(p,'whirlwind')&&airZone(p)&&(0,context.distance)(e,airZone(p))<=1){
          p.talTurn.whirlwind??={};
          if(!p.talTurn.whirlwind[e.id]){
            p.talTurn.whirlwind[e.id]=true;
            airZoneTick(airZone(p),e,'extra')
          }
        }
      }
      if(k==='airblast')p.used.airblast=true;
      tailwindProc(p,targets);
      return
    }
    return delegate(p,k,t,x,y,st)
  };
  const airActLayer = delegate => function(x,y){
    let p=(0,context.current)(),k=context.selected;
    if(k==='windcopy'){
      if(!(0,context.valid)(p,k,x,y))return;
      p.windPending=false;
      windCut(p,(0,context.at)(x,y),true);
      context.selected='move';
      (0,context.check)();
      (0,context.save)();
      (0,context.render)();
      return
    }
    if(k==='famMove'&&(0,context.valid)(p,k,x,y)){
      const f=(0,context.familiarOf)(p);
      if(f.element==='air')f.airTravel=(0,context.distance)(f,{x,y});
    }
    if(k==='famHit'&&(0,context.valid)(p,k,x,y)){
      let f=(0,context.familiarOf)(p);
      if(f.element==='air'){
        let t=(0,context.at)(x,y),near=airTargets(t,2),r=airRank(p,'hawkDive'),dive=r&&(f.airTravel||0)>=2;
        (0,context.airDamage)(p,t,f.dmg+(dive?p.level:0),f.name);
        for(const e of near)if((0,context.alive)(e))(0,context.airDamage)(p,e,1,f.name+' · Corte');
        if(dive&&r===2)for(const e of airTargets(t,99))(0,context.airDamage)(p,e,1,f.name+' · Picado');
        f.acted=true;
        context.selected='move';
        (0,context.check)();
        (0,context.save)();
        (0,context.render)();
        return
      }
    }
    return delegate(x,y)
  };
  return {
    airRank,
    airOptionsLayer,
    airTalentCheckLayer,
    airZone,
    airLimit,
    airZoneBase,
    airDesc,
    airOldDescLayer,
    airOldDefLayer,
    airOldUseLayer,
    airOldValidLayer,
    airTargets,
    airDamage,
    tailwindProc,
    windCut,
    enforceAirZones,
    airHerbalLayer,
    airZoneTick,
    airEnemyTick,
    enemyAirWeak,
    airAdvancedLayer,
    beginAirTurn,
    airActLayer
  };
}
