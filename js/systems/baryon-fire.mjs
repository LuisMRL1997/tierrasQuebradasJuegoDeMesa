// Reglas de Barión: Fuego y quemaduras.
export function createBaryonFire(context) {
  function fireRank(p,k){
    return p?.cls==='conjurador'&&(0,context.hasTalent)(p,'fire')?((0,context.hasTalent)(p,k+'2')?2:(0,context.hasTalent)(p,k)?1:0):0
  }
  function fireCritical(p,t){
    let r=fireRank(p,'ignitionFire');
    if(r&&(0,context.alive)(t)&&['immolate','fireball','combustion','arrival'].includes(p.casting)){
      (0,context.putFireBurn)(t,'ignition',p.id,(p.level||1)+(r===2?2:0),1);
      (0,context.log)(t.name+' · Ignición: quemadura crítica.')
    }
  }
  function fireSplash(t,n,r,label){
    for(const e of context.state.enemies.filter(e=>e!==t&&(0,context.alive)(e)&&(0,context.distance)(e,t)<=r)){
      let v=(0,context.damage)(e,n);
      (0,context.log)(e.name+' · '+label+': '+v+' daño.')
    }
  }
  const fireOptionsLayer = delegate => function(p){
    let a=delegate(p);
    return p.cls==='conjurador'&&(0,context.hasTalent)(p,'fire')&&!(p.level===1&&!p.id)&&!(0,context.needsTempest)(p)?a.concat(Object.keys(context.FIRE_TAL).flatMap(k=>context.FIRE_TAL[k][2]?[k,k+'2']:[k])):a
  };
  const fireTalentCheckLayer = delegate => function(p,k){
    let base=k.replace(/2$/,'');
    if(Object.hasOwn(context.FIRE_TAL,base))return p.cls==='conjurador'&&(0,context.hasTalent)(p,'fire')&&!(0,context.needsTempest)(p)&&(0,context.talentOptions)(p).includes(k)&&!(0,context.hasTalent)(p,k)&&(!k.endsWith('2')||(0,context.hasTalent)(p,base));
    return delegate(p,k)
  };
  const fireDescLayer = delegate => function(p,k,n=(0,context.rank)(p,k)||1){
    switch(k){
      case'immolate':
        return `${n+1} daño inmediato (+Astucia) y ${n+1+(fireRank(p,'pyromaniac')?1:0)} daño periódico durante ${fireRank(p,'pyromaniac')===2?2:1} turno(s) enemigo(s). Renueva la quemadura propia.`;
      case'fireball':
        return `${n+2} daño directo (+Astucia).${fireRank(p,'pyroclast')?' Contra enemigos quemados: +'+(fireRank(p,'pyroclast')===2?(p.level||1)+2:2)+' daño.':''}`;
      case'incinerate':
        return `${n+2} daño al final de cada uno de los dos próximos turnos del enemigo. Sin daño directo. Quemadura independiente.`;
      case'combustion':
        return `Detona todas las quemaduras activas del enemigo: daño pendiente + ${ (p.level||1)+n-1} (+Astucia). Una vez por combate.${fireRank(p,'deflagration')?' Deflagración: daño de nivel a enemigos cercanos.':''}`;
      case'arrival':
        return `${n+1} daño directo (+Astucia).${fireRank(p,'emberArrival')?' Ascua: 1 daño de quemadura independiente al final del turno enemigo.':''}${fireRank(p,'quickFire')?' Primera vez por turno: sin acción'+(fireRank(p,'quickFire')===2?' ni FV':'')+'.':''}`;
      default:
        return delegate(p,k,n)
    }
  };
  const fireDefLayer = delegate => function(p,k){
    let s=delegate(p,k);
    if(p.cls==='conjurador'&&context.FIRE_SKILLS.includes(k))return [s[0],s[1],s[2],(0,context.quickFree)(p,k)&&fireRank(p,'quickFire')===2?0:s[3],(0,context.skillDescription)(p,k)];
    return s
  };
  const fireUseLayer = delegate => function(p,k){
    if(k==='combustion'&&p.combustionUsed)return false;
    return delegate(p,k)
  };
  const fireValidLayer = delegate => function(p,k,x,y){
    if(!delegate(p,k,x,y))return false;
    return k!=='combustion'||(0,context.pendingBurn)((0,context.at)(x,y))>0
  };
  const fireActLayer = delegate => function(p,k,t,x,y,st){
    const n=(0,context.rank)(p,k)||1;
    if(k==='immolate'){
      let d=(0,context.hurt)(p,t,2);
      if(d>0&&(0,context.alive)(t)){
        let r=fireRank(p,'pyromaniac');
        (0,context.putFireBurn)(t,'immolation',p.id,n+1+(r?1:0),r===2?2:1);
        (0,context.log)(t.name+' queda inmolado.')
      }
      return
    }
    if(k==='fireball'){
      let r=fireRank(p,'pyroclast');
      (0,context.hurt)(p,t,3+(r&&(0,context.pendingBurn)(t)?(r===2?p.level+2:2):0));
      return
    }
    if(k==='arrival'){
      let d=(0,context.hurt)(p,t,2);
      if(d>0&&(0,context.alive)(t)&&fireRank(p,'emberArrival')){
        (0,context.putFireBurn)(t,'arrivalBurn',p.id,1,1);
        (0,context.log)(t.name+' · Ascua: quemadura de 1 daño.')
      }
      return
    }
    if(k==='incinerate'){
      (0,context.putFireBurn)(t,'incineration',p.id,n+2+(0,context.weaponPower)(p,'incinerate'),2);
      (0,context.log)(t.name+' · Incinerar: '+(n+2)+' daño durante dos turnos.');
      return
    }
    if(k==='combustion'){
      let d=(0,context.pendingBurn)(t);
      if(!d||p.combustionUsed)return;
      p.combustionUsed=true;
      for(const b of context.FIRE_BURNS)t[b]={};
      (0,context.hurt)(p,t,d+p.level);
      let r=fireRank(p,'deflagration');
      if(r)fireSplash(t,p.level,r,'Deflagración');
      return
    }
    return delegate(p,k,t,x,y,st)
  };
  return {
    fireRank,
    fireOptionsLayer,
    fireTalentCheckLayer,
    fireDescLayer,
    fireDefLayer,
    fireCritical,
    fireUseLayer,
    fireValidLayer,
    fireSplash,
    fireActLayer
  };
}
