// Éter: ritos, santuarios y sacrificios.
export function createEtherRites(context) {
  function descriptions31(p,n){
    const move=(0,context.getStats)(p).move;
    return {
   evAegis:'Radio '+(move+2)+' · Escudo de protección '+(0,context.aegis31)(n)+' y durabilidad '+(0,context.dur31)(n)+'. Repara escudos activos.',
   evHaven:'Zona de radio 2 durante dos turnos. +'+n+' protección a aliados y −1 movimiento enemigo. Reemplaza tu Santuario anterior.',
   evBurst:'Sacrifica un esqueleto aliado. Inflige '+(2*n+1)+' + Astucia a enemigos en radio 2.',
   evBone:'Elige un esqueleto aliado y después un compañero o a ti mismo. +'+n+' protección hasta el fin del combate. Una por personaje.',
   evWither:'Durante dos turnos enemigos, cada acción ofensiva genera '+Math.ceil(n/2)+' de Entumecimiento espiritual.',
   evGrowth:'Incrusta '+(n>=3?2:1)+' cristal(es) ahora y '+(n===5?2:1)+' al comenzar tus siguientes '+(2+Math.floor(n/2))+' turnos.',
   evSleep:'Invulnerable y sin acciones hasta comenzar el siguiente turno del objetivo. Sobre ti termina el turno.',
   evDivine:'Inmune al daño y a nuevos efectos negativos hasta tu próximo turno. Puedes seguir actuando.',
   evFinal:'Muere sin posibilidad de reanimación en este combate. Purga los efectos negativos de otro aliado y lo vuelve invulnerable durante dos fases enemigas.'
   }
  }
  function havens31(){
    return context.state?.phase==='battle'?context.state.party.map(p=>p.haven31).filter(Boolean):[]
  }
  function zone31(t){
    return Math.max(0,...havens31().map(h=>(0,context.distance)(t,h)<=2?h.n:0))
  }
  function skeleton31(t){
    return (0,context.alive)(t)&&t.evSkeleton&&context.state.fam.includes(t)&&!t.distHostile
  }
  function isBone31(k){
    return k==='evBone'||k==='evBurst'
  }
  function ossFree31(p,k){
    return isBone31(k)&&(0,context.evRank)(p,'evOssuary')>=2&&!p.ossUsed31
  }
  function chosen31(p){
    const b=context.bonePick31;
    return b&&b.owner===p&&b.round===context.state.round&&skeleton31(b.unit)&&(0,context.distance)(p,b.unit)<=(0,context.abilityRange)(p,'evBone')?b.unit:null
  }
  function purge31(p){
    for(const q of (0,context.normEffectOptions)(p,true))q.clear();
    for(const k of ['root','stun','slow','corrupt','earthDazedActive','airDaze','evNumbLoads','evActionDebt','acFadeLoad','acFadeLoads','bleedTurns'])p[k]=0;
    for(const k of ['evLance','evPrison','evBind','evFrozenTurn','evChill','bindingVines','normRootMagic','baWeak','baKicked','evMist','evTear','evMortify','evCrystal','evRes','acGravity','acSlow','acSheep','baRends','spFearMove','spFearHit'])delete p[k]
  }
  function cast31(p,k,t,x,y,n){
    switch(k){
      case 'evAegis':
        {
          const r=(0,context.getStats)(p).move+2;
          for(const a of context.state.party)if((0,context.alive)(a)&&(0,context.distance)(p,a)<=r)(0,context.evShieldSet)(p,a,(0,context.aegis31)(n),(0,context.dur31)(n),true);
          break
        }
      case 'evHaven':
        p.haven31={x,y,n,left:2};
        break;
      case 'evWither':
        (0,context.evMap)(t,'wither31')[p.id]={loads:Math.ceil(n/2),turns:2};
        break;
      case 'evGrowth':
        (0,context.evCrystals)(p,t,n>=3?2:1);
        (0,context.evMap)(t,'growth31')[p.id]={left:2+Math.floor(n/2),count:n===5?2:1};
        break;
      case 'evBone':
      case 'evBurst':
        {
          const f=k==='evBurst'?t:chosen31(p);
          context.bonePick31=null;
          f.hp=0;
          if(k==='evBone')t.bone31=n;
    else for(const e of context.state.enemies)if((0,context.alive)(e)&&(0,context.distance)(e,f)<=2)(0,context.presenceHit)(p,e,2*n+1+(0,context.area58)(p)+(p.castBonus||0));
          if((0,context.evRank)(p,'evOssuary'))(0,context.recoverBattleFV)(p,(0,context.evRank)(p,'evOssuary')>=3?2:1,'Osamenta');
          break
        }
      case 'evSleep':
        t.sleep31=true;
        if(t===p)p.actions=0;
        break;
      case 'evDivine':
        p.divine31=true;
        break;
      case 'evFinal':
        purge31(t);
        t.final31=2;
        delete p.evPreserve;
        delete p.divine31;
        delete p.final31;
        p.fallen31=true;
        p.evCorpseUsed=true;
        p.hp=0;
        p.actions=0;
        break
    }
    (0,context.log)(p.name+' · '+context.S[k][0]+(t&&t!==p?' · '+t.name:''))
  }
  function beginCrystalTurn(next, p){
    if((0,context.alive)(p)){
      delete p.sleep31;
      delete p.divine31;
      delete p.ossUsed31;
      if(p.haven31&&--p.haven31.left<=0)delete p.haven31;
      for(const t of context.state.enemies){
        const q=t.growth31?.[p.id];
        if(!q)continue;
        if((0,context.alive)(t))(0,context.evCrystals)(p,t,q.count);
        if(--q.left<=0||!(0,context.alive)(t))delete t.growth31[p.id]
      }
    }
    return next(p)
  }
  const canUseSkillLayer = function(p,k){
    return !p?.sleep31&&(0,context.use31)(p,k)
  };
  const validLayer = function(p,k,x,y){
    if(p?.sleep31)return false;
    if(k==='evBone'&&!chosen31(p))return (0,context.canUseSkill)(p,k)&&(0,context.distance)(p,{x,y})<=(0,context.abilityRange)(p,k)&&skeleton31((0,context.at)(x,y));
    return (0,context.valid31)(p,k,x,y)
  };
  const actLayer = function(x,y){
    const p=(0,context.current)();
    if(context.selected==='evBone'&&!chosen31(p)){
      if((0,context.valid)(p,context.selected,x,y)){
        context.bonePick31={owner:p,round:context.state.round,unit:(0,context.at)(x,y)};
        (0,context.render)()
      }
      return
    }
    if(context.selected!=='evBone')context.bonePick31=null;
    return (0,context.act31)(x,y)
  };
  const pendingReservedLayer = function(p){
    return (ossFree31(p,'evBone')&&['evBurst','evBone'].some(k=>(0,context.canUseSkill)(p,k)&&(k==='evBurst'||context.state.party.some(a=>(0,context.alive)(a)&&!a.bone31&&(0,context.distance)(p,a)<=(0,context.abilityRange)(p,k)))))||(0,context.pending31)(p)
  };
  return {
    descriptions31,
    havens31,
    zone31,
    skeleton31,
    isBone31,
    ossFree31,
    chosen31,
    purge31,
    cast31,
    beginCrystalTurn,
    canUseSkillLayer,
    validLayer,
    actLayer,
    pendingReservedLayer
  };
}
